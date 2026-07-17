import { thresholds, zeroUid } from '../config.js';
import { isTranslatableLSTag, parseLSTagSpans } from '../parse/lstag.js';
import type { ContentPair, DuplicateLSTagKeyWarning, LSTagMatchStrategy, LSTagPairWarning, LSTagSpan, RawTermCandidate, TermExtractionStats, TitleFilterReason } from '../types.js';
import { countBr, extractPlaceholders, normalizeTextPair, normalizeWhitespace, stripLSTagMarkup } from './normalize.js';

const knownTypes = new Set(['ActionResource', 'Action', 'Status', 'Spell', 'Image', 'Passive', 'Tooltip', 'Skill', 'Skills', 'Ability', 'Tag', 'Roll']);
const sentenceEndPattern = /[.!?;。！？；]$/;

interface MutableStats extends TermExtractionStats {
  lstag: TermExtractionStats['lstag'];
  title: TermExtractionStats['title'];
}

function emptyRecord<T extends string>(): Record<T, number> {
  return {} as Record<T, number>;
}

function increment(record: Record<string, number>, key: string, by = 1): void {
  record[key] = (record[key] ?? 0) + by;
}

function createInitialStats(): MutableStats {
  return {
    rawCandidateCount: 0,
    lstag: {
      enSpanCount: 0,
      cnSpanCount: 0,
      enTranslatableCount: 0,
      cnTranslatableCount: 0,
      candidateCount: 0,
      matchStrategies: { 'unique-key': 0, 'duplicate-key-order': 0, unmatched: 0, skipped: 0 },
      enKindDistribution: {},
      cnKindDistribution: {},
      enTypeDistribution: {},
      cnTypeDistribution: {},
      skipReasons: {},
      suspiciousTypes: {},
      pairWarnings: [],
      duplicateKeyWarnings: [],
    },
    title: {
      candidateCount: 0,
      filterReasons: emptyRecord<TitleFilterReason>(),
      tooLongSamples: [],
      acceptedSamples: [],
    },
    samples: {
      lstag: [],
      title: [],
      requiredChecks: {
        imageCandidates: 0,
        actionRxesourceSuspiciousCount: 0,
      },
    },
  };
}

function truncated(text: string, max = 160): string {
  const normalized = normalizeWhitespace(text);
  return normalized.length <= max ? normalized : `${normalized.slice(0, max)}…`;
}

function addSpanStats(spans: LSTagSpan[], side: 'en' | 'cn', stats: MutableStats): void {
  const kindDistribution = side === 'en' ? stats.lstag.enKindDistribution : stats.lstag.cnKindDistribution;
  const typeDistribution = side === 'en' ? stats.lstag.enTypeDistribution : stats.lstag.cnTypeDistribution;
  if (side === 'en') {
    stats.lstag.enSpanCount += spans.length;
  } else {
    stats.lstag.cnSpanCount += spans.length;
  }

  for (const span of spans) {
    increment(kindDistribution, span.kind);
    increment(typeDistribution, span.type ?? '(none)');
    if (span.skipped && span.skipReason !== undefined) {
      increment(stats.lstag.skipReasons, span.skipReason);
    }
    if (span.type !== undefined && !knownTypes.has(span.type)) {
      increment(stats.lstag.suspiciousTypes, span.type);
    }
  }
}

function groupByKey(spans: LSTagSpan[]): Map<string, LSTagSpan[]> {
  const groups = new Map<string, LSTagSpan[]>();
  for (const span of spans) {
    const group = groups.get(span.key) ?? [];
    group.push(span);
    groups.set(span.key, group);
  }
  return groups;
}

function keyParts(span: LSTagSpan): { type?: string; tooltip?: string; info?: string } {
  return { type: span.type, tooltip: span.tooltip, info: span.info };
}

function createCandidate(pair: ContentPair, enText: string, cnText: string, sourceKind: 'lstag' | 'title', sourceExtras: Partial<RawTermCandidate['source']>): RawTermCandidate {
  const normalized = normalizeTextPair(enText, cnText);
  return {
    en: enText,
    cn: cnText,
    normalizedEn: normalized.normalizedEn,
    normalizedCn: normalized.normalizedCn,
    sourceKind,
    source: {
      module: pair.module,
      contentuid: pair.contentuid,
      sourceKind,
      enContext: truncated(pair.en.decodedText),
      cnContext: truncated(pair.cn.decodedText),
      warnings: [],
      ...sourceExtras,
    },
    placeholders: normalized.placeholders,
    flags: {
      exactSameAsEn: normalized.exactSameAsEn,
      asciiOnlyCn: normalized.asciiOnlyCn,
      placeholderMismatch: !normalized.placeholders.sameSequence,
      lstagCountMismatch: normalized.enLstagCount !== normalized.cnLstagCount,
    },
  };
}

function addRequiredCheck(candidate: RawTermCandidate, stats: MutableStats): void {
  if (candidate.sourceKind === 'lstag' && candidate.source.type === 'Spell' && candidate.en === 'Flamebreak' && candidate.cn === '火焰爆裂') {
    stats.samples.requiredChecks.flamebreak = candidate;
  }
  if (candidate.sourceKind === 'lstag' && candidate.source.type === 'Status' && candidate.source.tooltip === 'BURNING' && candidate.cn === '燃烧') {
    stats.samples.requiredChecks.burning = candidate;
  }
  if (candidate.sourceKind === 'lstag' && candidate.source.tooltip === 'ShortRest' && candidate.en === 'Short Rest' && candidate.cn === '短休') {
    stats.samples.requiredChecks.shortRest = candidate;
  }
  if (candidate.source.type === 'Image') {
    stats.samples.requiredChecks.imageCandidates += 1;
  }
}

function pushSample(candidate: RawTermCandidate, stats: MutableStats): void {
  if (candidate.sourceKind === 'lstag' && stats.samples.lstag.length < 30) {
    stats.samples.lstag.push(candidate);
  }
  if (candidate.sourceKind === 'title' && stats.samples.title.length < 30) {
    stats.samples.title.push(candidate);
  }
}

function addLstagCandidate(pair: ContentPair, enSpan: LSTagSpan, cnSpan: LSTagSpan, matchStrategy: LSTagMatchStrategy, warnings: string[], stats: MutableStats, output: RawTermCandidate[]): void {
  const candidate = createCandidate(pair, enSpan.innerText.trim(), cnSpan.innerText.trim(), 'lstag', {
    ...keyParts(enSpan),
    matchStrategy,
    warnings,
  });
  output.push(candidate);
  stats.lstag.candidateCount += 1;
  stats.rawCandidateCount += 1;
  increment(stats.lstag.matchStrategies, matchStrategy);
  addRequiredCheck(candidate, stats);
  pushSample(candidate, stats);
}

function warningFromGroup(pair: ContentPair, span: LSTagSpan | undefined, key: string, enCount: number, cnCount: number, reason: LSTagPairWarning['reason']): LSTagPairWarning {
  return {
    module: pair.module,
    contentuid: pair.contentuid,
    key,
    type: span?.type,
    tooltip: span?.tooltip,
    info: span?.info,
    enCount,
    cnCount,
    reason,
  };
}

function duplicateWarning(pair: ContentPair, span: LSTagSpan | undefined, key: string, enCount: number, cnCount: number, strategy: DuplicateLSTagKeyWarning['strategy']): DuplicateLSTagKeyWarning {
  return {
    module: pair.module,
    contentuid: pair.contentuid,
    key,
    type: span?.type,
    tooltip: span?.tooltip,
    info: span?.info,
    enCount,
    cnCount,
    strategy,
  };
}

function extractLstagCandidates(pair: ContentPair, stats: MutableStats, output: RawTermCandidate[]): void {
  const enSpans = parseLSTagSpans(pair.en.decodedText);
  const cnSpans = parseLSTagSpans(pair.cn.decodedText);
  addSpanStats(enSpans, 'en', stats);
  addSpanStats(cnSpans, 'cn', stats);

  const enTranslatable = enSpans.filter(isTranslatableLSTag);
  const cnTranslatable = cnSpans.filter(isTranslatableLSTag);
  stats.lstag.enTranslatableCount += enTranslatable.length;
  stats.lstag.cnTranslatableCount += cnTranslatable.length;

  const enGroups = groupByKey(enTranslatable);
  const cnGroups = groupByKey(cnTranslatable);
  const allKeys = new Set([...enGroups.keys(), ...cnGroups.keys()]);

  for (const key of allKeys) {
    const enGroup = enGroups.get(key) ?? [];
    const cnGroup = cnGroups.get(key) ?? [];
    const spanForMetadata = enGroup[0] ?? cnGroup[0];

    if (enGroup.length === 1 && cnGroup.length === 1) {
      addLstagCandidate(pair, enGroup[0], cnGroup[0], 'unique-key', [], stats, output);
      continue;
    }

    if (enGroup.length > 0 && cnGroup.length > 0 && enGroup.length === cnGroup.length) {
      stats.lstag.duplicateKeyWarnings.push(duplicateWarning(pair, spanForMetadata, key, enGroup.length, cnGroup.length, 'duplicate-key-order'));
      for (let index = 0; index < enGroup.length; index += 1) {
        addLstagCandidate(pair, enGroup[index], cnGroup[index], 'duplicate-key-order', ['duplicate-key-order'], stats, output);
      }
      continue;
    }

    increment(stats.lstag.matchStrategies, 'unmatched');
    const reason: LSTagPairWarning['reason'] = enGroup.length > 0 && cnGroup.length > 0 ? 'duplicate-key-count-mismatch' : 'unmatched-key';
    stats.lstag.pairWarnings.push(warningFromGroup(pair, spanForMetadata, key, enGroup.length, cnGroup.length, reason));
    if (enGroup.length > 1 || cnGroup.length > 1) {
      stats.lstag.duplicateKeyWarnings.push(duplicateWarning(pair, spanForMetadata, key, enGroup.length, cnGroup.length, 'unmatched'));
    }
  }
}

function isAllCapsSectionHeader(text: string): boolean {
  const letters = text.replace(/[^A-Za-z]/g, '');
  return letters.length >= 3 && letters === letters.toUpperCase() && /[A-Z]/.test(letters);
}

function getTitleFilterReasons(pair: ContentPair): TitleFilterReason[] {
  const reasons: TitleFilterReason[] = [];
  const en = pair.en.decodedText;
  const cn = pair.cn.decodedText;
  const plainEn = stripLSTagMarkup(en);
  if (pair.contentuid === zeroUid) {
    reasons.push('zeroUid');
  }
  if (countBr(en) > 0 || countBr(cn) > 0) {
    reasons.push('hasBr');
  }
  if (extractPlaceholders(en).length > 0) {
    reasons.push('hasPlaceholder');
  }
  if (parseLSTagSpans(en).length > 0 || parseLSTagSpans(cn).length > 0) {
    reasons.push('hasLstag');
  }
  if (plainEn.length > thresholds.titleMaxLength) {
    reasons.push('tooLong');
  }
  if (sentenceEndPattern.test(plainEn) || sentenceEndPattern.test(stripLSTagMarkup(cn))) {
    reasons.push('sentencePunctuation');
  }
  if (isAllCapsSectionHeader(plainEn)) {
    reasons.push('allCapsSectionHeader');
  }
  return reasons;
}

function extractTitleCandidate(pair: ContentPair, stats: MutableStats, output: RawTermCandidate[]): void {
  const reasons = getTitleFilterReasons(pair);
  if (reasons.length > 0) {
    for (const reason of reasons) {
      increment(stats.title.filterReasons, reason);
    }
    if (reasons.includes('tooLong') && stats.title.tooLongSamples.length < 30) {
      const en = stripLSTagMarkup(pair.en.decodedText);
      stats.title.tooLongSamples.push({ module: pair.module, contentuid: pair.contentuid, en: truncated(en), cn: truncated(pair.cn.decodedText), length: en.length });
    }
    return;
  }

  const en = normalizeWhitespace(stripLSTagMarkup(pair.en.decodedText));
  const cn = normalizeWhitespace(stripLSTagMarkup(pair.cn.decodedText));
  if (en.length === 0 || cn.length === 0) {
    return;
  }
  const candidate = createCandidate(pair, en, cn, 'title', { warnings: [] });
  output.push(candidate);
  stats.title.candidateCount += 1;
  stats.rawCandidateCount += 1;
  if (stats.title.acceptedSamples.length < 30) {
    stats.title.acceptedSamples.push({ module: pair.module, contentuid: pair.contentuid, en, cn });
  }
  pushSample(candidate, stats);
}

export function extractRawTermCandidates(pairs: ContentPair[]): { candidates: RawTermCandidate[]; stats: TermExtractionStats } {
  const stats = createInitialStats();
  const candidates: RawTermCandidate[] = [];

  for (const pair of pairs) {
    extractLstagCandidates(pair, stats, candidates);
    extractTitleCandidate(pair, stats, candidates);
  }

  stats.samples.requiredChecks.actionRxesourceSuspiciousCount = stats.lstag.suspiciousTypes.ActionRxesource ?? 0;

  return { candidates, stats };
}

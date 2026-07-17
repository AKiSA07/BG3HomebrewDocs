import crypto from 'node:crypto';
import type {
  DictionaryStats,
  RawTermCandidate,
  TermDictionary,
  TermEntry,
  TermSense,
  TermSource,
  TranslationVariant,
} from '../types.js';

interface MutableVariant extends TranslationVariant {
  sources: TermSource[];
}

interface MutableSense {
  senseId: string;
  normalizedEn: string;
  sourceKind: RawTermCandidate['sourceKind'];
  type?: string;
  tooltip?: string;
  infoValues: Set<string>;
  variantsByNormalizedCn: Map<string, MutableVariant>;
  sources: TermSource[];
}

interface MutableEntry {
  id: string;
  en: string;
  normalizedEn: string;
  sensesByKey: Map<string, MutableSense>;
}

export interface ConflictSenseSummary {
  entryId: string;
  en: string;
  normalizedEn: string;
  senseId: string;
  sourceKind: RawTermCandidate['sourceKind'];
  type?: string;
  tooltip?: string;
  variants: Array<Pick<TranslationVariant, 'cn' | 'normalizedCn' | 'count' | 'flags'>>;
  sources: TermSource[];
}

export interface AggregateResult {
  dictionary: TermDictionary;
  conflicts: ConflictSenseSummary[];
}

function normalizeEnglishKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

function normalizeChineseKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

function stableId(prefix: string, parts: string[]): string {
  const hash = crypto.createHash('sha1').update(parts.join('\u0000')).digest('hex').slice(0, 16);
  return `${prefix}_${hash}`;
}

function senseKey(normalizedEn: string, sourceKind: string, type?: string, tooltip?: string): string {
  return [normalizedEn, sourceKind, type ?? '', tooltip ?? ''].join('\u0000');
}

function isAllowlistedEnglish(cn: string, allowlistedEnglishTerms: Set<string>): boolean {
  const key = cn.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
  return allowlistedEnglishTerms.has(key);
}

function cloneSource(source: TermSource): TermSource {
  return {
    ...source,
    warnings: [...source.warnings],
  };
}

function variantIsSuspicious(variant: TranslationVariant): boolean {
  return variant.flags.placeholderMismatch || variant.flags.lstagCountMismatch;
}

function choosePreferredCn(variants: TranslationVariant[]): string | undefined {
  const clean = variants.filter((variant) => !variant.flags.untranslated && !variantIsSuspicious(variant));
  if (clean.length === 0) {
    return undefined;
  }
  const sorted = [...clean].sort((left, right) => {
    if (right.count !== left.count) {
      return right.count - left.count;
    }
    return left.normalizedCn.localeCompare(right.normalizedCn, 'zh-Hans-CN');
  });
  return sorted[0]?.cn;
}

function addCandidate(entry: MutableEntry, candidate: RawTermCandidate, allowlistedEnglishTerms: Set<string>): void {
  const type = candidate.source.type;
  const tooltip = candidate.source.tooltip;
  const key = senseKey(entry.normalizedEn, candidate.sourceKind, type, tooltip);
  let sense = entry.sensesByKey.get(key);
  if (sense === undefined) {
    sense = {
      senseId: stableId('sense', [entry.normalizedEn, candidate.sourceKind, type ?? '', tooltip ?? '']),
      normalizedEn: entry.normalizedEn,
      sourceKind: candidate.sourceKind,
      type,
      tooltip,
      infoValues: new Set<string>(),
      variantsByNormalizedCn: new Map<string, MutableVariant>(),
      sources: [],
    };
    entry.sensesByKey.set(key, sense);
  }

  if (candidate.source.info !== undefined) {
    sense.infoValues.add(candidate.source.info);
  }
  const source = cloneSource(candidate.source);
  sense.sources.push(source);

  const normalizedCn = normalizeChineseKey(candidate.cn);
  const allowlistedEnglish = candidate.flags.asciiOnlyCn && isAllowlistedEnglish(candidate.cn, allowlistedEnglishTerms);
  let variant = sense.variantsByNormalizedCn.get(normalizedCn);
  if (variant === undefined) {
    const untranslated = candidate.flags.exactSameAsEn || (candidate.flags.asciiOnlyCn && !allowlistedEnglish);
    variant = {
      cn: candidate.cn.trim().replace(/\s+/g, ' '),
      normalizedCn,
      count: 0,
      sources: [],
      flags: {
        untranslated,
        exactSameAsEn: candidate.flags.exactSameAsEn,
        asciiOnlyCn: candidate.flags.asciiOnlyCn,
        allowlistedEnglish,
        placeholderMismatch: candidate.flags.placeholderMismatch,
        lstagCountMismatch: candidate.flags.lstagCountMismatch,
      },
    };
    sense.variantsByNormalizedCn.set(normalizedCn, variant);
  }

  variant.count += 1;
  variant.sources.push(source);
  variant.flags.exactSameAsEn ||= candidate.flags.exactSameAsEn;
  variant.flags.asciiOnlyCn ||= candidate.flags.asciiOnlyCn;
  variant.flags.allowlistedEnglish ||= allowlistedEnglish;
  variant.flags.untranslated ||= candidate.flags.exactSameAsEn || (candidate.flags.asciiOnlyCn && !allowlistedEnglish);
  variant.flags.placeholderMismatch ||= candidate.flags.placeholderMismatch;
  variant.flags.lstagCountMismatch ||= candidate.flags.lstagCountMismatch;
}

function finalizeSense(mutable: MutableSense): TermSense {
  const translations = [...mutable.variantsByNormalizedCn.values()].sort((left, right) => left.normalizedCn.localeCompare(right.normalizedCn, 'zh-Hans-CN'));
  const hasConflict = translations.length > 1;
  const hasUntranslated = translations.some((variant) => variant.flags.untranslated);
  const hasExactSameAsEn = translations.some((variant) => variant.flags.exactSameAsEn);
  const hasAsciiOnlyCn = translations.some((variant) => variant.flags.asciiOnlyCn);
  const hasAllowlistedEnglish = translations.some((variant) => variant.flags.allowlistedEnglish);
  const hasSuspiciousData = translations.some((variant) => variant.flags.placeholderMismatch || variant.flags.lstagCountMismatch);
  const infoValues = [...mutable.infoValues].sort();
  return {
    senseId: mutable.senseId,
    sourceKind: mutable.sourceKind,
    type: mutable.type,
    tooltip: mutable.tooltip,
    info: infoValues.length === 1 ? infoValues[0] : undefined,
    translations,
    preferredCn: choosePreferredCn(translations),
    sources: mutable.sources,
    flags: {
      hasConflict,
      hasUntranslated,
      hasExactSameAsEn,
      hasAsciiOnlyCn,
      hasAllowlistedEnglish,
      hasSuspiciousData,
    },
  };
}

function finalizeEntry(mutable: MutableEntry): TermEntry {
  const senses = [...mutable.sensesByKey.values()]
    .map(finalizeSense)
    .sort((left, right) => {
      const leftKey = [left.sourceKind, left.type ?? '', left.tooltip ?? ''].join('\u0000');
      const rightKey = [right.sourceKind, right.type ?? '', right.tooltip ?? ''].join('\u0000');
      return leftKey.localeCompare(rightKey);
    });
  return {
    id: mutable.id,
    en: mutable.en,
    normalizedEn: mutable.normalizedEn,
    senses,
    flags: {
      hasMultipleSenses: senses.length > 1,
      hasConflict: senses.some((sense) => sense.flags.hasConflict),
      hasUntranslated: senses.some((sense) => sense.flags.hasUntranslated),
      hasExactSameAsEn: senses.some((sense) => sense.flags.hasExactSameAsEn),
      hasAsciiOnlyCn: senses.some((sense) => sense.flags.hasAsciiOnlyCn),
      hasSuspiciousData: senses.some((sense) => sense.flags.hasSuspiciousData),
    },
  };
}

function collectConflicts(entries: TermEntry[]): ConflictSenseSummary[] {
  const conflicts: ConflictSenseSummary[] = [];
  for (const entry of entries) {
    for (const sense of entry.senses) {
      if (!sense.flags.hasConflict) {
        continue;
      }
      conflicts.push({
        entryId: entry.id,
        en: entry.en,
        normalizedEn: entry.normalizedEn,
        senseId: sense.senseId,
        sourceKind: sense.sourceKind,
        type: sense.type,
        tooltip: sense.tooltip,
        variants: sense.translations.map((variant) => ({
          cn: variant.cn,
          normalizedCn: variant.normalizedCn,
          count: variant.count,
          flags: variant.flags,
        })),
        sources: sense.sources,
      });
    }
  }
  return conflicts;
}

function buildDictionaryStats(entries: TermEntry[], candidateCount: number): DictionaryStats {
  let senseCount = 0;
  let translationVariantCount = 0;
  let conflictSenseCount = 0;
  let untranslatedVariantCount = 0;
  let suspiciousVariantCount = 0;
  let multipleSenseEntryCount = 0;

  for (const entry of entries) {
    if (entry.flags.hasMultipleSenses) {
      multipleSenseEntryCount += 1;
    }
    for (const sense of entry.senses) {
      senseCount += 1;
      if (sense.flags.hasConflict) {
        conflictSenseCount += 1;
      }
      for (const variant of sense.translations) {
        translationVariantCount += 1;
        if (variant.flags.untranslated) {
          untranslatedVariantCount += 1;
        }
        if (variant.flags.placeholderMismatch || variant.flags.lstagCountMismatch) {
          suspiciousVariantCount += 1;
        }
      }
    }
  }

  return {
    candidateCount,
    entryCount: entries.length,
    senseCount,
    translationVariantCount,
    conflictSenseCount,
    untranslatedVariantCount,
    suspiciousVariantCount,
    multipleSenseEntryCount,
  };
}

export function aggregateRawTermCandidates(candidates: RawTermCandidate[], allowlistedEnglishTerms: Set<string> = new Set()): { entries: TermEntry[]; stats: DictionaryStats; conflicts: ConflictSenseSummary[] } {
  const entriesByNormalizedEn = new Map<string, MutableEntry>();

  for (const candidate of candidates) {
    const normalizedEn = normalizeEnglishKey(candidate.en);
    let entry = entriesByNormalizedEn.get(normalizedEn);
    if (entry === undefined) {
      entry = {
        id: stableId('entry', [normalizedEn]),
        en: candidate.en.trim().replace(/\s+/g, ' '),
        normalizedEn,
        sensesByKey: new Map<string, MutableSense>(),
      };
      entriesByNormalizedEn.set(normalizedEn, entry);
    }
    addCandidate(entry, candidate, allowlistedEnglishTerms);
  }

  const entries = [...entriesByNormalizedEn.values()]
    .map(finalizeEntry)
    .sort((left, right) => left.normalizedEn.localeCompare(right.normalizedEn));
  const stats = buildDictionaryStats(entries, candidates.length);
  const conflicts = collectConflicts(entries);
  return { entries, stats, conflicts };
}

export function buildTermDictionary(params: {
  candidates: RawTermCandidate[];
  generatedAt: string;
  sourceRoot: string;
  stats: Omit<TermDictionary['stats'], 'dictionary'>;
  allowlistedEnglishTerms?: Set<string>;
}): AggregateResult {
  const aggregate = aggregateRawTermCandidates(params.candidates, params.allowlistedEnglishTerms);
  return {
    dictionary: {
      schemaVersion: 1,
      generatedAt: params.generatedAt,
      sourceRoot: params.sourceRoot,
      stats: {
        ...params.stats,
        dictionary: aggregate.stats,
      },
      entries: aggregate.entries,
    },
    conflicts: aggregate.conflicts,
  };
}

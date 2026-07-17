import type { TermDictionary, TermEntry, TermSense } from '../types.js';

export interface GlossarySenseEntry {
  type?: string;
  tooltip?: string;
  preferredCn?: string;
}

export interface GlossaryEntry {
  en: string;
  preferredCn?: string;
  ambiguous: boolean;
  senses: GlossarySenseEntry[];
  occurrences: number;
}

export interface BuildGlossaryOptions {
  minLen?: number;
  allowlist?: readonly string[];
}

export interface BuildGlossaryStats {
  candidateTerms: number;
  reliableTerms: number;
  minLenFiltered: number;
  matchedTerms: number;
  ambiguousTerms: number;
}

export interface BuildGlossaryResult {
  entries: GlossaryEntry[];
  stats: BuildGlossaryStats;
}

interface CandidateTerm {
  en: string;
  sortKey: string;
  senses: GlossarySenseEntry[];
  preferredValues: string[];
}

const DEFAULT_MIN_LEN = 3;
const DEFAULT_ALLOWLIST = ['AC', 'HP', 'DR'] as const;

function isAllowedShortTerm(en: string, allowlist: ReadonlySet<string>): boolean {
  return allowlist.has(en) || allowlist.has(en.toLocaleUpperCase('en-US'));
}

function isFilteredByMinLength(en: string, minLen: number, allowlist: ReadonlySet<string>): boolean {
  const trimmed = en.trim();
  if (!/^[A-Za-z]+$/.test(trimmed)) {
    return false;
  }
  return trimmed.length < minLen && !isAllowedShortTerm(trimmed, allowlist);
}

function sensePreferredCnIsReliable(sense: TermSense): boolean {
  if (sense.preferredCn === undefined) {
    return false;
  }
  return sense.translations.some((variant) => variant.cn === sense.preferredCn && !variant.flags.untranslated);
}

function collectReliableSenses(entry: TermEntry): GlossarySenseEntry[] {
  const senses: GlossarySenseEntry[] = [];
  const seen = new Set<string>();
  for (const sense of entry.senses) {
    if (!sensePreferredCnIsReliable(sense)) {
      continue;
    }
    const item: GlossarySenseEntry = {
      type: sense.type,
      tooltip: sense.tooltip,
      preferredCn: sense.preferredCn,
    };
    const key = `${item.type ?? ''}\u0000${item.tooltip ?? ''}\u0000${item.preferredCn ?? ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      senses.push(item);
    }
  }
  return senses;
}

function uniquePreferredValues(senses: GlossarySenseEntry[]): string[] {
  return Array.from(new Set(senses.map((sense) => sense.preferredCn).filter((value): value is string => value !== undefined))).sort((a, b) => a.localeCompare(b, 'en-US'));
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTermPattern(en: string): RegExp {
  const phrase = en.trim().split(/\s+/).map(escapeRegExp).join('\\s+');
  return new RegExp(`(^|[^A-Za-z0-9])(${phrase})(?=$|[^A-Za-z0-9])`, 'gi');
}

function rangeOverlapsOccupied(start: number, end: number, occupiedRanges: Array<[number, number]>): boolean {
  return occupiedRanges.some(([occupiedStart, occupiedEnd]) => start < occupiedEnd && end > occupiedStart);
}

function countAvailableOccurrences(docText: string, en: string, occupiedRanges: Array<[number, number]>): number {
  const regex = buildTermPattern(en);
  let count = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(docText)) !== null) {
    const prefix = match[1] ?? '';
    const matchedTerm = match[2] ?? '';
    const start = match.index + prefix.length;
    const end = start + matchedTerm.length;
    if (!rangeOverlapsOccupied(start, end, occupiedRanges)) {
      occupiedRanges.push([start, end]);
      count += 1;
    }
    if (match[0].length === 0) {
      regex.lastIndex += 1;
    }
  }
  return count;
}

function senseEnglishText(sense: TermSense): string | undefined {
  const maybeSenseWithEn = sense as TermSense & { en?: unknown };
  return typeof maybeSenseWithEn.en === 'string' && maybeSenseWithEn.en.trim().length > 0 ? maybeSenseWithEn.en : undefined;
}

function collectEnglishTexts(entry: TermEntry): string[] {
  const values = new Set<string>([entry.en]);
  for (const sense of entry.senses) {
    const senseEn = senseEnglishText(sense);
    if (senseEn !== undefined) {
      values.add(senseEn);
    }
  }
  return Array.from(values);
}

function collectCandidates(dict: TermDictionary, options: Required<BuildGlossaryOptions>): { candidates: CandidateTerm[]; stats: Pick<BuildGlossaryStats, 'candidateTerms' | 'reliableTerms' | 'minLenFiltered'> } {
  const allowlist = new Set(options.allowlist);
  const candidates: CandidateTerm[] = [];
  let reliableTerms = 0;
  let minLenFiltered = 0;

  for (const entry of dict.entries) {
    const senses = collectReliableSenses(entry);
    if (senses.length === 0) {
      continue;
    }

    for (const en of collectEnglishTexts(entry)) {
      if (en.trim().length === 0) {
        continue;
      }
      reliableTerms += 1;
      if (isFilteredByMinLength(en, options.minLen, allowlist)) {
        minLenFiltered += 1;
        continue;
      }
      candidates.push({
        en,
        sortKey: en.toLocaleLowerCase('en-US'),
        senses,
        preferredValues: uniquePreferredValues(senses),
      });
    }
  }

  return {
    candidates,
    stats: {
      candidateTerms: dict.entries.length,
      reliableTerms,
      minLenFiltered,
    },
  };
}

function normalizeOptions(options: BuildGlossaryOptions = {}): Required<BuildGlossaryOptions> {
  return {
    minLen: options.minLen ?? DEFAULT_MIN_LEN,
    allowlist: options.allowlist ?? DEFAULT_ALLOWLIST,
  };
}

export function buildGlossaryForDocWithStats(dict: TermDictionary, docText: string, options: BuildGlossaryOptions = {}): BuildGlossaryResult {
  const normalizedOptions = normalizeOptions(options);
  const { candidates, stats } = collectCandidates(dict, normalizedOptions);
  const occupiedRanges: Array<[number, number]> = [];
  const matchedEntries: GlossaryEntry[] = [];

  const sortedCandidates = [...candidates].sort((a, b) => {
    const lengthDelta = b.en.length - a.en.length;
    if (lengthDelta !== 0) {
      return lengthDelta;
    }
    return a.sortKey.localeCompare(b.sortKey, 'en-US');
  });

  for (const candidate of sortedCandidates) {
    const occurrences = countAvailableOccurrences(docText, candidate.en, occupiedRanges);
    if (occurrences === 0) {
      continue;
    }
    const ambiguous = candidate.preferredValues.length > 1;
    matchedEntries.push({
      en: candidate.en,
      preferredCn: ambiguous ? undefined : candidate.preferredValues[0],
      ambiguous,
      senses: candidate.senses,
      occurrences,
    });
  }

  matchedEntries.sort((a, b) => a.en.localeCompare(b.en, 'en-US'));

  return {
    entries: matchedEntries,
    stats: {
      ...stats,
      matchedTerms: matchedEntries.length,
      ambiguousTerms: matchedEntries.filter((entry) => entry.ambiguous).length,
    },
  };
}

export function buildGlossaryForDoc(dict: TermDictionary, docText: string, options: BuildGlossaryOptions = {}): GlossaryEntry[] {
  return buildGlossaryForDocWithStats(dict, docText, options).entries;
}

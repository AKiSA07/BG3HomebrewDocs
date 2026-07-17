import type { SearchQuery, SearchResult, TermDictionary, TermEntry, TermSense, TermSourceKind } from '../types.js';
import { effectiveSenseType, getDictionaryIndex, normalizeSearchText, lowercaseSearchText } from './dictionary.js';

export interface LookupExactOptions {
  type?: string;
  tooltip?: string;
  sourceKind?: TermSourceKind;
  includeUntranslated?: boolean;
  includeSuspicious?: boolean;
  includeConflicts?: boolean;
}

export interface PreferredTranslationOptions {
  type?: string;
  tooltip?: string;
  sourceKind?: TermSourceKind;
  includeUntranslated?: boolean;
  includeSuspicious?: boolean;
}

function isUntranslatedSense(sense: TermSense): boolean {
  if (sense.preferredCn !== undefined) {
    return false;
  }
  return sense.translations.length > 0 && sense.translations.every((variant) => variant.flags.untranslated);
}

function senseMatchesFilters(sense: TermSense, options: LookupExactOptions): boolean {
  if (options.type !== undefined && effectiveSenseType(sense) !== options.type) {
    return false;
  }
  if (options.tooltip !== undefined && sense.tooltip !== options.tooltip) {
    return false;
  }
  if (options.sourceKind !== undefined && sense.sourceKind !== options.sourceKind) {
    return false;
  }
  if (options.includeConflicts === false && sense.flags.hasConflict) {
    return false;
  }
  if (options.includeSuspicious !== true && sense.flags.hasSuspiciousData) {
    return false;
  }
  if (options.includeUntranslated !== true && isUntranslatedSense(sense)) {
    return false;
  }
  return true;
}

function entryWithSenses(entry: TermEntry, senses: TermSense[]): TermEntry {
  return {
    ...entry,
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

function filterEntrySenses(entry: TermEntry, options: LookupExactOptions): TermEntry | undefined {
  const senses = entry.senses.filter((sense) => senseMatchesFilters(sense, options));
  if (senses.length === 0) {
    return undefined;
  }
  return entryWithSenses(entry, senses);
}

function uniqueEntries(entries: TermEntry[]): TermEntry[] {
  const result: TermEntry[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!seen.has(entry.id)) {
      seen.add(entry.id);
      result.push(entry);
    }
  }
  return result;
}

function queryOptions(query: SearchQuery): Required<Pick<LookupExactOptions, 'includeUntranslated' | 'includeSuspicious' | 'includeConflicts'>> & Omit<LookupExactOptions, 'includeUntranslated' | 'includeSuspicious' | 'includeConflicts'> {
  return {
    type: query.type,
    tooltip: query.tooltip,
    sourceKind: query.sourceKind,
    includeUntranslated: query.includeUntranslated ?? false,
    includeSuspicious: query.includeSuspicious ?? false,
    includeConflicts: query.includeConflicts ?? true,
  };
}

function makeResult(entry: TermEntry, matchedBy: SearchResult['matchedBy'], score: number): SearchResult {
  return {
    entry,
    matchedSenses: entry.senses,
    score,
    matchedBy,
  };
}

export function lookupExact(dict: TermDictionary, en: string, options: LookupExactOptions = {}): TermEntry | undefined {
  const index = getDictionaryIndex(dict);
  const exactCandidates = index.exactEn.get(en) ?? [];
  for (const entry of exactCandidates) {
    const filtered = filterEntrySenses(entry, { ...options, includeConflicts: options.includeConflicts ?? true });
    if (filtered !== undefined) {
      return filtered;
    }
  }

  const lowerCandidates = index.lowercaseEn.get(lowercaseSearchText(en)) ?? [];
  for (const entry of lowerCandidates) {
    const filtered = filterEntrySenses(entry, { ...options, includeConflicts: options.includeConflicts ?? true });
    if (filtered !== undefined) {
      return filtered;
    }
  }

  const normalizedCandidates = index.normalizedEn.get(normalizeSearchText(en)) ?? [];
  for (const entry of normalizedCandidates) {
    const filtered = filterEntrySenses(entry, { ...options, includeConflicts: options.includeConflicts ?? true });
    if (filtered !== undefined) {
      return filtered;
    }
  }

  return undefined;
}

export function findByType(dict: TermDictionary, type: string, options: Omit<LookupExactOptions, 'type'> = {}): TermEntry[] {
  const index = getDictionaryIndex(dict);
  const candidates = index.byType.get(type) ?? [];
  const results: TermEntry[] = [];
  for (const entry of candidates) {
    const filtered = filterEntrySenses(entry, { ...options, type, includeConflicts: options.includeConflicts ?? true });
    if (filtered !== undefined) {
      results.push(filtered);
    }
  }
  return results;
}

export function searchTerms(dict: TermDictionary, query: SearchQuery): SearchResult[] {
  const mode = query.mode ?? 'exact';
  const limit = query.limit ?? 20;
  const options = queryOptions(query);
  const normalizedText = normalizeSearchText(query.text);
  const index = getDictionaryIndex(dict);

  if (mode === 'exact') {
    const exact: SearchResult[] = [];
    for (const entry of index.exactEn.get(query.text) ?? []) {
      const filtered = filterEntrySenses(entry, options);
      if (filtered !== undefined) {
        exact.push(makeResult(filtered, 'exact', 1));
      }
    }
    if (exact.length > 0) {
      return exact.slice(0, limit);
    }

    const caseInsensitive: SearchResult[] = [];
    for (const entry of index.lowercaseEn.get(lowercaseSearchText(query.text)) ?? []) {
      const filtered = filterEntrySenses(entry, options);
      if (filtered !== undefined) {
        caseInsensitive.push(makeResult(filtered, 'case-insensitive', 0.98));
      }
    }
    if (caseInsensitive.length > 0) {
      return caseInsensitive.slice(0, limit);
    }

    const normalized: SearchResult[] = [];
    for (const entry of index.normalizedEn.get(normalizedText) ?? []) {
      const filtered = filterEntrySenses(entry, options);
      if (filtered !== undefined) {
        normalized.push(makeResult(filtered, 'normalized', 0.95));
      }
    }
    return normalized.slice(0, limit);
  }

  const results: SearchResult[] = [];
  const candidates = query.type !== undefined ? uniqueEntries(index.byType.get(query.type) ?? []) : dict.entries;
  for (const entry of candidates) {
    if (!entry.normalizedEn.includes(normalizedText) && !normalizedText.includes(entry.normalizedEn)) {
      continue;
    }
    const filtered = filterEntrySenses(entry, options);
    if (filtered !== undefined) {
      results.push(makeResult(filtered, 'contains', entry.normalizedEn === normalizedText ? 0.95 : 0.7));
      if (results.length >= limit) {
        break;
      }
    }
  }
  return results;
}

export function getPreferredTranslation(entry: TermEntry, opts: PreferredTranslationOptions = {}): string | undefined {
  const senses = entry.senses.filter((sense) => senseMatchesFilters(sense, {
    type: opts.type,
    tooltip: opts.tooltip,
    sourceKind: opts.sourceKind,
    includeUntranslated: opts.includeUntranslated ?? false,
    includeSuspicious: opts.includeSuspicious ?? false,
    includeConflicts: true,
  }));

  for (const sense of senses) {
    if (sense.preferredCn !== undefined) {
      return sense.preferredCn;
    }
    if (opts.includeUntranslated === true) {
      const fallback = sense.translations.find((variant) => !variant.flags.placeholderMismatch && !variant.flags.lstagCountMismatch)?.cn;
      if (fallback !== undefined) {
        return fallback;
      }
    }
  }
  return undefined;
}

import fs from 'node:fs';
import path from 'node:path';
import { loadDictionary } from '../search/dictionary.js';
import { searchTerms } from '../search/query.js';
import type { SearchResult, TermDictionary, TermEntry, TermSense } from '../types.js';
import { qaDefaults } from './config.js';
import { normalizeTermToken, tokenizeBasic } from './tokenize.js';
import type { DocChunk, DocIndex, QueryExpansion, RetrievalOptions, RetrievalResult } from './types.js';

const DEFAULT_TOP_K = 6;
const DEFAULT_CANDIDATE_K = 50;
const EXPANDED_TOKEN_WEIGHT = 0.6;
const MAX_EXPANDED_TERMS = 20;
const MAX_TRANSLATIONS_PER_TERM = 3;

interface WeightedQueryToken {
  token: string;
  weight: number;
  expanded: boolean;
}

interface CandidateScore {
  chunk: DocChunk;
  bm25Score: number;
  matchedTokens: string[];
  matchedExpandedTokens: string[];
}

interface CnAlias {
  cn: string;
  en: string;
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(path.resolve(filePath), 'utf8')) as T;
}

export function loadDocIndex(indexPath: string = qaDefaults.indexPath): DocIndex {
  return readJson<DocIndex>(indexPath);
}

function addToken(map: Map<string, WeightedQueryToken>, token: string, weight: number, expanded: boolean): void {
  if (token.length === 0) {
    return;
  }
  const existing = map.get(token);
  if (existing === undefined || weight > existing.weight) {
    map.set(token, { token, weight, expanded });
  }
}

function tokensForTermText(text: string): string[] {
  const normalized = normalizeTermToken(text);
  return unique([...tokenizeBasic(text), `term:${normalized}`]);
}

function collectChineseTranslations(entry: TermEntry): string[] {
  const translations: string[] = [];
  const seen = new Set<string>();
  for (const sense of entry.senses) {
    const values = [sense.preferredCn, ...sense.translations.map((variant) => variant.cn)].filter((value): value is string => value !== undefined && value.trim().length > 0);
    for (const value of values) {
      const key = normalizeTermToken(value);
      if (!seen.has(key)) {
        seen.add(key);
        translations.push(value);
      }
      if (translations.length >= MAX_TRANSLATIONS_PER_TERM) {
        return translations;
      }
    }
  }
  return translations;
}

function collectSenseChineseAliases(sense: TermSense): string[] {
  return [sense.preferredCn, ...sense.translations.map((variant) => variant.cn)].filter((value): value is string => value !== undefined && value.trim().length >= 2);
}

function extractEnglishPhrases(text: string): string[] {
  const spans = text.match(/[A-Za-z][A-Za-z0-9'’._-]*(?:\s+[A-Za-z][A-Za-z0-9'’._-]*)*/g) ?? [];
  const phrases: string[] = [];
  for (const span of spans) {
    const words = span.trim().split(/\s+/).filter(Boolean);
    const maxNgram = Math.min(4, words.length);
    for (let size = maxNgram; size >= 1; size -= 1) {
      for (let start = 0; start + size <= words.length; start += 1) {
        const phrase = words.slice(start, start + size).join(' ');
        if (phrase.length >= 2) {
          phrases.push(phrase);
        }
      }
    }
  }
  return unique(phrases);
}

function buildCnAliases(dict: TermDictionary): CnAlias[] {
  const aliases = new Map<string, string>();
  for (const entry of dict.entries) {
    for (const sense of entry.senses) {
      for (const cn of collectSenseChineseAliases(sense)) {
        const normalized = normalizeTermToken(cn);
        if (normalized.length >= 2 && !aliases.has(normalized)) {
          aliases.set(normalized, entry.en);
        }
      }
    }
  }
  return [...aliases.entries()]
    .map(([cn, en]) => ({ cn, en }))
    .sort((left, right) => right.cn.length - left.cn.length || left.cn.localeCompare(right.cn));
}

function addMatchedTerm(matchedTerms: QueryExpansion['matchedTerms'], term: QueryExpansion['matchedTerms'][number]): void {
  const key = `${term.source}\u0000${term.input}\u0000${term.en ?? ''}\u0000${term.cn ?? ''}`;
  if (!matchedTerms.some((item) => `${item.source}\u0000${item.input}\u0000${item.en ?? ''}\u0000${item.cn ?? ''}` === key)) {
    matchedTerms.push(term);
  }
}

function expandEnglishToChinese(dict: TermDictionary, query: string, expandedTokens: Set<string>, matchedTerms: QueryExpansion['matchedTerms']): void {
  const phrases = extractEnglishPhrases(query);
  let matchedCount = 0;
  for (const phrase of phrases) {
    if (matchedCount >= MAX_EXPANDED_TERMS) {
      break;
    }
    let results: SearchResult[] = searchTerms(dict, { text: phrase, mode: 'exact', limit: 5 });
    if (results.length === 0) {
      results = searchTerms(dict, { text: phrase, mode: 'contains', limit: 5 });
    }
    for (const result of results) {
      if (matchedCount >= MAX_EXPANDED_TERMS) {
        break;
      }
      const translations = collectChineseTranslations(result.entry);
      if (translations.length === 0) {
        continue;
      }
      matchedCount += 1;
      for (const cn of translations) {
        for (const token of tokensForTermText(cn)) {
          expandedTokens.add(token);
        }
        addMatchedTerm(matchedTerms, {
          input: phrase,
          en: result.entry.en,
          cn,
          source: 'en-to-cn',
          weight: EXPANDED_TOKEN_WEIGHT,
        });
      }
    }
  }
}

function expandChineseToEnglish(dict: TermDictionary, query: string, expandedTokens: Set<string>, matchedTerms: QueryExpansion['matchedTerms']): void {
  const normalizedQuery = normalizeTermToken(query);
  const aliases = buildCnAliases(dict);
  let matchedCount = 0;
  for (const alias of aliases) {
    if (matchedCount >= MAX_EXPANDED_TERMS) {
      break;
    }
    if (!normalizedQuery.includes(alias.cn)) {
      continue;
    }
    matchedCount += 1;
    for (const token of tokensForTermText(alias.en)) {
      expandedTokens.add(token);
    }
    addMatchedTerm(matchedTerms, {
      input: alias.cn,
      en: alias.en,
      cn: alias.cn,
      source: 'cn-to-en',
      weight: EXPANDED_TOKEN_WEIGHT,
    });
  }
}

export function expandQuery(question: string, dictionaryPath: string = qaDefaults.dictionaryPath): QueryExpansion {
  const dict = loadDictionary(dictionaryPath);
  const originalTokens = unique(tokenizeBasic(question));
  const expandedTokenSet = new Set<string>();
  const matchedTerms: QueryExpansion['matchedTerms'] = [];

  expandEnglishToChinese(dict, question, expandedTokenSet, matchedTerms);
  expandChineseToEnglish(dict, question, expandedTokenSet, matchedTerms);

  for (const token of originalTokens) {
    expandedTokenSet.delete(token);
  }

  return {
    originalText: question,
    originalTokens,
    expandedTokens: [...expandedTokenSet].slice(0, MAX_EXPANDED_TERMS * MAX_TRANSLATIONS_PER_TERM * 8),
    matchedTerms,
  };
}

function buildWeightedQuery(expansion: QueryExpansion): WeightedQueryToken[] {
  const map = new Map<string, WeightedQueryToken>();
  for (const token of expansion.originalTokens) {
    addToken(map, token, 1, false);
  }
  for (const token of expansion.expandedTokens) {
    addToken(map, token, EXPANDED_TOKEN_WEIGHT, true);
  }
  return [...map.values()];
}

function countTokens(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}

function scoreBm25(index: DocIndex, chunk: DocChunk, queryTokens: WeightedQueryToken[]): CandidateScore {
  const counts = countTokens(chunk.tokens);
  const docLength = chunk.tokens.length || 1;
  const avgDocLength = index.avgDocLength || 1;
  const k1 = index.bm25.k1;
  const b = index.bm25.b;
  const documentCount = index.chunkCount || index.chunks.length;
  let bm25Score = 0;
  const matchedTokens: string[] = [];
  const matchedExpandedTokens: string[] = [];

  for (const queryToken of queryTokens) {
    const tf = counts.get(queryToken.token) ?? 0;
    if (tf <= 0) {
      continue;
    }
    const df = index.bm25.docFreq[queryToken.token] ?? 0;
    if (df <= 0) {
      continue;
    }
    const idf = Math.log(1 + (documentCount - df + 0.5) / (df + 0.5));
    const denominator = tf + k1 * (1 - b + b * (docLength / avgDocLength));
    bm25Score += queryToken.weight * idf * ((tf * (k1 + 1)) / denominator);
    matchedTokens.push(queryToken.token);
    if (queryToken.expanded) {
      matchedExpandedTokens.push(queryToken.token);
    }
  }

  return {
    chunk,
    bm25Score,
    matchedTokens: unique(matchedTokens),
    matchedExpandedTokens: unique(matchedExpandedTokens),
  };
}

function titleBoost(chunk: DocChunk, expansion: QueryExpansion): number {
  const titleText = chunk.titlePath.join(' ');
  const titleTokens = new Set(tokenizeBasic(titleText));
  let boost = 0;
  for (const token of expansion.originalTokens) {
    if (titleTokens.has(token) || normalizeTermToken(titleText).includes(normalizeTermToken(token.replace(/^term:/, '')))) {
      boost += 0.35;
    }
  }
  for (const token of expansion.expandedTokens) {
    if (titleTokens.has(token) || normalizeTermToken(titleText).includes(normalizeTermToken(token.replace(/^term:/, '')))) {
      boost += 0.15;
    }
  }
  for (const term of expansion.matchedTerms) {
    if (term.cn !== undefined && titleText.includes(term.cn)) {
      boost += 0.6;
    }
    if (term.en !== undefined && normalizeTermToken(titleText).includes(normalizeTermToken(term.en))) {
      boost += 0.6;
    }
  }
  return Math.min(2, boost);
}

function queryPhrases(question: string): string[] {
  const phrases: string[] = [];
  const cjkRuns = question.match(/[\p{Script=Han}]{2,}/gu) ?? [];
  for (const run of cjkRuns) {
    phrases.push(run);
    if (run.length > 4) {
      for (let index = 0; index <= run.length - 4; index += 1) {
        phrases.push(run.slice(index, index + 4));
      }
    }
  }
  for (const phrase of extractEnglishPhrases(question)) {
    if (phrase.includes(' ')) {
      phrases.push(phrase);
    }
  }
  return unique(phrases.filter((phrase) => phrase.trim().length >= 2));
}

function isSubclassIntent(question: string): boolean {
  return /子职|子职业|subclass|subclasses/i.test(question);
}

function phraseBoost(chunk: DocChunk, question: string): number {
  const lowerPlain = normalizeTermToken(chunk.plainText);
  return queryPhrases(question).some((phrase) => lowerPlain.includes(normalizeTermToken(phrase))) ? 1 : 0;
}

function termExpansionBoost(candidate: CandidateScore): number {
  if (candidate.matchedExpandedTokens.length === 0) {
    return 0;
  }
  return Math.min(0.8, 0.2 + candidate.matchedExpandedTokens.length * 0.08);
}

function overlongChunkPenalty(index: DocIndex, chunk: DocChunk, question: string): number {
  let penalty = 0;
  const length = chunk.tokens.length;
  const threshold = Math.max(1, index.avgDocLength * 3);
  if (length > threshold) {
    penalty += Math.min(1.2, ((length - threshold) / threshold) * 0.4);
  }
  if (isSubclassIntent(question)) {
    if (chunk.headingLevel === 1 && !chunk.sectionTitle.includes(':')) {
      penalty += 3;
    } else if (chunk.headingLevel > 1 && chunk.docTitle.startsWith('Class -')) {
      penalty += 7;
    }
  }
  return penalty;
}

function stripChunkTokens(chunk: DocChunk): Omit<DocChunk, 'tokens'> {
  const { tokens: _tokens, ...withoutTokens } = chunk;
  return withoutTokens;
}

function makeSnippet(chunk: DocChunk, matchedTokens: string[], expansion: QueryExpansion): string {
  const text = chunk.plainText.replace(/\s+/g, ' ').trim();
  if (text.length <= 260) {
    return text;
  }
  const candidates = [
    ...queryPhrases(expansion.originalText),
    ...expansion.matchedTerms.flatMap((term) => [term.cn, term.en]).filter((term): term is string => term !== undefined),
    ...matchedTokens.filter((token) => !token.startsWith('term:')).sort((left, right) => right.length - left.length),
    ...matchedTokens.filter((token) => token.startsWith('term:')).map((token) => token.slice(5)),
  ];
  const lowerText = normalizeTermToken(text);
  let matchIndex = -1;
  for (const candidate of candidates) {
    const normalized = normalizeTermToken(candidate);
    if (normalized.length < 2) {
      continue;
    }
    matchIndex = lowerText.indexOf(normalized);
    if (matchIndex >= 0) {
      break;
    }
  }
  if (matchIndex < 0) {
    matchIndex = 0;
  }
  const start = Math.max(0, matchIndex - 90);
  const end = Math.min(text.length, matchIndex + 170);
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

function resultMatchedTerms(chunk: DocChunk, expansion: QueryExpansion): QueryExpansion['matchedTerms'] {
  const normalized = normalizeTermToken(`${chunk.docTitle} ${chunk.titlePath.join(' ')} ${chunk.plainText}`);
  return expansion.matchedTerms.filter((term) => {
    if (term.cn !== undefined && normalized.includes(normalizeTermToken(term.cn))) {
      return true;
    }
    if (term.en !== undefined && normalized.includes(normalizeTermToken(term.en))) {
      return true;
    }
    return false;
  });
}

export interface SearchDocsOptions extends RetrievalOptions {
  indexPath?: string;
  candidateK?: number;
}

export function searchDocs(question: string, options: SearchDocsOptions = {}): RetrievalResult[] {
  const index = loadDocIndex(options.indexPath ?? qaDefaults.indexPath);
  const expansion = expandQuery(question, options.dictionaryPath ?? qaDefaults.dictionaryPath);
  const queryTokens = buildWeightedQuery(expansion);
  const docFilters = options.docFilter?.map((filter) => filter.toLocaleLowerCase('en-US')).filter(Boolean) ?? [];

  const candidates: CandidateScore[] = [];
  for (const chunk of index.chunks) {
    if (docFilters.length > 0) {
      const haystack = `${chunk.docTitle} ${chunk.sourcePath}`.toLocaleLowerCase('en-US');
      if (!docFilters.some((filter) => haystack.includes(filter))) {
        continue;
      }
    }
    const scored = scoreBm25(index, chunk, queryTokens);
    if (scored.bm25Score > 0) {
      candidates.push(scored);
    }
  }

  const candidateK = options.candidateK ?? DEFAULT_CANDIDATE_K;
  const topCandidates = candidates.sort((left, right) => right.bm25Score - left.bm25Score).slice(0, candidateK);

  const reranked = topCandidates.map((candidate) => {
    const computedTitleBoost = titleBoost(candidate.chunk, expansion);
    const computedPhraseBoost = phraseBoost(candidate.chunk, question);
    const computedTermExpansionBoost = termExpansionBoost(candidate);
    const penalty = overlongChunkPenalty(index, candidate.chunk, question);
    const score = candidate.bm25Score + computedTitleBoost + computedPhraseBoost + computedTermExpansionBoost - penalty;
    return {
      chunk: stripChunkTokens(candidate.chunk),
      score,
      bm25Score: candidate.bm25Score,
      titleBoost: computedTitleBoost,
      phraseBoost: computedPhraseBoost,
      termExpansionBoost: computedTermExpansionBoost,
      matchedTokens: candidate.matchedTokens,
      matchedTerms: resultMatchedTerms(candidate.chunk, expansion),
      snippet: makeSnippet(candidate.chunk, candidate.matchedTokens, expansion),
    } satisfies RetrievalResult;
  });

  const topK = options.topK ?? DEFAULT_TOP_K;
  return reranked.sort((left, right) => right.score - left.score).slice(0, topK);
}

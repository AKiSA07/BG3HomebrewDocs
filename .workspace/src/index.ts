export { loadDictionary, buildDictionaryIndex, getDictionaryIndex, normalizeSearchText } from './search/dictionary.js';
export { searchTerms, lookupExact, findByType, getPreferredTranslation } from './search/query.js';
export { buildGlossaryForDoc, buildGlossaryForDocWithStats } from './glossary/build.js';
export { localizeLinks, loadLinkMap } from './links/localize.js';
export { buildDocIndex, buildAndWriteDocIndex, writeDocIndex } from './qa/indexer.js';
export { loadDocIndex, expandQuery, searchDocs } from './qa/retrieval.js';
export { buildRagPrompt } from './qa/prompt.js';
export type {
  MatchMode,
  SearchQuery,
  SearchResult,
  PreferredTranslationOptions,
  TermDictionary,
  TermEntry,
  TermSense,
  TranslationVariant,
  TermSource,
  TermSourceKind,
} from './types.js';
export type { DictionaryIndex } from './search/dictionary.js';
export type { LookupExactOptions } from './search/query.js';
export type { GlossaryEntry, GlossarySenseEntry, BuildGlossaryOptions, BuildGlossaryStats, BuildGlossaryResult } from './glossary/build.js';
export type { LinkMapData, LocalizeLinksOptions, LocalizeLinksResult } from './links/localize.js';
export type { DocIndex, DocChunk, QueryExpansion, RetrievalOptions, RetrievalResult, BuildIndexOptions, BuildIndexReport, AnswerResult, AskOptions, Citation, ModelTier } from './qa/types.js';

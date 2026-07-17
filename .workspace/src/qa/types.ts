export type ChunkKind = 'section' | 'table' | 'paragraph';
export type ModelTier = 'high' | 'mid' | 'low';

export interface DocChunk {
  chunkId: string;
  docId: string;
  docTitle: string;
  sourcePath: string;
  titlePath: string[];
  sectionTitle: string;
  headingLevel: number;
  startLine: number;
  endLine: number;
  chunkKind: ChunkKind;
  text: string;
  plainText: string;
  tokens: string[];
  tableHeader?: string;
  tableRowStart?: number;
  tableRowEnd?: number;
}

export interface DocIndex {
  schemaVersion: 1;
  generatedAt: string;
  sourceRoot: string;
  chunkCount: number;
  docCount: number;
  avgDocLength: number;
  bm25: {
    k1: number;
    b: number;
    docFreq: Record<string, number>;
  };
  chunks: DocChunk[];
  stats: {
    tableChunkCount: number;
    sectionChunkCount: number;
    paragraphChunkCount: number;
    perDoc: Array<{ docTitle: string; chunkCount: number }>;
  };
}

export interface QueryExpansion {
  originalText: string;
  originalTokens: string[];
  expandedTokens: string[];
  matchedTerms: Array<{
    input: string;
    en?: string;
    cn?: string;
    source: 'en-to-cn' | 'cn-to-en';
    weight: number;
  }>;
}

export interface RetrievalOptions {
  topK?: number;
  docFilter?: string[];
  dictionaryPath?: string;
}

export interface RetrievalResult {
  chunk: Omit<DocChunk, 'tokens'>;
  score: number;
  bm25Score: number;
  titleBoost: number;
  phraseBoost: number;
  termExpansionBoost: number;
  matchedTokens: string[];
  matchedTerms: QueryExpansion['matchedTerms'];
  snippet: string;
}

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  models: Record<ModelTier, string>;
  timeoutSeconds: number;
  maxRetries: number;
}

export interface AskOptions extends RetrievalOptions {
  modelTier?: ModelTier;
  noLlm?: boolean;
  json?: boolean;
  maxContextChars?: number;
}

export interface Citation {
  id: number;
  docTitle: string;
  titlePath: string[];
  sourcePath: string;
  startLine: number;
  endLine: number;
  chunkId: string;
}

export interface AnswerResult {
  question: string;
  answer: string;
  citations: Citation[];
  retrievalResults: RetrievalResult[];
  model?: string;
  usedLlm: boolean;
  truncated: boolean;
  error?: {
    type: 'api' | 'config' | 'retrieval' | 'unknown';
    message: string;
  };
}

export interface MarkdownHeading {
  level: number;
  title: string;
  line: number;
  titlePath: string[];
}

export interface MarkdownDocument {
  docId: string;
  docTitle: string;
  sourcePath: string;
  absolutePath: string;
  text: string;
  lines: string[];
  headings: MarkdownHeading[];
}

export interface BuildIndexOptions {
  docsRoot?: string;
  outPath?: string;
  dictionaryPath?: string;
}

export interface BuildIndexReport {
  docCount: number;
  chunkCount: number;
  tableChunkCount: number;
  sectionChunkCount: number;
  paragraphChunkCount: number;
  tokenTotal: number;
  sourceRoot: string;
  outPath: string;
  perDoc: Array<{ docTitle: string; chunkCount: number }>;
}

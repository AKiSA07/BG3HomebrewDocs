import fs from 'node:fs';
import path from 'node:path';
import { loadDictionary } from '../search/dictionary.js';
import { bm25Defaults, qaDefaults } from './config.js';
import { buildChunksForDocument } from './chunk.js';
import { readMarkdownDocuments } from './markdown.js';
import { buildTermTokenIndex, tokenizeText } from './tokenize.js';
import type { BuildIndexOptions, BuildIndexReport, DocChunk, DocIndex } from './types.js';

function computeDocFreq(chunks: DocChunk[]): Record<string, number> {
  const docFreq: Record<string, number> = {};
  for (const chunk of chunks) {
    const uniqueTokens = new Set(chunk.tokens);
    for (const token of uniqueTokens) {
      docFreq[token] = (docFreq[token] ?? 0) + 1;
    }
  }
  return Object.fromEntries(Object.entries(docFreq).sort(([left], [right]) => left.localeCompare(right)));
}

function statsForChunks(chunks: DocChunk[]): DocIndex['stats'] {
  const perDocMap = new Map<string, number>();
  let tableChunkCount = 0;
  let sectionChunkCount = 0;
  let paragraphChunkCount = 0;
  for (const chunk of chunks) {
    perDocMap.set(chunk.docTitle, (perDocMap.get(chunk.docTitle) ?? 0) + 1);
    if (chunk.chunkKind === 'table') {
      tableChunkCount += 1;
    } else if (chunk.chunkKind === 'section') {
      sectionChunkCount += 1;
    } else {
      paragraphChunkCount += 1;
    }
  }
  return {
    tableChunkCount,
    sectionChunkCount,
    paragraphChunkCount,
    perDoc: [...perDocMap.entries()]
      .map(([docTitle, chunkCount]) => ({ docTitle, chunkCount }))
      .sort((left, right) => left.docTitle.localeCompare(right.docTitle, 'en-US')),
  };
}

export function buildDocIndex(options: BuildIndexOptions = {}): { index: DocIndex; report: BuildIndexReport } {
  const docsRoot = path.resolve(options.docsRoot ?? qaDefaults.docsRoot);
  const outPath = path.resolve(options.outPath ?? qaDefaults.indexPath);
  const dictionaryPath = path.resolve(options.dictionaryPath ?? qaDefaults.dictionaryPath);
  const documents = readMarkdownDocuments(docsRoot);
  const dictionary = loadDictionary(dictionaryPath);
  const termIndex = buildTermTokenIndex(dictionary);
  const chunks = documents.flatMap((doc) => buildChunksForDocument(doc));

  for (const chunk of chunks) {
    chunk.tokens = tokenizeText(`${chunk.titlePath.join(' ')}\n${chunk.plainText}`, termIndex);
  }

  const tokenTotal = chunks.reduce((sum, chunk) => sum + chunk.tokens.length, 0);
  const stats = statsForChunks(chunks);
  const index: DocIndex = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    sourceRoot: path.relative(path.dirname(outPath), docsRoot).split(path.sep).join('/'),
    chunkCount: chunks.length,
    docCount: documents.length,
    avgDocLength: chunks.length === 0 ? 0 : tokenTotal / chunks.length,
    bm25: {
      k1: bm25Defaults.k1,
      b: bm25Defaults.b,
      docFreq: computeDocFreq(chunks),
    },
    chunks,
    stats,
  };
  const report: BuildIndexReport = {
    docCount: index.docCount,
    chunkCount: index.chunkCount,
    tableChunkCount: stats.tableChunkCount,
    sectionChunkCount: stats.sectionChunkCount,
    paragraphChunkCount: stats.paragraphChunkCount,
    tokenTotal,
    sourceRoot: index.sourceRoot,
    outPath,
    perDoc: stats.perDoc,
  };
  return { index, report };
}

export function writeDocIndex(index: DocIndex, outPath: string = qaDefaults.indexPath): void {
  const resolvedOutPath = path.resolve(outPath);
  fs.mkdirSync(path.dirname(resolvedOutPath), { recursive: true });
  fs.writeFileSync(resolvedOutPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
}

export function buildAndWriteDocIndex(options: BuildIndexOptions = {}): BuildIndexReport {
  const outPath = path.resolve(options.outPath ?? qaDefaults.indexPath);
  const { index, report } = buildDocIndex({ ...options, outPath });
  writeDocIndex(index, outPath);
  return report;
}

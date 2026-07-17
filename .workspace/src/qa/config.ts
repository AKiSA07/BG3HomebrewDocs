import path from 'node:path';
import { dataDir, projectRoot, termDictionaryPath } from '../config.js';

export const qaDefaults = {
  docsRoot: path.join(projectRoot, 'doc_zh'),
  indexPath: path.join(dataDir, 'doc-index.json'),
  dictionaryPath: termDictionaryPath,
};

export const bm25Defaults = {
  k1: 1.2,
  b: 0.75,
};

export const chunkingDefaults = {
  boundaryHeadingLevels: new Set([1, 2]),
  targetMinChars: 800,
  targetMaxChars: 1800,
  largeTableRowThreshold: 20,
  tableRowsPerChunk: 12,
};

export const tokenizationDefaults = {
  maxInjectedTermsPerChunk: 200,
  minCnTermLength: 2,
  minEnTermLength: 2,
  chineseStopChars: new Set(['的', '了', '和', '或', '在', '是', '有', '用', '与', '对', '等']),
};

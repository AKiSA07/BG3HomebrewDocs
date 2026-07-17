import fs from 'node:fs';
import path from 'node:path';
import { chineseSourceDir, englishSourceDir, zeroUid } from '../config.js';
import { parseXmlFile } from '../parse/xml.js';
import type { ContentPair, DuplicateUidWarning, FilePairingStats, ModuleFilePair, PairingStats, ParsedContent, ParsedXmlFile } from '../types.js';

function listXmlFiles(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith('.xml'))
    .sort((a, b) => a.localeCompare(b));
}

export function discoverModuleFilePairs(enDir = englishSourceDir, cnDir = chineseSourceDir): { pairs: ModuleFilePair[]; enFiles: string[]; cnFiles: string[]; missingChineseFiles: string[]; missingEnglishFiles: string[] } {
  const enFiles = listXmlFiles(enDir);
  const cnFiles = listXmlFiles(cnDir);
  const cnSet = new Set(cnFiles);
  const enSet = new Set(enFiles);

  const pairs = enFiles
    .filter((fileName) => cnSet.has(fileName))
    .map((fileName) => ({
      module: path.basename(fileName, path.extname(fileName)),
      enPath: path.join(enDir, fileName),
      cnPath: path.join(cnDir, fileName),
    }));

  return {
    pairs,
    enFiles,
    cnFiles,
    missingChineseFiles: enFiles.filter((fileName) => !cnSet.has(fileName)),
    missingEnglishFiles: cnFiles.filter((fileName) => !enSet.has(fileName)),
  };
}

function intersectionSize<T>(left: Map<string, T>, right: Map<string, T>): number {
  let count = 0;
  for (const key of left.keys()) {
    if (right.has(key)) {
      count += 1;
    }
  }
  return count;
}

function onlyCount<T>(left: Map<string, T>, right: Map<string, T>): number {
  let count = 0;
  for (const key of left.keys()) {
    if (!right.has(key)) {
      count += 1;
    }
  }
  return count;
}

function mergeGlobalUnique(target: Map<string, ParsedContent>, parsed: ParsedXmlFile, warningSink: DuplicateUidWarning[]): void {
  for (const [uid, content] of parsed.uniqueBeforeZeroFilter) {
    const existing = target.get(uid);
    if (existing === undefined) {
      target.set(uid, content);
      continue;
    }
    if (uid !== zeroUid && existing.decodedText !== content.decodedText) {
      warningSink.push({
        module: content.module,
        language: content.language,
        filePath: content.filePath,
        contentuid: uid,
        keptText: existing.decodedText,
        discardedText: content.decodedText,
      });
    }
  }
}

function withoutZero(map: Map<string, ParsedContent>): Map<string, ParsedContent> {
  const result = new Map(map);
  result.delete(zeroUid);
  return result;
}

function buildPairs(enMap: Map<string, ParsedContent>, cnMap: Map<string, ParsedContent>): ContentPair[] {
  const pairs: ContentPair[] = [];
  const sortedUids = [...enMap.keys()].filter((uid) => cnMap.has(uid)).sort((a, b) => a.localeCompare(b));
  for (const uid of sortedUids) {
    const en = enMap.get(uid);
    const cn = cnMap.get(uid);
    if (en !== undefined && cn !== undefined) {
      pairs.push({ module: en.module, contentuid: uid, en, cn });
    }
  }
  return pairs;
}

export interface PairExtractionResult {
  pairs: ContentPair[];
  stats: PairingStats;
  parsedFiles: ParsedXmlFile[];
  duplicateUidWarningSamples: DuplicateUidWarning[];
}

export function parseAndPairReferences(enDir = englishSourceDir, cnDir = chineseSourceDir): PairExtractionResult {
  const discovered = discoverModuleFilePairs(enDir, cnDir);
  const parsedFiles: ParsedXmlFile[] = [];
  const globalEnBeforeZero = new Map<string, ParsedContent>();
  const globalCnBeforeZero = new Map<string, ParsedContent>();
  const globalDuplicateWarnings: DuplicateUidWarning[] = [];
  const perModule: FilePairingStats[] = [];

  let enRawContentCount = 0;
  let cnRawContentCount = 0;
  let enZeroUidCount = 0;
  let cnZeroUidCount = 0;
  let enDuplicateUidWarnings = 0;
  let cnDuplicateUidWarnings = 0;

  for (const filePair of discovered.pairs) {
    const enParsed = parseXmlFile(filePair.enPath, 'en');
    const cnParsed = parseXmlFile(filePair.cnPath, 'cn');
    parsedFiles.push(enParsed, cnParsed);

    enRawContentCount += enParsed.stats.rawContentCount;
    cnRawContentCount += cnParsed.stats.rawContentCount;
    enZeroUidCount += enParsed.stats.zeroUidCount;
    cnZeroUidCount += cnParsed.stats.zeroUidCount;
    enDuplicateUidWarnings += enParsed.stats.duplicateUidWarnings.length;
    cnDuplicateUidWarnings += cnParsed.stats.duplicateUidWarnings.length;
    globalDuplicateWarnings.push(...enParsed.stats.duplicateUidWarnings, ...cnParsed.stats.duplicateUidWarnings);

    const moduleIntersectionBeforeZeroFilter = intersectionSize(enParsed.uniqueBeforeZeroFilter, cnParsed.uniqueBeforeZeroFilter);
    const moduleIntersectionAfterZeroFilter = intersectionSize(enParsed.uniqueAfterZeroFilter, cnParsed.uniqueAfterZeroFilter);
    perModule.push({
      module: filePair.module,
      enRawContentCount: enParsed.stats.rawContentCount,
      cnRawContentCount: cnParsed.stats.rawContentCount,
      enUniqueUidBeforeZeroFilter: enParsed.stats.uniqueUidBeforeZeroFilter,
      cnUniqueUidBeforeZeroFilter: cnParsed.stats.uniqueUidBeforeZeroFilter,
      enZeroUidCount: enParsed.stats.zeroUidCount,
      cnZeroUidCount: cnParsed.stats.zeroUidCount,
      enUniqueUidAfterZeroFilter: enParsed.stats.uniqueUidAfterZeroFilter,
      cnUniqueUidAfterZeroFilter: cnParsed.stats.uniqueUidAfterZeroFilter,
      intersectionBeforeZeroFilter: moduleIntersectionBeforeZeroFilter,
      intersectionAfterZeroFilter: moduleIntersectionAfterZeroFilter,
      enOnly: onlyCount(enParsed.uniqueAfterZeroFilter, cnParsed.uniqueAfterZeroFilter),
      cnOnly: onlyCount(cnParsed.uniqueAfterZeroFilter, enParsed.uniqueAfterZeroFilter),
      enDuplicateUidWarnings: enParsed.stats.duplicateUidWarnings.length,
      cnDuplicateUidWarnings: cnParsed.stats.duplicateUidWarnings.length,
    });

    mergeGlobalUnique(globalEnBeforeZero, enParsed, globalDuplicateWarnings);
    mergeGlobalUnique(globalCnBeforeZero, cnParsed, globalDuplicateWarnings);
  }

  const globalEnAfterZero = withoutZero(globalEnBeforeZero);
  const globalCnAfterZero = withoutZero(globalCnBeforeZero);
  const pairs = buildPairs(globalEnAfterZero, globalCnAfterZero);
  const globalEnCrossFileWarnings = Math.max(0, globalDuplicateWarnings.filter((warning) => warning.language === 'en').length - enDuplicateUidWarnings);
  const globalCnCrossFileWarnings = Math.max(0, globalDuplicateWarnings.filter((warning) => warning.language === 'cn').length - cnDuplicateUidWarnings);

  const stats: PairingStats = {
    enFilePairs: discovered.pairs.length,
    enFilesDiscovered: discovered.enFiles.length,
    cnFilesDiscovered: discovered.cnFiles.length,
    missingChineseFiles: discovered.missingChineseFiles,
    missingEnglishFiles: discovered.missingEnglishFiles,
    enRawContentCount,
    cnRawContentCount,
    enUniqueUidBeforeZeroFilter: globalEnBeforeZero.size,
    cnUniqueUidBeforeZeroFilter: globalCnBeforeZero.size,
    enZeroUidCount,
    cnZeroUidCount,
    enUniqueUidAfterZeroFilter: globalEnAfterZero.size,
    cnUniqueUidAfterZeroFilter: globalCnAfterZero.size,
    intersectionBeforeZeroFilter: intersectionSize(globalEnBeforeZero, globalCnBeforeZero),
    intersectionAfterZeroFilter: intersectionSize(globalEnAfterZero, globalCnAfterZero),
    enOnly: onlyCount(globalEnAfterZero, globalCnAfterZero),
    cnOnly: onlyCount(globalCnAfterZero, globalEnAfterZero),
    duplicateUidWarnings: globalDuplicateWarnings.length,
    enDuplicateUidWarnings: enDuplicateUidWarnings + globalEnCrossFileWarnings,
    cnDuplicateUidWarnings: cnDuplicateUidWarnings + globalCnCrossFileWarnings,
    perModule,
  };

  return { pairs, stats, parsedFiles, duplicateUidWarningSamples: globalDuplicateWarnings.slice(0, 20) };
}

import fs from 'node:fs';
import { allowlistedEnglishTerms, conflictsPath, dataDir, extractionReportPath, termDictionaryPath, translateReferenceRoot } from './config.js';
import { buildTermDictionary } from './extract/aggregate.js';
import { parseAndPairReferences } from './extract/pair.js';
import { extractRawTermCandidates } from './extract/terms.js';
import { verifyDecodeContentTextOnce } from './parse/xml.js';
import type { ExtractionReport, ExtractionStats } from './types.js';

function main(): void {
  const result = parseAndPairReferences();
  const termExtraction = extractRawTermCandidates(result.pairs);
  const decodeCheck = verifyDecodeContentTextOnce();
  if (!decodeCheck.assertionPassed) {
    throw new Error(`decodeContentTextOnce assertion failed: ${decodeCheck.sampleDecoded}`);
  }
  if (!decodeCheck.singleDecodeSafetyPassed) {
    throw new Error('decodeContentTextOnce single-decode entity safety assertion failed');
  }

  const generatedAt = new Date().toISOString();
  const parseDiagnostics = {
    rawContainsEscapedLstagCount: result.parsedFiles.reduce((sum, parsed) => sum + parsed.stats.rawContainsEscapedLstagCount, 0),
    decodedContainsLstagCount: result.parsedFiles.reduce((sum, parsed) => sum + parsed.stats.decodedContainsLstagCount, 0),
    bomStrippedFiles: result.parsedFiles.filter((parsed) => parsed.stats.bomStripped).length,
    duplicateUidWarningSamples: result.duplicateUidWarningSamples,
    decodeContentTextOnce: decodeCheck,
  };

  const { dictionary, conflicts } = buildTermDictionary({
    candidates: termExtraction.candidates,
    generatedAt,
    sourceRoot: translateReferenceRoot,
    stats: {
      files: result.stats,
      contents: {
        pairedContentCount: result.pairs.length,
        rawContainsEscapedLstagCount: parseDiagnostics.rawContainsEscapedLstagCount,
        decodedContainsLstagCount: parseDiagnostics.decodedContainsLstagCount,
        bomStrippedFiles: parseDiagnostics.bomStrippedFiles,
      },
      terms: termExtraction.stats,
    },
    allowlistedEnglishTerms,
  });

  const extractionStats: ExtractionStats = dictionary.stats;
  const report: ExtractionReport = {
    schemaVersion: 3,
    generatedAt,
    sourceRoot: translateReferenceRoot,
    stats: extractionStats,
    parseDiagnostics,
    warnings: {
      missingChineseFiles: result.stats.missingChineseFiles,
      missingEnglishFiles: result.stats.missingEnglishFiles,
      duplicateUidWarningSamples: result.duplicateUidWarningSamples,
      lstagPairWarnings: termExtraction.stats.lstag.pairWarnings,
      duplicateLstagKeyWarnings: termExtraction.stats.lstag.duplicateKeyWarnings,
    },
    termExtraction: termExtraction.stats,
  };

  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(termDictionaryPath, `${JSON.stringify(dictionary, null, 2)}\n`, 'utf8');
  fs.writeFileSync(extractionReportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(conflictsPath, `${JSON.stringify({ schemaVersion: 1, generatedAt, sourceRoot: translateReferenceRoot, conflictSenseCount: conflicts.length, conflicts }, null, 2)}\n`, 'utf8');

  console.log('T3 extraction completed');
  console.log(`Dictionary: ${termDictionaryPath}`);
  console.log(`Report: ${extractionReportPath}`);
  console.log(`Conflicts: ${conflictsPath}`);
  console.log(JSON.stringify({
    enFilePairs: report.stats.files.enFilePairs,
    enRawContentCount: report.stats.files.enRawContentCount,
    cnRawContentCount: report.stats.files.cnRawContentCount,
    enUniqueUidBeforeZeroFilter: report.stats.files.enUniqueUidBeforeZeroFilter,
    cnUniqueUidBeforeZeroFilter: report.stats.files.cnUniqueUidBeforeZeroFilter,
    intersectionBeforeZeroFilter: report.stats.files.intersectionBeforeZeroFilter,
    intersectionAfterZeroFilter: report.stats.files.intersectionAfterZeroFilter,
    contentPairs: result.pairs.length,
    rawTermCandidateCount: termExtraction.stats.rawCandidateCount,
    lstagCandidateCount: termExtraction.stats.lstag.candidateCount,
    titleCandidateCount: termExtraction.stats.title.candidateCount,
    entryCount: dictionary.stats.dictionary.entryCount,
    senseCount: dictionary.stats.dictionary.senseCount,
    translationVariantCount: dictionary.stats.dictionary.translationVariantCount,
    conflictSenseCount: dictionary.stats.dictionary.conflictSenseCount,
    untranslatedVariantCount: dictionary.stats.dictionary.untranslatedVariantCount,
    suspiciousVariantCount: dictionary.stats.dictionary.suspiciousVariantCount,
    requiredChecks: {
      flamebreak: termExtraction.stats.samples.requiredChecks.flamebreak?.cn,
      burning: termExtraction.stats.samples.requiredChecks.burning?.cn,
      shortRest: termExtraction.stats.samples.requiredChecks.shortRest?.cn,
      imageCandidates: termExtraction.stats.samples.requiredChecks.imageCandidates,
      actionRxesourceSuspiciousCount: termExtraction.stats.samples.requiredChecks.actionRxesourceSuspiciousCount,
    },
  }, null, 2));
}

main();

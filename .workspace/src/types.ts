export type Language = 'en' | 'cn';

export interface ParsedContent {
  module: string;
  language: Language;
  filePath: string;
  contentuid: string;
  version?: string;
  rawTextFromParser: string;
  decodedText: string;
}

export interface ContentPair {
  module: string;
  contentuid: string;
  en: ParsedContent;
  cn: ParsedContent;
}

export interface DuplicateUidWarning {
  module: string;
  language: Language;
  filePath: string;
  contentuid: string;
  keptText: string;
  discardedText: string;
}

export interface ParseStats {
  module: string;
  language: Language;
  filePath: string;
  rawContentCount: number;
  uniqueUidBeforeZeroFilter: number;
  zeroUidCount: number;
  uniqueUidAfterZeroFilter: number;
  duplicateUidCount: number;
  duplicateUidWarnings: DuplicateUidWarning[];
  rawContainsEscapedLstagCount: number;
  decodedContainsLstagCount: number;
  bomStripped: boolean;
}

export interface ParsedXmlFile {
  contents: ParsedContent[];
  uniqueBeforeZeroFilter: Map<string, ParsedContent>;
  uniqueAfterZeroFilter: Map<string, ParsedContent>;
  stats: ParseStats;
}

export interface ModuleFilePair {
  module: string;
  enPath: string;
  cnPath: string;
}

export interface FilePairingStats {
  module: string;
  enRawContentCount: number;
  cnRawContentCount: number;
  enUniqueUidBeforeZeroFilter: number;
  cnUniqueUidBeforeZeroFilter: number;
  enZeroUidCount: number;
  cnZeroUidCount: number;
  enUniqueUidAfterZeroFilter: number;
  cnUniqueUidAfterZeroFilter: number;
  intersectionBeforeZeroFilter: number;
  intersectionAfterZeroFilter: number;
  enOnly: number;
  cnOnly: number;
  enDuplicateUidWarnings: number;
  cnDuplicateUidWarnings: number;
}

export interface PairingStats {
  enFilePairs: number;
  enFilesDiscovered: number;
  cnFilesDiscovered: number;
  missingChineseFiles: string[];
  missingEnglishFiles: string[];
  enRawContentCount: number;
  cnRawContentCount: number;
  enUniqueUidBeforeZeroFilter: number;
  cnUniqueUidBeforeZeroFilter: number;
  enZeroUidCount: number;
  cnZeroUidCount: number;
  enUniqueUidAfterZeroFilter: number;
  cnUniqueUidAfterZeroFilter: number;
  intersectionBeforeZeroFilter: number;
  intersectionAfterZeroFilter: number;
  enOnly: number;
  cnOnly: number;
  duplicateUidWarnings: number;
  enDuplicateUidWarnings: number;
  cnDuplicateUidWarnings: number;
  perModule: FilePairingStats[];
}

export interface DecodeContentTextOnceDiagnostics {
  parserPreservesEntities: boolean;
  assertionPassed: boolean;
  singleDecodeSafetyPassed: boolean;
  sampleInput: string;
  rawTextFromParser: string;
  sampleDecoded: string;
  entitySafetySamples: {
    input: string;
    decodedOnce: string;
    expected: string;
    passed: boolean;
  }[];
}

export type LSTagKind = 'paired' | 'self-closing' | 'malformed-self-closing';
export type LSTagSkipReason = 'image' | 'empty-inner' | 'self-closing' | 'malformed' | 'unknown';
export type TermSourceKind = 'lstag' | 'title';
export type MatchMode = 'exact' | 'contains' | 'fuzzy';
export type LSTagMatchStrategy = 'unique-key' | 'duplicate-key-order' | 'unmatched' | 'skipped';
export type TitleFilterReason = 'hasBr' | 'hasPlaceholder' | 'hasLstag' | 'tooLong' | 'sentencePunctuation' | 'allCapsSectionHeader' | 'zeroUid';

export interface LSTagSpan {
  raw: string;
  kind: LSTagKind;
  innerText: string;
  attrs: Record<string, string>;
  type?: string;
  tooltip?: string;
  info?: string;
  key: string;
  start: number;
  end: number;
  skipped: boolean;
  skipReason?: LSTagSkipReason;
}

export interface PlaceholderCheck {
  en: string[];
  cn: string[];
  sameSequence: boolean;
}

export interface NormalizedTextPair {
  en: string;
  cn: string;
  normalizedEn: string;
  normalizedCn: string;
  placeholders: PlaceholderCheck;
  enBrCount: number;
  cnBrCount: number;
  enLstagCount: number;
  cnLstagCount: number;
  exactSameAsEn: boolean;
  asciiOnlyCn: boolean;
}

export interface TermSource {
  module: string;
  contentuid: string;
  sourceKind: TermSourceKind;
  type?: string;
  tooltip?: string;
  info?: string;
  matchStrategy?: LSTagMatchStrategy;
  enContext?: string;
  cnContext?: string;
  warnings: string[];
}

export interface RawTermCandidate {
  en: string;
  cn: string;
  normalizedEn: string;
  normalizedCn: string;
  sourceKind: TermSourceKind;
  source: TermSource;
  placeholders: PlaceholderCheck;
  flags: {
    exactSameAsEn: boolean;
    asciiOnlyCn: boolean;
    placeholderMismatch: boolean;
    lstagCountMismatch: boolean;
  };
}

export interface TranslationVariant {
  cn: string;
  normalizedCn: string;
  count: number;
  sources: TermSource[];
  flags: {
    untranslated: boolean;
    exactSameAsEn: boolean;
    asciiOnlyCn: boolean;
    allowlistedEnglish: boolean;
    placeholderMismatch: boolean;
    lstagCountMismatch: boolean;
  };
}

export interface TermSense {
  senseId: string;
  sourceKind: TermSourceKind;
  type?: string;
  tooltip?: string;
  info?: string;
  translations: TranslationVariant[];
  preferredCn?: string;
  sources: TermSource[];
  flags: {
    hasConflict: boolean;
    hasUntranslated: boolean;
    hasExactSameAsEn: boolean;
    hasAsciiOnlyCn: boolean;
    hasAllowlistedEnglish: boolean;
    hasSuspiciousData: boolean;
  };
}

export interface TermEntry {
  id: string;
  en: string;
  normalizedEn: string;
  senses: TermSense[];
  flags: {
    hasMultipleSenses: boolean;
    hasConflict: boolean;
    hasUntranslated: boolean;
    hasExactSameAsEn: boolean;
    hasAsciiOnlyCn: boolean;
    hasSuspiciousData: boolean;
  };
}

export interface DictionaryStats {
  candidateCount: number;
  entryCount: number;
  senseCount: number;
  translationVariantCount: number;
  conflictSenseCount: number;
  untranslatedVariantCount: number;
  suspiciousVariantCount: number;
  multipleSenseEntryCount: number;
}

export interface ExtractionStats {
  files: PairingStats;
  contents: {
    pairedContentCount: number;
    rawContainsEscapedLstagCount: number;
    decodedContainsLstagCount: number;
    bomStrippedFiles: number;
  };
  terms: TermExtractionStats;
  dictionary: DictionaryStats;
}

export interface TermDictionary {
  schemaVersion: 1;
  generatedAt: string;
  sourceRoot: string;
  stats: ExtractionStats;
  entries: TermEntry[];
}

export interface SearchQuery {
  text: string;
  mode?: MatchMode;
  type?: string;
  tooltip?: string;
  sourceKind?: TermSourceKind;
  includeUntranslated?: boolean;
  includeSuspicious?: boolean;
  includeConflicts?: boolean;
  limit?: number;
}

export interface SearchResult {
  entry: TermEntry;
  matchedSenses: TermSense[];
  score: number;
  matchedBy: 'exact' | 'case-insensitive' | 'contains' | 'normalized';
}

export interface PreferredTranslationOptions {
  type?: string;
  tooltip?: string;
  sourceKind?: TermSourceKind;
  includeUntranslated?: boolean;
  includeSuspicious?: boolean;
}

export interface LSTagPairWarning {
  module: string;
  contentuid: string;
  key: string;
  type?: string;
  tooltip?: string;
  info?: string;
  enCount: number;
  cnCount: number;
  reason: 'duplicate-key-count-mismatch' | 'unmatched-key';
}

export interface DuplicateLSTagKeyWarning {
  module: string;
  contentuid: string;
  key: string;
  type?: string;
  tooltip?: string;
  info?: string;
  enCount: number;
  cnCount: number;
  strategy: 'duplicate-key-order' | 'unmatched';
}

export interface LSTagExtractionStats {
  enSpanCount: number;
  cnSpanCount: number;
  enTranslatableCount: number;
  cnTranslatableCount: number;
  candidateCount: number;
  matchStrategies: Record<LSTagMatchStrategy, number>;
  enKindDistribution: Record<string, number>;
  cnKindDistribution: Record<string, number>;
  enTypeDistribution: Record<string, number>;
  cnTypeDistribution: Record<string, number>;
  skipReasons: Record<string, number>;
  suspiciousTypes: Record<string, number>;
  pairWarnings: LSTagPairWarning[];
  duplicateKeyWarnings: DuplicateLSTagKeyWarning[];
}

export interface TitleExtractionStats {
  candidateCount: number;
  filterReasons: Record<TitleFilterReason, number>;
  tooLongSamples: Array<{ module: string; contentuid: string; en: string; cn: string; length: number }>;
  acceptedSamples: Array<{ module: string; contentuid: string; en: string; cn: string }>;
}

export interface TermExtractionStats {
  rawCandidateCount: number;
  lstag: LSTagExtractionStats;
  title: TitleExtractionStats;
  samples: {
    lstag: RawTermCandidate[];
    title: RawTermCandidate[];
    requiredChecks: {
      flamebreak?: RawTermCandidate;
      burning?: RawTermCandidate;
      shortRest?: RawTermCandidate;
      imageCandidates: number;
      actionRxesourceSuspiciousCount: number;
    };
  };
}

export interface ExtractionReport {
  schemaVersion: number;
  generatedAt: string;
  sourceRoot: string;
  stats: ExtractionStats;
  parseDiagnostics: {
    rawContainsEscapedLstagCount: number;
    decodedContainsLstagCount: number;
    bomStrippedFiles: number;
    duplicateUidWarningSamples: DuplicateUidWarning[];
    decodeContentTextOnce: DecodeContentTextOnceDiagnostics;
  };
  warnings: {
    missingChineseFiles: string[];
    missingEnglishFiles: string[];
    duplicateUidWarningSamples: DuplicateUidWarning[];
    lstagPairWarnings: LSTagPairWarning[];
    duplicateLstagKeyWarnings: DuplicateLSTagKeyWarning[];
  };
  termExtraction: TermExtractionStats;
}

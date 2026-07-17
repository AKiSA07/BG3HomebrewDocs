import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const srcDir = path.dirname(currentFile);
export const workspaceRoot = path.resolve(srcDir, '..');
export const projectRoot = path.resolve(workspaceRoot, '..');

export const translateReferenceRoot = path.resolve(projectRoot, 'translate-reference');
export const englishSourceDir = path.join(translateReferenceRoot, 'English');
export const chineseSourceDir = path.join(translateReferenceRoot, 'Chinese');
export const dataDir = path.resolve(workspaceRoot, 'data');
export const extractionReportPath = path.join(dataDir, 'extraction-report.json');
export const termDictionaryPath = path.join(dataDir, 'term-dictionary.json');
export const conflictsPath = path.join(dataDir, 'conflicts.json');
export const linkMapPath = path.join(dataDir, 'link-map.json');

export const zeroUid = '0000000000000000000000000000000000000';

export const thresholds = {
  titleMaxLength: 40,
};

export const allowlistedEnglishTerms = new Set<string>();

export function resolveFromProjectRoot(...segments: string[]): string {
  return path.resolve(projectRoot, ...segments);
}

export function moduleNameFromXmlPath(filePath: string): string {
  return path.basename(filePath, path.extname(filePath));
}

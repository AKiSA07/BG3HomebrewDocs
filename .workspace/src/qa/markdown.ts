import fs from 'node:fs';
import path from 'node:path';
import { projectRoot } from '../config.js';
import type { MarkdownDocument, MarkdownHeading } from './types.js';

const atxHeadingPattern = /^(#{1,6})\s+(.+?)\s*#*\s*$/;

export function slugifyDocId(title: string): string {
  return title
    .trim()
    .toLocaleLowerCase('en-US')
    .replace(/\.zh$/i, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'doc';
}

export function cleanHeadingTitle(raw: string): string {
  return raw
    .replace(/\*\*/g, '')
    .replace(/\\([\[\]_*`])/g, '$1')
    .trim();
}

export function parseMarkdownDocument(filePath: string, docsRoot: string): MarkdownDocument {
  const absolutePath = path.resolve(filePath);
  const text = fs.readFileSync(absolutePath, 'utf8');
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const fileName = path.basename(absolutePath);
  const docTitle = fileName.replace(/\.zh\.md$/i, '');
  const docId = slugifyDocId(docTitle);
  const sourcePath = path.relative(projectRoot, absolutePath).split(path.sep).join('/');
  const headings: MarkdownHeading[] = [];
  const stack: Array<{ level: number; title: string }> = [];

  lines.forEach((line, index) => {
    const match = line.match(atxHeadingPattern);
    if (match === null) {
      return;
    }
    const level = match[1].length;
    const title = cleanHeadingTitle(match[2]);
    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }
    stack.push({ level, title });
    headings.push({
      level,
      title,
      line: index + 1,
      titlePath: stack.map((item) => item.title).filter((item) => item.length > 0),
    });
  });

  return {
    docId,
    docTitle,
    sourcePath,
    absolutePath,
    text,
    lines,
    headings,
  };
}

export function readMarkdownDocuments(docsRoot: string): MarkdownDocument[] {
  const resolvedRoot = path.resolve(docsRoot);
  const entries = fs.readdirSync(resolvedRoot, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.zh.md'))
    .map((entry) => path.join(resolvedRoot, entry.name))
    .sort((left, right) => path.basename(left).localeCompare(path.basename(right), 'en-US'))
    .map((filePath) => parseMarkdownDocument(filePath, resolvedRoot));
}

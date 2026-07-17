import crypto from 'node:crypto';
import { chunkingDefaults } from './config.js';
import { cleanHeadingTitle } from './markdown.js';
import type { ChunkKind, DocChunk, MarkdownDocument, MarkdownHeading } from './types.js';

interface ChunkDraft {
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
  tableHeader?: string;
  tableRowStart?: number;
  tableRowEnd?: number;
}

interface TableBlock {
  startIndex: number;
  endIndex: number;
  header: string;
  bodyStartIndex: number;
  bodyEndIndex: number;
  rowCount: number;
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) {
    return false;
  }
  const cells = trimmed.split('|').map((cell) => cell.trim()).filter((cell) => cell.length > 0);
  return cells.length > 0 && cells.every((cell) => /^:?-+:?$/.test(cell));
}

function isTableRow(line: string): boolean {
  return line.includes('|') && line.trim().length > 0;
}

function detectTables(lines: string[], offset: number): TableBlock[] {
  const tables: TableBlock[] = [];
  let index = 0;
  while (index < lines.length - 1) {
    if (!isTableRow(lines[index]) || !isTableSeparator(lines[index + 1])) {
      index += 1;
      continue;
    }
    let endIndex = index + 1;
    while (endIndex + 1 < lines.length && isTableRow(lines[endIndex + 1])) {
      endIndex += 1;
    }
    tables.push({
      startIndex: index + offset,
      endIndex: endIndex + offset,
      header: `${lines[index]}\n${lines[index + 1]}`,
      bodyStartIndex: index + 2 + offset,
      bodyEndIndex: endIndex + offset,
      rowCount: Math.max(0, endIndex - index - 1),
    });
    index = endIndex + 1;
  }
  return tables;
}

function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_~>#|:]/g, ' ')
    .replace(/\\([\\`*{}\[\]()#+\-.!_>])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugPart(value: string): string {
  return value
    .toLocaleLowerCase('en-US')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function stableChunkId(draft: ChunkDraft): string {
  const hash = crypto
    .createHash('sha1')
    .update(`${draft.docId}\n${draft.titlePath.join('>')}\n${draft.startLine}\n${draft.endLine}\n${draft.chunkKind}\n${draft.tableRowStart ?? ''}\n${draft.tableRowEnd ?? ''}`)
    .digest('hex')
    .slice(0, 10);
  const section = slugPart(draft.sectionTitle) || 'section';
  return `${draft.docId}__${section}__${draft.startLine}_${draft.endLine}__${hash}`;
}

function makeChunk(draft: ChunkDraft): DocChunk {
  return {
    chunkId: stableChunkId(draft),
    docId: draft.docId,
    docTitle: draft.docTitle,
    sourcePath: draft.sourcePath,
    titlePath: draft.titlePath,
    sectionTitle: draft.sectionTitle,
    headingLevel: draft.headingLevel,
    startLine: draft.startLine,
    endLine: draft.endLine,
    chunkKind: draft.chunkKind,
    text: draft.text,
    plainText: stripMarkdown(draft.text),
    tokens: [],
    tableHeader: draft.tableHeader,
    tableRowStart: draft.tableRowStart,
    tableRowEnd: draft.tableRowEnd,
  };
}

function titlePathAtLine(doc: MarkdownDocument, line: number): { titlePath: string[]; sectionTitle: string; headingLevel: number } {
  let current: MarkdownHeading | undefined;
  for (const heading of doc.headings) {
    if (heading.line <= line) {
      current = heading;
    } else {
      break;
    }
  }
  if (current === undefined) {
    return { titlePath: [doc.docTitle], sectionTitle: doc.docTitle, headingLevel: 1 };
  }
  return {
    titlePath: current.titlePath.length > 0 ? current.titlePath : [doc.docTitle],
    sectionTitle: current.title || doc.docTitle,
    headingLevel: current.level,
  };
}

function sectionBoundaries(doc: MarkdownDocument): Array<{ startLine: number; endLine: number; heading?: MarkdownHeading }> {
  const boundaries = doc.headings.filter((heading) => chunkingDefaults.boundaryHeadingLevels.has(heading.level));
  if (boundaries.length === 0) {
    return [{ startLine: 1, endLine: doc.lines.length }];
  }
  const sections: Array<{ startLine: number; endLine: number; heading?: MarkdownHeading }> = [];
  if (boundaries[0].line > 1) {
    sections.push({ startLine: 1, endLine: boundaries[0].line - 1 });
  }
  boundaries.forEach((heading, index) => {
    const next = boundaries[index + 1];
    sections.push({
      startLine: heading.line,
      endLine: next === undefined ? doc.lines.length : next.line - 1,
      heading,
    });
  });
  return sections.filter((section) => section.endLine >= section.startLine);
}

function emitTextChunk(doc: MarkdownDocument, chunks: DocChunk[], startLine: number, endLine: number, kind: ChunkKind): void {
  const text = doc.lines.slice(startLine - 1, endLine).join('\n').trim();
  if (text.length === 0) {
    return;
  }
  const metadata = titlePathAtLine(doc, startLine);
  chunks.push(makeChunk({
    docId: doc.docId,
    docTitle: doc.docTitle,
    sourcePath: doc.sourcePath,
    titlePath: metadata.titlePath,
    sectionTitle: metadata.sectionTitle,
    headingLevel: metadata.headingLevel,
    startLine,
    endLine,
    chunkKind: kind,
    text,
  }));
}

function emitLargeTableChunks(doc: MarkdownDocument, chunks: DocChunk[], table: TableBlock): void {
  const metadata = titlePathAtLine(doc, table.startIndex + 1);
  for (let rowStartIndex = table.bodyStartIndex; rowStartIndex <= table.bodyEndIndex; rowStartIndex += chunkingDefaults.tableRowsPerChunk) {
    const rowEndIndex = Math.min(table.bodyEndIndex, rowStartIndex + chunkingDefaults.tableRowsPerChunk - 1);
    const rowStartLine = rowStartIndex + 1;
    const rowEndLine = rowEndIndex + 1;
    const text = `${table.header}\n${doc.lines.slice(rowStartIndex, rowEndIndex + 1).join('\n')}`;
    const sectionTitle = `${metadata.sectionTitle}（表格行 ${rowStartLine}-${rowEndLine}）`;
    chunks.push(makeChunk({
      docId: doc.docId,
      docTitle: doc.docTitle,
      sourcePath: doc.sourcePath,
      titlePath: [...metadata.titlePath, `表格行 ${rowStartLine}-${rowEndLine}`],
      sectionTitle,
      headingLevel: metadata.headingLevel,
      startLine: table.startIndex + 1,
      endLine: rowEndLine,
      chunkKind: 'table',
      text,
      tableHeader: table.header,
      tableRowStart: rowStartLine,
      tableRowEnd: rowEndLine,
    }));
  }
}

export function buildChunksForDocument(doc: MarkdownDocument): DocChunk[] {
  const chunks: DocChunk[] = [];
  for (const section of sectionBoundaries(doc)) {
    const sectionLines = doc.lines.slice(section.startLine - 1, section.endLine);
    const tables = detectTables(sectionLines, section.startLine - 1).filter((table) => table.rowCount > chunkingDefaults.largeTableRowThreshold);
    if (tables.length === 0) {
      emitTextChunk(doc, chunks, section.startLine, section.endLine, 'section');
      continue;
    }
    let nextTextStart = section.startLine;
    for (const table of tables) {
      const tableStartLine = table.startIndex + 1;
      if (tableStartLine > nextTextStart) {
        emitTextChunk(doc, chunks, nextTextStart, tableStartLine - 1, 'section');
      }
      emitLargeTableChunks(doc, chunks, table);
      nextTextStart = table.endIndex + 2;
    }
    if (nextTextStart <= section.endLine) {
      emitTextChunk(doc, chunks, nextTextStart, section.endLine, 'section');
    }
  }
  return chunks.filter((chunk) => chunk.plainText.length > 0 || cleanHeadingTitle(chunk.text).length > 0);
}

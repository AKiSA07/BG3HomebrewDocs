import fs from 'node:fs';
import { XMLParser } from 'fast-xml-parser';
import he from 'he';
import { moduleNameFromXmlPath, zeroUid } from '../config.js';
import type { DecodeContentTextOnceDiagnostics, DuplicateUidWarning, Language, ParsedContent, ParsedXmlFile, ParseStats } from '../types.js';

interface XmlContentNode {
  contentuid?: string;
  version?: string | number;
  '#text'?: unknown;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  textNodeName: '#text',
  parseAttributeValue: false,
  parseTagValue: false,
  trimValues: false,
  processEntities: false,
  htmlEntities: false,
  preserveOrder: false,
  isArray: (name) => name === 'content',
});

export function stripUtf8Bom(input: string): { text: string; stripped: boolean } {
  if (input.charCodeAt(0) === 0xfeff) {
    return { text: input.slice(1), stripped: true };
  }
  return { text: input, stripped: false };
}

export function decodeContentTextOnce(input: string): string {
  return he.decode(input, { isAttributeValue: false });
}

export function verifyDecodeContentTextOnce(): DecodeContentTextOnceDiagnostics {
  const sampleInput = '&lt;LSTag Tooltip=&quot;ShortRest&quot;&gt;Short Rest&lt;/LSTag&gt;';
  const sampleXml = `<contentList><content contentuid="sample" version="1">${sampleInput}</content></contentList>`;
  const parsed = parser.parse(sampleXml) as unknown;
  const rawTextFromParser = contentTextFromNode(normalizeContentNodes(parsed)[0] ?? {});
  const sampleDecoded = decodeContentTextOnce(rawTextFromParser);
  const entitySafetySamples = [
    {
      input: '&amp;lt;LSTag&amp;gt;',
      decodedOnce: decodeContentTextOnce('&amp;lt;LSTag&amp;gt;'),
      expected: '&lt;LSTag&gt;',
      passed: decodeContentTextOnce('&amp;lt;LSTag&amp;gt;') === '&lt;LSTag&gt;',
    },
    {
      input: '&amp;quot;',
      decodedOnce: decodeContentTextOnce('&amp;quot;'),
      expected: '&quot;',
      passed: decodeContentTextOnce('&amp;quot;') === '&quot;',
    },
  ];
  return {
    parserPreservesEntities: rawTextFromParser === sampleInput,
    assertionPassed: sampleDecoded === '<LSTag Tooltip="ShortRest">Short Rest</LSTag>',
    singleDecodeSafetyPassed: entitySafetySamples.every((sample) => sample.passed),
    sampleInput,
    rawTextFromParser,
    sampleDecoded,
    entitySafetySamples,
  };
}

function contentTextFromNode(node: XmlContentNode): string {
  const text = node['#text'];
  if (text === undefined || text === null) {
    return '';
  }
  return String(text);
}

function normalizeContentNodes(parsed: unknown): XmlContentNode[] {
  if (typeof parsed !== 'object' || parsed === null || !('contentList' in parsed)) {
    return [];
  }
  const contentList = (parsed as { contentList?: { content?: unknown } }).contentList;
  const content = contentList?.content;
  if (content === undefined) {
    return [];
  }
  return Array.isArray(content) ? (content as XmlContentNode[]) : [content as XmlContentNode];
}

function createParsedContent(node: XmlContentNode, module: string, language: Language, filePath: string): ParsedContent {
  const rawTextFromParser = contentTextFromNode(node);
  return {
    module,
    language,
    filePath,
    contentuid: String(node.contentuid ?? ''),
    version: node.version === undefined ? undefined : String(node.version),
    rawTextFromParser,
    decodedText: decodeContentTextOnce(rawTextFromParser),
  };
}

function dedupeByUid(contents: ParsedContent[], statsBase: Omit<ParseStats, 'uniqueUidBeforeZeroFilter' | 'zeroUidCount' | 'uniqueUidAfterZeroFilter' | 'duplicateUidCount' | 'duplicateUidWarnings'>): ParsedXmlFile {
  const uniqueBeforeZeroFilter = new Map<string, ParsedContent>();
  const duplicateUidWarnings: DuplicateUidWarning[] = [];
  let duplicateUidCount = 0;
  let zeroUidCount = 0;

  for (const content of contents) {
    const isZeroUid = content.contentuid === zeroUid;
    if (isZeroUid) {
      zeroUidCount += 1;
    }

    const existing = uniqueBeforeZeroFilter.get(content.contentuid);
    if (existing === undefined) {
      uniqueBeforeZeroFilter.set(content.contentuid, content);
      continue;
    }

    duplicateUidCount += 1;
    if (!isZeroUid && existing.decodedText !== content.decodedText) {
      duplicateUidWarnings.push({
        module: content.module,
        language: content.language,
        filePath: content.filePath,
        contentuid: content.contentuid,
        keptText: existing.decodedText,
        discardedText: content.decodedText,
      });
    }
  }

  const uniqueAfterZeroFilter = new Map(uniqueBeforeZeroFilter);
  uniqueAfterZeroFilter.delete(zeroUid);

  const stats: ParseStats = {
    ...statsBase,
    uniqueUidBeforeZeroFilter: uniqueBeforeZeroFilter.size,
    zeroUidCount,
    uniqueUidAfterZeroFilter: uniqueAfterZeroFilter.size,
    duplicateUidCount,
    duplicateUidWarnings,
  };

  return { contents, uniqueBeforeZeroFilter, uniqueAfterZeroFilter, stats };
}

export function parseXmlFile(filePath: string, language: Language): ParsedXmlFile {
  const fileText = fs.readFileSync(filePath, 'utf8');
  const { text, stripped } = stripUtf8Bom(fileText);
  const parsed = parser.parse(text) as unknown;
  const module = moduleNameFromXmlPath(filePath);
  const nodes = normalizeContentNodes(parsed);
  const contents = nodes.map((node) => createParsedContent(node, module, language, filePath));

  const statsBase = {
    module,
    language,
    filePath,
    rawContentCount: contents.length,
    rawContainsEscapedLstagCount: contents.filter((content) => content.rawTextFromParser.includes('&lt;LSTag')).length,
    decodedContainsLstagCount: contents.filter((content) => content.decodedText.includes('<LSTag')).length,
    bomStripped: stripped,
  };

  return dedupeByUid(contents, statsBase);
}

import fs from 'node:fs';
import path from 'node:path';
import { linkMapPath } from '../config.js';

export interface LinkMapData {
  targetSuffix: string;
  map: Record<string, string>;
}

export interface LocalizeLinksOptions {
  targetSuffix?: string;
}

export interface LocalizeLinksResult {
  text: string;
  rewritten: number;
  kept: number;
}

const markdownLinkPattern = /(\[(?:\\.|[^\]\\\r\n])*\]\()([^)]*)(\))/g;
const googleDocIdPattern = /^https:\/\/docs\.google\.com\/(?:document|spreadsheets)\/d\/([A-Za-z0-9_-]+)/;

export function loadLinkMap(filePath = linkMapPath): LinkMapData {
  const resolvedPath = path.resolve(filePath);
  const raw = fs.readFileSync(resolvedPath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<LinkMapData>;

  if (typeof parsed.targetSuffix !== 'string' || parsed.targetSuffix.length === 0) {
    throw new Error(`Invalid link map: missing targetSuffix in ${resolvedPath}`);
  }
  if (parsed.map === undefined || typeof parsed.map !== 'object' || Array.isArray(parsed.map)) {
    throw new Error(`Invalid link map: missing map object in ${resolvedPath}`);
  }

  for (const [id, target] of Object.entries(parsed.map)) {
    if (!/^[A-Za-z0-9_-]+$/.test(id)) {
      throw new Error(`Invalid link map id: ${id}`);
    }
    if (typeof target !== 'string' || target.length === 0) {
      throw new Error(`Invalid link map target for id ${id}`);
    }
  }

  return { targetSuffix: parsed.targetSuffix, map: parsed.map as Record<string, string> };
}

export function localizeLinks(markdown: string, linkMap: LinkMapData, opts: LocalizeLinksOptions = {}): LocalizeLinksResult {
  const targetSuffix = opts.targetSuffix ?? linkMap.targetSuffix;
  let rewritten = 0;
  let kept = 0;

  const text = markdown.replace(markdownLinkPattern, (fullMatch: string, beforeUrl: string, url: string, afterUrl: string) => {
    const idMatch = googleDocIdPattern.exec(url);
    if (idMatch === null) {
      kept += 1;
      return fullMatch;
    }

    const targetBaseName = linkMap.map[idMatch[1]];
    if (targetBaseName === undefined) {
      kept += 1;
      return fullMatch;
    }

    rewritten += 1;
    return `${beforeUrl}${targetBaseName}${targetSuffix}${afterUrl}`;
  });

  return { text, rewritten, kept };
}

import type { Citation, RetrievalResult } from './types.js';

export const SYSTEM_PROMPT = `你是一个基于本地 BG3 homebrew 中文文档的玩法与 build 建议助手。
必须遵守:
1. 始终用简体中文回答,可以保留必要英文术语并给出中文译名。
2. 只能依据“检索到的文档片段”回答;如果片段中没有足够依据,明确说资料不足,不要臆造。
3. 回答玩法/build 建议时,先说明相关机制依据,再给建议、取舍和注意事项。
4. 每个关键结论后用引用标注来源,格式如 [来源: 文档名 > 小节]。
5. 如果多个文档片段冲突,指出冲突并分别引用。
6. 不要编造不存在的职业、子职、法术、数值或等级。
7. 用户问题若含英文术语,优先使用文档和术语字典中的既有中文译名。`;

const DEFAULT_MAX_CONTEXT_CHARS = 18_000;
const SECTION_CHUNK_MAX_CHARS = 2_500;
const TABLE_CHUNK_MAX_CHARS = 3_500;
const MIN_TRUNCATED_TEXT_CHARS = 200;

export interface PromptBuildOptions {
  maxContextChars?: number;
}

export interface ContextBlock {
  id: number;
  citation: Citation;
  text: string;
  score: number;
}

export interface PromptBuildResult {
  systemPrompt: string;
  userPrompt: string;
  contextBlocks: ContextBlock[];
  citations: Citation[];
  truncated: boolean;
}

function sourceLabel(result: RetrievalResult): string {
  const path = result.chunk.titlePath.length > 0 ? result.chunk.titlePath.join(' > ') : result.chunk.sectionTitle;
  return `${result.chunk.docTitle}${path.length > 0 ? ` > ${path}` : ''}`;
}

function makeCitation(id: number, result: RetrievalResult): Citation {
  return {
    id,
    docTitle: result.chunk.docTitle,
    titlePath: result.chunk.titlePath,
    sourcePath: result.chunk.sourcePath,
    startLine: result.chunk.startLine,
    endLine: result.chunk.endLine,
    chunkId: result.chunk.chunkId,
  };
}

function chunkTextLimit(result: RetrievalResult): number {
  return result.chunk.chunkKind === 'table' ? TABLE_CHUNK_MAX_CHARS : SECTION_CHUNK_MAX_CHARS;
}

function truncateText(text: string, maxChars: number): { text: string; truncated: boolean } {
  if (text.length <= maxChars) {
    return { text, truncated: false };
  }
  const suffix = '\n……（片段因上下文预算被截断）';
  const keepChars = Math.max(0, maxChars - suffix.length);
  return { text: `${text.slice(0, keepChars)}${suffix}`, truncated: true };
}

function formatBlock(id: number, result: RetrievalResult, text: string): string {
  return `[片段 ${id}]
来源: ${sourceLabel(result)}
行号: ${result.chunk.startLine}-${result.chunk.endLine}
相关度: ${result.score.toFixed(3)}
正文:
${text}`;
}

function buildUserPrompt(question: string, blocksText: string): string {
  const contextText = blocksText.length > 0 ? blocksText : '（没有检索到可用文档片段）';
  return `用户问题:
${question}

检索到的文档片段如下。每个片段都有编号、来源和正文。请仅基于这些片段回答。

${contextText}

请输出:
- 直接回答
- 依据与来源
- 如果是 build/策略问题,给出推荐搭配、适用场景、限制/风险
- 如果资料不足,说明还需要哪些信息`;
}

export function buildRagPrompt(question: string, retrievalResults: RetrievalResult[], options: PromptBuildOptions = {}): PromptBuildResult {
  const maxContextChars = options.maxContextChars ?? DEFAULT_MAX_CONTEXT_CHARS;
  const sorted = [...retrievalResults].sort((left, right) => right.score - left.score);
  const contextBlocks: ContextBlock[] = [];
  const renderedBlocks: string[] = [];
  let usedChars = 0;
  let truncated = false;

  for (const result of sorted) {
    const id = contextBlocks.length + 1;
    const perChunkLimit = chunkTextLimit(result);
    const chunkLimitResult = truncateText(result.chunk.text.trim(), perChunkLimit);
    let candidateText = chunkLimitResult.text;
    if (chunkLimitResult.truncated) {
      truncated = true;
    }

    const metadataOverhead = formatBlock(id, result, '').length;
    const remaining = maxContextChars - usedChars - metadataOverhead;
    if (remaining <= 0) {
      if (contextBlocks.length === 0) {
        const forced = truncateText(candidateText, Math.max(0, maxContextChars - metadataOverhead));
        candidateText = forced.text;
        truncated = true;
      } else {
        truncated = true;
        continue;
      }
    } else if (candidateText.length > remaining) {
      if (contextBlocks.length === 0 || remaining >= MIN_TRUNCATED_TEXT_CHARS) {
        const budgetResult = truncateText(candidateText, remaining);
        candidateText = budgetResult.text;
        truncated = true;
      } else {
        truncated = true;
        continue;
      }
    }

    const blockText = formatBlock(id, result, candidateText);
    renderedBlocks.push(blockText);
    const citation = makeCitation(id, result);
    contextBlocks.push({ id, citation, text: candidateText, score: result.score });
    usedChars += blockText.length + 2;
  }

  const citations = contextBlocks.map((block) => block.citation);
  return {
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: buildUserPrompt(question, renderedBlocks.join('\n\n')),
    contextBlocks,
    citations,
    truncated,
  };
}

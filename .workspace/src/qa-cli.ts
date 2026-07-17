import path from 'node:path';
import { qaDefaults } from './qa/config.js';
import { buildAndWriteDocIndex } from './qa/indexer.js';
import { assertModelTier, callChatCompletion, defaultLlmConfigPath } from './qa/llm-client.js';
import { buildRagPrompt } from './qa/prompt.js';
import { searchDocs } from './qa/retrieval.js';
import type { AnswerResult, BuildIndexOptions, BuildIndexReport, ModelTier, RetrievalResult } from './qa/types.js';

interface BuildCliOptions extends BuildIndexOptions {
  json: boolean;
  help: boolean;
}

interface AskCliOptions {
  question: string;
  topK?: number;
  docFilter: string[];
  indexPath?: string;
  dictionaryPath?: string;
  configPath?: string;
  noLlm: boolean;
  json: boolean;
  help: boolean;
  modelTier: ModelTier;
  maxContextChars?: number;
  showContext: boolean;
}

function printHelp(): void {
  console.log(`BG3 QA CLI

用法:
  npx tsx src/qa-cli.ts build-index [options]
  npx tsx src/qa-cli.ts ask <问题> [options]
  npx tsx src/qa-cli.ts help

子命令:
  build-index   构建 doc_zh Markdown BM25 检索索引
  ask           检索问题相关文档片段；默认调用 LLM，--no-llm 只做离线检索

build-index 选项:
  --docs <path>              Markdown 文档目录，默认 ${qaDefaults.docsRoot}
  --out <path>               索引输出路径，默认 ${qaDefaults.indexPath}
  --dictionary <path>        术语字典路径，默认 ${qaDefaults.dictionaryPath}
  --json                     输出构建报告 JSON
  --force                    兼容选项；当前构建会覆盖既有索引
  --help, -h                 显示帮助

ask 选项:
  --top-k <n>                返回/注入结果数量，默认 6
  --doc <substring>          按文档名/路径子串过滤，可重复
  --index <path>             ask 使用的索引路径，默认 ${qaDefaults.indexPath}
  --dictionary <path>        术语字典路径，默认 ${qaDefaults.dictionaryPath}
  --config <path>            LLM 配置路径，默认 ${defaultLlmConfigPath()}
  --model <high|mid|low>     模型档位，默认 mid
  --max-context-chars <n>    LLM 上下文片段字符预算，默认 18000
  --show-context             人类可读模式下打印注入 LLM 的检索片段
  --no-llm                   只输出离线检索结果，不读取 config.toml、不调用网络
  --json                     输出 JSON
  --help, -h                 显示帮助

示例:
  npx tsx src/qa-cli.ts build-index
  npx tsx src/qa-cli.ts build-index --json
  npx tsx src/qa-cli.ts ask "以太悬置是什么" --no-llm --json --top-k 3
  npx tsx src/qa-cli.ts ask "推荐一个奇械师远程 build" --doc "Class - Artificer" --top-k 6
  npx tsx src/qa-cli.ts ask "野蛮人狂野之魂适合什么玩法" --model high
  npx tsx src/qa-cli.ts ask "Aetherial Suspension 是什么" --model mid --show-context`);
}

function looksLikeOption(value: string): boolean {
  return value.startsWith('-');
}

function requireValue(value: string | undefined, optionName: string, label: string): string {
  if (value === undefined || looksLikeOption(value)) {
    throw new Error(`${optionName} requires ${label}`);
  }
  return value;
}

function parseBuildIndexArgs(argv: string[]): BuildCliOptions {
  const options: BuildCliOptions = { json: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];
    switch (arg) {
      case '--docs':
        options.docsRoot = path.resolve(requireValue(next, arg, 'a path'));
        index += 1;
        break;
      case '--out':
        options.outPath = path.resolve(requireValue(next, arg, 'a path'));
        index += 1;
        break;
      case '--dictionary':
      case '--dict':
        options.dictionaryPath = path.resolve(requireValue(next, arg, 'a path'));
        index += 1;
        break;
      case '--json':
        options.json = true;
        break;
      case '--force':
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        throw new Error(`Unknown build-index argument: ${arg}`);
    }
  }
  return options;
}

function parsePositiveInteger(value: string | undefined, optionName: string): number {
  const rawValue = requireValue(value, optionName, 'a positive integer');
  if (!/^\d+$/.test(rawValue)) {
    throw new Error(`${optionName} must be a positive integer`);
  }
  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${optionName} must be a positive integer`);
  }
  return parsed;
}

function parseAskArgs(argv: string[]): AskCliOptions {
  const options: AskCliOptions = { question: '', docFilter: [], noLlm: false, json: false, help: false, modelTier: 'mid', showContext: false };
  const questionParts: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];
    switch (arg) {
      case '--top-k':
      case '--topK':
        options.topK = parsePositiveInteger(next, arg);
        index += 1;
        break;
      case '--doc':
        options.docFilter.push(requireValue(next, arg, 'a document name/path substring'));
        index += 1;
        break;
      case '--index':
        options.indexPath = path.resolve(requireValue(next, arg, 'a path'));
        index += 1;
        break;
      case '--dictionary':
      case '--dict':
        options.dictionaryPath = path.resolve(requireValue(next, arg, 'a path'));
        index += 1;
        break;
      case '--config':
        options.configPath = path.resolve(requireValue(next, arg, 'a path'));
        index += 1;
        break;
      case '--model':
        options.modelTier = assertModelTier(requireValue(next, arg, 'one of: high, mid, low'));
        index += 1;
        break;
      case '--max-context-chars':
        options.maxContextChars = parsePositiveInteger(next, arg);
        index += 1;
        break;
      case '--show-context':
        options.showContext = true;
        break;
      case '--no-llm':
        options.noLlm = true;
        break;
      case '--json':
        options.json = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        if (arg.startsWith('--')) {
          throw new Error(`Unknown ask argument: ${arg}`);
        }
        questionParts.push(arg);
        break;
    }
  }
  options.question = questionParts.join(' ').trim();
  return options;
}

function renderReport(report: BuildIndexReport): string {
  const lines = [
    '索引构建完成',
    `docCount=${report.docCount}`,
    `chunkCount=${report.chunkCount}`,
    `tableChunkCount=${report.tableChunkCount}`,
    `tokenTotal=${report.tokenTotal}`,
    `outPath=${report.outPath}`,
    'perDoc:',
  ];
  for (const item of report.perDoc) {
    lines.push(`  - ${item.docTitle}: ${item.chunkCount}`);
  }
  return lines.join('\n');
}

function renderRetrieval(question: string, results: RetrievalResult[]): string {
  const lines = [`问题: ${question}`, '', '回答:', '已按 --no-llm 仅执行离线检索；请参考下方来源片段。', '', '来源:'];
  if (results.length === 0) {
    lines.push('(无检索结果)');
    return lines.join('\n');
  }
  results.forEach((result, index) => {
    lines.push(`${index + 1}. score=${result.score.toFixed(3)} bm25=${result.bm25Score.toFixed(3)} ${result.chunk.docTitle} > ${result.chunk.titlePath.join(' > ')} 行 ${result.chunk.startLine}-${result.chunk.endLine}`);
    lines.push(`   命中: ${result.matchedTokens.join(', ') || '(无)'}`);
    if (result.matchedTerms.length > 0) {
      lines.push(`   术语: ${result.matchedTerms.map((term) => `${term.input}${term.en !== undefined ? `=>${term.en}` : ''}${term.cn !== undefined ? `/${term.cn}` : ''}`).join('; ')}`);
    }
    lines.push(`   摘要: ${result.snippet}`);
  });
  return lines.join('\n');
}

function renderAnswer(result: AnswerResult, showContext: boolean): string {
  const lines = [`问题: ${result.question}`, '', '回答:', result.answer];
  if (result.error !== undefined) {
    lines.push('', `错误: [${result.error.type}] ${result.error.message}`);
  }
  lines.push('', '来源:');
  if (result.citations.length === 0) {
    lines.push('(无)');
  } else {
    for (const citation of result.citations) {
      lines.push(`${citation.id}. ${citation.docTitle} > ${citation.titlePath.join(' > ')} (行 ${citation.startLine}-${citation.endLine})`);
    }
  }
  if (showContext) {
    lines.push('', renderRetrieval(result.question, result.retrievalResults));
  }
  return lines.join('\n');
}

async function answerQuestion(options: AskCliOptions, retrievalResults: RetrievalResult[]): Promise<AnswerResult> {
  const prompt = buildRagPrompt(options.question, retrievalResults, { maxContextChars: options.maxContextChars });
  const response = await callChatCompletion({
    configPath: options.configPath,
    tier: options.modelTier,
    messages: [
      { role: 'system', content: prompt.systemPrompt },
      { role: 'user', content: prompt.userPrompt },
    ],
  });

  if (response.ok) {
    return {
      question: options.question,
      answer: response.answer,
      citations: prompt.citations,
      retrievalResults,
      model: response.model,
      usedLlm: true,
      truncated: prompt.truncated,
    };
  }

  return {
    question: options.question,
    answer: 'LLM 调用失败，以下仅提供本地检索结果作为降级参考。请查看 error 字段和 retrievalResults。',
    citations: prompt.citations,
    retrievalResults,
    model: response.model,
    usedLlm: false,
    truncated: prompt.truncated,
    error: {
      type: response.error.type,
      message: response.error.message,
    },
  };
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  if (command === undefined || command === '--help' || command === '-h' || command === 'help') {
    printHelp();
    return;
  }

  if (command === 'build-index') {
    const options = parseBuildIndexArgs(rest);
    if (options.help) {
      printHelp();
      return;
    }
    const report = buildAndWriteDocIndex({
      docsRoot: options.docsRoot ?? qaDefaults.docsRoot,
      outPath: options.outPath ?? qaDefaults.indexPath,
      dictionaryPath: options.dictionaryPath ?? qaDefaults.dictionaryPath,
    });
    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(renderReport(report));
    }
    return;
  }

  if (command === 'ask') {
    const options = parseAskArgs(rest);
    if (options.help) {
      printHelp();
      return;
    }
    if (options.question.length === 0) {
      throw new Error('ask requires a question');
    }
    const results = searchDocs(options.question, {
      topK: options.topK,
      docFilter: options.docFilter,
      indexPath: options.indexPath ?? qaDefaults.indexPath,
      dictionaryPath: options.dictionaryPath ?? qaDefaults.dictionaryPath,
    });
    if (options.noLlm) {
      if (options.json) {
        console.log(JSON.stringify(results, null, 2));
      } else {
        console.log(renderRetrieval(options.question, results));
      }
      return;
    }

    const answer = await answerQuestion(options, results);
    if (options.json) {
      console.log(JSON.stringify(answer, null, 2));
    } else {
      console.log(renderAnswer(answer, options.showContext));
    }
    return;
  }

  throw new Error(`Unsupported command: ${command}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  console.error('Run with --help for usage.');
  process.exit(1);
});

# BG3 Homebrew Translation Workspace

`.workspace/` 提供术语字典提取、检索、本地化链接改写与 QA 问答工具。字典来源是 `translate-reference/English/*.xml` 与 `translate-reference/Chinese/*.xml` 中按 `contentuid` 配对的 LSLib 本地化 XML。

## 安装

```bash
cd .workspace
npm install
```

## 提取术语字典

```bash
npm run extract
```

生成文件：

```text
data/term-dictionary.json   # 主术语字典
data/extraction-report.json # 提取统计、warning、样本
data/conflicts.json         # 同一 sense 多译法冲突视图
```

提取范围只包含 LSTag 内显示文本与严格过滤后的标题类短文本，不保存整句对照语料。

## CLI 查询

```bash
npm run search -- --text Flamebreak --mode exact --type Spell
npx tsx src/search-cli.ts --text BURNING --mode exact --type Status --json
npx tsx src/search-cli.ts --text Rest --mode contains --limit 10
npx tsx src/search-cli.ts --text "Ability Checks" --mode exact
```

常用参数：

- `--text <text>`：英文术语。
- `--mode exact|contains|fuzzy`：默认 `exact`。
  - `exact` 先原文精确匹配，再大小写不敏感匹配，再折叠空白后的 normalized lowercase 匹配。
  - `contains` 对 `normalizedEn` 做双向包含匹配。
  - `fuzzy` 当前只是 `contains` + 大小写/空白归一化的别名，不是编辑距离模糊搜索。
- `--type <type>`：sense 级过滤，如 `Spell`、`Status`。无 `Type` 但有 `Tooltip` 的 LSTag 在搜索层可按 `type=Tooltip` 过滤；字典中原始 `sense.type` 仍可为空。
- `--tooltip <tooltip>`：sense 级 Tooltip 过滤。
- `--source-kind lstag|title`：按术语来源过滤。
- `--limit <n>`：默认 20。
- `--include-untranslated`：默认关闭；开启后包含未翻译/英文原文译法。
- `--include-suspicious`：默认关闭；开启后包含占位符或 LSTag 数量可疑 sense。
- `--exclude-conflicts`：默认包含冲突；开启后排除冲突 sense。
- `--json`：输出合法 JSON。

文本输出会展示 EN、preferredCn、所有 variants、type/tooltip、来源模组与 contentuid 数量/列表预览，以及冲突、未翻译、占位符/LSTag mismatch 等 flags。

## 文档术语小词表

给定一篇 markdown 文档，从 `data/term-dictionary.json` 中筛出文档实际出现且已有可靠中文译名的英文术语，生成翻译 prompt 可注入的 EN→中文小词表：

```bash
npm run glossary -- --doc "../doc_en/STARTING GUIDE _ HOMEBREW.en.md"
npx tsx src/glossary-cli.ts --doc "../doc_en/STARTING GUIDE _ HOMEBREW.en.md" --json
npx tsx src/glossary-cli.ts --doc "../doc_en/STARTING GUIDE _ HOMEBREW.en.md" --dict "data/term-dictionary.json" --min-len 4
```

参数：

- `--doc <path>`：必填，markdown 文档路径。
- `--json`：输出 JSON；默认输出 markdown 表格 `| EN | 中文 | 备注 |`。
- `--min-len <n>`：过滤英文纯字母长度小于 `n` 的超短词，默认 `3`；内置保留 `AC`、`HP`、`DR` 这类 D&D 缩写（如果字典中存在）。
- `--dict <path>`：可选，术语字典路径，默认 `data/term-dictionary.json`。

匹配规则：大小写不敏感；使用 whole-word / 短语边界，避免 `Rage` 命中 `Storage`；多词短语按整体匹配，且长短语优先占位，避免命中 `Hit Points` 后再把子词单独列入。输出按 EN 升序去重；同一 EN 的多个 sense 若对应不同 `preferredCn`，该条标记为歧义并在备注列列出 `type/tooltip → preferredCn`，交给译者判断。

## 本地化文档链接

`linklocalize` 会把翻译后 markdown 中指向本项目其它文档的 Google Docs/Sheets 链接改写为同目录下 `doc_zh/` 的 `.zh.md` 相对链接。映射来自只读策展文件 `data/link-map.json`；未在映射中的 Google 链接以及 nexusmods、discord 等外链会保持原样。

```bash
npm run linklocalize -- --file "../doc_zh/STARTING GUIDE _ HOMEBREW.zh.md"
npm run linklocalize -- --file "../doc_zh/STARTING GUIDE _ HOMEBREW.zh.md" --in-place
npm run linklocalize -- --dir "../doc_zh" --dry-run
```

参数：

- `--file <path>`：处理单个 markdown 文件。
- `--dir <path>`：递归处理目录内所有 `.md` 文件。
- `--dry-run`：只报告不写文件；这是默认行为。
- `--in-place`：把改写结果写回文件。

改写仅替换 markdown 链接 `[可见文字](URL)` 的 URL 部分，可见文字不变；本地目标文件名保持空格原样，不做 URL 编码，不添加 `./` 前缀。工具是幂等的，已改成本地相对路径的链接再次运行不会被破坏。

## QA 问答工具

`src/qa-cli.ts` 是基于 `doc_zh/*.zh.md` 的本地检索 + 可选 LLM 问答 CLI。它先把中文文档构建为 `.workspace/data/doc-index.json`，查询时使用 BM25 与术语字典做中英扩展；默认 `ask` 会调用 LLM，使用 `--no-llm` 时完全离线，只输出检索结果。

> LLM 配置只读取仓库根目录的 `.llm-orchestrator/config.toml`（或 `--config <path>` 指定的文件），不是 `.workspace/config.toml`。该配置需要包含 `[api] base_url/api_key`、`[models] high/mid/low` 和可选 `[settings] timeout_seconds/max_retries`。

### 索引构建

```bash
npm run qa -- build-index
npm run qa -- build-index --json
npx tsx src/qa-cli.ts build-index --docs ../doc_zh --out data/doc-index.json --dictionary data/term-dictionary.json
```

常用参数：

- `--docs <path>`：Markdown 文档目录，默认仓库根目录 `doc_zh/`。
- `--out <path>`：索引输出路径，默认 `.workspace/data/doc-index.json`。
- `--dictionary <path>`：术语字典路径，默认 `.workspace/data/term-dictionary.json`。
- `--json`：输出构建报告 JSON，包含文档数、chunk 数、table chunk 数、token 总数与每文档分布。
- `--force`：兼容选项；当前构建默认覆盖既有索引。

### 离线检索（不调用 LLM）

```bash
npm run qa -- ask "以太悬置是什么" --no-llm --json --top-k 3
npx tsx src/qa-cli.ts ask "Artificer subclasses" --no-llm --top-k 5
npx tsx src/qa-cli.ts ask "推荐一个奇械师远程 build" --no-llm --doc "Class - Artificer" --top-k 6
```

`--no-llm` 不读取 `.llm-orchestrator/config.toml`，不需要网络或 API key。人类可读输出固定包含“回答”和“来源”两段；JSON 模式输出 `RetrievalResult[]`，便于自动测试。

### LLM 问答

```bash
npm run qa -- ask "奇械师有哪些子职?" --model mid
npx tsx src/qa-cli.ts ask "野蛮人狂野之魂适合什么玩法?" --model high --show-context
npx tsx src/qa-cli.ts ask "Aetherial Suspension 是什么" --model low --json
```

常用参数：

- `--model <high|mid|low>`：选择 `.llm-orchestrator/config.toml` 中 `[models]` 对应档位，默认 `mid`。
- `--top-k <n>`：返回/注入的检索结果数量，默认 `6`。
- `--doc <substring>`：按文档名或路径子串过滤，可重复指定。
- `--json`：LLM 模式输出 `AnswerResult`，包含 `question`、`answer`、`citations`、`retrievalResults`、`usedLlm`、`model`、`truncated`，错误时还包含 `error`。
- `--index <path>`：指定索引文件，默认 `.workspace/data/doc-index.json`。
- `--dictionary <path>`：指定术语字典，默认 `.workspace/data/term-dictionary.json`。
- `--config <path>`：指定 LLM 配置文件，默认 `.llm-orchestrator/config.toml`。
- `--max-context-chars <n>`：限制注入 LLM 的上下文字符预算。
- `--show-context`：人类可读模式下附加打印被检索/注入的片段。

LLM API 失败、超时或配置错误时，CLI 不会抛未捕获异常；会输出清晰错误，并附带本地检索结果作为降级参考。

### QA 示例命令清单

```bash
npx tsx src/qa-cli.ts --help
npx tsx src/qa-cli.ts build-index --json
npx tsx src/qa-cli.ts ask "以太悬置是什么" --no-llm --json --top-k 3
npx tsx src/qa-cli.ts ask "推荐一个奇械师远程 build" --doc "Class - Artificer" --top-k 6
npx tsx src/qa-cli.ts ask "野蛮人狂野之魂适合什么玩法?" --model high
npx tsx src/qa-cli.ts ask "Aetherial Suspension 是什么" --model mid --json
```

## TypeScript API

```ts
import {
  loadDictionary,
  lookupExact,
  searchTerms,
  findByType,
  getPreferredTranslation,
  buildGlossaryForDoc,
  loadLinkMap,
  localizeLinks,
  buildDocIndex,
  searchDocs,
} from './src/index.js';

const dict = loadDictionary();

const flamebreak = lookupExact(dict, 'Flamebreak', { type: 'Spell' });
console.log(flamebreak?.en, flamebreak && getPreferredTranslation(flamebreak, { type: 'Spell' }));

const burning = searchTerms(dict, {
  text: 'BURNING',
  mode: 'exact',
  type: 'Status',
});
console.log(burning[0]?.matchedSenses[0]?.preferredCn);

const spells = findByType(dict, 'Spell');
console.log(spells.length);

const glossary = buildGlossaryForDoc(dict, '# Hit Points\nRage does not match Storage.');
console.log(glossary);

const linkMap = loadLinkMap();
const localized = localizeLinks('[奇械师](https://docs.google.com/document/d/1hzWAMDd18LY-DDJhxPQF2FXNz1m0jBuycQrsxbqktrA/edit?usp=sharing)', linkMap);
console.log(localized.text);

const { report } = buildDocIndex();
console.log(report.chunkCount);
const qaResults = searchDocs('以太悬置是什么', { topK: 3 });
console.log(qaResults[0]?.chunk.docTitle);
```

导出 API：

- `loadDictionary(path?: string): TermDictionary`：读取 JSON 并建立 EN 精确、lowercase、normalized、type、sourceKind 内存索引。
- `searchTerms(dict, query): SearchResult[]`：支持 `exact`、`contains`、`fuzzy`，并在 sense 级应用 `type`、`tooltip`、`sourceKind` 等过滤。
- `lookupExact(dict, en, options?): TermEntry | undefined`：精确查找，返回只保留命中 senses 的 entry view。
- `findByType(dict, type, options?): TermEntry[]`：按 type 找 entry view，只保留命中 senses。
- `getPreferredTranslation(entry, opts?): string | undefined`：指定 `type`/`tooltip`/`sourceKind` 时优先取对应 sense 的 `preferredCn`。
- `buildGlossaryForDoc(dict, docText): GlossaryEntry[]`：为单篇 markdown 生成文档内出现的术语小词表。
- `loadLinkMap(path?: string): LinkMapData`：读取并校验 `data/link-map.json`。
- `localizeLinks(markdown, map, opts?): { text, rewritten, kept }`：确定性改写 Google Docs/Sheets markdown 链接 URL 为本地 `.zh.md` 相对路径。
- `buildDocIndex(options?): { index, report }`：构建 QA 文档索引对象，不写文件。
- `buildAndWriteDocIndex(options?): BuildIndexReport`：构建并写出 QA 文档索引。
- `loadDocIndex(path?): DocIndex` / `searchDocs(question, options?): RetrievalResult[]`：读取索引并执行离线检索。

默认行为：`includeUntranslated=false`、`includeConflicts=true`、`includeSuspicious=false`、`limit=20`。

## 类型检查

```bash
npm run typecheck
```

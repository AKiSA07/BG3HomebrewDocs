import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@iarna/toml';
import { projectRoot } from '../config.js';
import type { LlmConfig, ModelTier } from './types.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmSuccess {
  ok: true;
  model: string;
  answer: string;
}

export interface LlmFailure {
  ok: false;
  model?: string;
  error: {
    type: 'api' | 'config' | 'unknown';
    message: string;
    status?: number;
    retryable?: boolean;
  };
}

export type LlmResponse = LlmSuccess | LlmFailure;

const DEFAULT_CONFIG_PATH = path.join(projectRoot, '.llm-orchestrator', 'config.toml');
const DEFAULT_TIMEOUT_SECONDS = 300;
const DEFAULT_MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 800;
const VALID_TIERS = new Set<ModelTier>(['high', 'mid', 'low']);

type TomlRecord = Record<string, unknown>;

function asRecord(value: unknown): TomlRecord {
  return value !== null && typeof value === 'object' ? (value as TomlRecord) : {};
}

function readString(record: TomlRecord, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function readNumber(record: TomlRecord, key: string): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function sanitizeMessage(message: string, config?: Partial<LlmConfig>): string {
  let sanitized = message;
  const apiKey = config?.apiKey;
  if (apiKey !== undefined && apiKey.length > 0) {
    sanitized = sanitized.split(apiKey).join('[REDACTED_API_KEY]');
  }
  sanitized = sanitized.replace(/Bearer\s+[A-Za-z0-9._~+\-/=]+/gi, 'Bearer [REDACTED_API_KEY]');
  sanitized = sanitized.replace(/ark-[A-Za-z0-9-]{12,}/g, 'ark-[REDACTED_API_KEY]');
  return sanitized;
}

export function defaultLlmConfigPath(): string {
  return DEFAULT_CONFIG_PATH;
}

export function assertModelTier(value: string): ModelTier {
  if (VALID_TIERS.has(value as ModelTier)) {
    return value as ModelTier;
  }
  throw new Error(`Invalid --model value: ${value}. Expected one of: high, mid, low`);
}

export function loadLlmConfig(configPath: string = DEFAULT_CONFIG_PATH): LlmConfig {
  const resolvedPath = path.resolve(configPath);
  let parsed: unknown;
  try {
    parsed = parse(fs.readFileSync(resolvedPath, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to read LLM config at ${resolvedPath}: ${detail}`);
  }

  const root = asRecord(parsed);
  const api = asRecord(root.api);
  const models = asRecord(root.models);
  const settings = asRecord(root.settings);

  const baseUrl = readString(api, 'base_url');
  const apiKey = readString(api, 'api_key');
  const high = readString(models, 'high');
  const mid = readString(models, 'mid');
  const low = readString(models, 'low');

  const missing = [
    baseUrl === undefined ? 'api.base_url' : undefined,
    apiKey === undefined ? 'api.api_key' : undefined,
    high === undefined ? 'models.high' : undefined,
    mid === undefined ? 'models.mid' : undefined,
    low === undefined ? 'models.low' : undefined,
  ].filter((item): item is string => item !== undefined);
  if (missing.length > 0) {
    throw new Error(`Invalid LLM config at ${resolvedPath}: missing ${missing.join(', ')}`);
  }

  return {
    baseUrl: baseUrl as string,
    apiKey: apiKey as string,
    models: { high: high as string, mid: mid as string, low: low as string },
    timeoutSeconds: readNumber(settings, 'timeout_seconds') ?? DEFAULT_TIMEOUT_SECONDS,
    maxRetries: readNumber(settings, 'max_retries') ?? DEFAULT_MAX_RETRIES,
  };
}

export function chatCompletionsEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, '');
  return trimmed.endsWith('/chat/completions') ? trimmed : `${trimmed}/chat/completions`;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function extractAssistantContent(payload: unknown): string | undefined {
  const root = asRecord(payload);
  const choices = root.choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    return undefined;
  }
  const first = asRecord(choices[0]);
  const message = asRecord(first.message);
  const content = message.content;
  return typeof content === 'string' && content.trim().length > 0 ? content : undefined;
}

async function parseErrorBody(response: Response, config: LlmConfig): Promise<string> {
  const text = await response.text().catch(() => '');
  if (text.trim().length === 0) {
    return response.statusText;
  }
  try {
    const parsed = JSON.parse(text) as unknown;
    const root = asRecord(parsed);
    const error = asRecord(root.error);
    const message = readString(error, 'message') ?? readString(root, 'message');
    return sanitizeMessage(message ?? text.slice(0, 500), config);
  } catch {
    return sanitizeMessage(text.slice(0, 500), config);
  }
}

async function fetchChatCompletion(config: LlmConfig, model: string, messages: ChatMessage[]): Promise<LlmResponse> {
  const endpoint = chatCompletionsEndpoint(config.baseUrl);
  const timeoutMs = Math.max(1, config.timeoutSeconds) * 1000;
  const maxAttempts = Math.max(1, config.maxRetries + 1);
  let lastError: LlmFailure['error'] | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.2,
          stream: false,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        const retryable = isRetryableStatus(response.status);
        const bodyMessage = await parseErrorBody(response, config);
        lastError = {
          type: 'api',
          status: response.status,
          retryable,
          message: `LLM API returned HTTP ${response.status}: ${bodyMessage}`,
        };
        if (!retryable || attempt >= maxAttempts) {
          return { ok: false, model, error: lastError };
        }
      } else {
        const payload = (await response.json()) as unknown;
        const answer = extractAssistantContent(payload);
        if (answer === undefined) {
          lastError = {
            type: 'api',
            retryable: false,
            message: 'LLM API response did not contain choices[0].message.content',
          };
          return { ok: false, model, error: lastError };
        }
        return { ok: true, model, answer };
      }
    } catch (error) {
      clearTimeout(timeout);
      const isAbort = error instanceof Error && error.name === 'AbortError';
      lastError = {
        type: 'api',
        retryable: true,
        message: isAbort ? `LLM API request timed out after ${config.timeoutSeconds}s` : `LLM API request failed: ${sanitizeMessage(error instanceof Error ? error.message : String(error), config)}`,
      };
      if (attempt >= maxAttempts) {
        return { ok: false, model, error: lastError };
      }
    }

    await sleep(RETRY_BASE_DELAY_MS * attempt);
  }

  return { ok: false, model, error: lastError ?? { type: 'unknown', message: 'LLM API failed for an unknown reason' } };
}

export async function callChatCompletion(options: { configPath?: string; tier: ModelTier; messages: ChatMessage[] }): Promise<LlmResponse> {
  let config: LlmConfig;
  try {
    config = loadLlmConfig(options.configPath ?? DEFAULT_CONFIG_PATH);
  } catch (error) {
    return {
      ok: false,
      error: {
        type: 'config',
        message: sanitizeMessage(error instanceof Error ? error.message : String(error)),
      },
    };
  }

  const model = config.models[options.tier];
  return fetchChatCompletion(config, model, options.messages);
}

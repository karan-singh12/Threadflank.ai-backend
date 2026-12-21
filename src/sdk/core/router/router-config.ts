import { PROVIDER_NAMES, ProviderModelChoice, ProviderName, TaskType } from './router.types';

const isProvider = (value: string | undefined): value is ProviderName =>
  Boolean(value) && PROVIDER_NAMES.includes(value as ProviderName);

// Default model per provider, each can be overridden with its env var
export function modelForProvider(provider: ProviderName): string {
  switch (provider) {
    case 'gemini':
      return process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    case 'claude':
      return process.env.CLAUDE_MODEL || 'claude-opus-5';
    case 'openrouter':
      return process.env.OPENROUTER_MODEL || process.env.OPENROUTER_BULK_MODEL || 'google/gemini-3.8-flash';
    case 'groq':
      return process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
    case 'openai':
      return process.env.OPENAI_MODEL || 'gpt-4.1-mini';
  }
}

// e.g. AGENT_TASK_PROVIDER=gemini, the model follows the provider
function route(envVar: string, fallback: ProviderName): ProviderModelChoice {
  const value = process.env[envVar]?.trim();
  const provider = isProvider(value) ? value : fallback;
  return { provider, model: modelForProvider(provider) };
}

// LLM_FALLBACK_CHAIN="gemini,openrouter,groq,claude,openai", unknown names are ignored
function fallbackChain(): ProviderName[] {
  const fromEnv = (process.env.LLM_FALLBACK_CHAIN ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(isProvider);
  return fromEnv.length ? [...new Set(fromEnv)] : ['gemini', 'openrouter', 'groq', 'claude', 'openai'];
}

// Which provider serves each task type. Business code asks for a task, never a provider
export const ROUTER_CONFIG: {
  defaultProvider: ProviderName;
  taskRouting: Record<TaskType, ProviderModelChoice>;
  fallbackChain: ProviderName[];
  embeddingProvider: ProviderName;
} = {
  defaultProvider: isProvider(process.env.DEFAULT_LLM_PROVIDER) ? process.env.DEFAULT_LLM_PROVIDER : 'gemini',

  taskRouting: {
    'caption-generation': route('CAPTION_TASK_PROVIDER', 'gemini'),
    'agentic-reasoning': route('AGENT_TASK_PROVIDER', 'gemini'),
    'cheap-bulk-task': route('BULK_TASK_PROVIDER', 'gemini'),
    'wardrobe-combos': route('COMBOS_TASK_PROVIDER', 'gemini'),
    'rag-answer': route('RAG_TASK_PROVIDER', 'gemini'),
  },

  // Tried when the chosen provider fails, is exhausted or has no API key
  fallbackChain: fallbackChain(),

  // Only Gemini implements embed() today
  embeddingProvider: 'gemini',
};

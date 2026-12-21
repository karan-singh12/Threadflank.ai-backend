import { GenerateRequest, GenerateResponse, GenerateChunk } from './provider.types';

// Chains, agents and RAG only talk to this interface through the ModelRouter,
// never to a vendor SDK directly
export interface LLMProvider {
  readonly name: string;
  readonly supportsEmbedding: boolean;

  generate(request: GenerateRequest): Promise<GenerateResponse>;
  stream(request: GenerateRequest): AsyncIterable<GenerateChunk>;
  embed?(texts: string[]): Promise<number[][]>;
}

// A transient failure (rate limit, 5xx, timeout, quota), so the router may fall back
export class ProviderTransientError extends Error {
  constructor(
    public readonly provider: string,
    cause: unknown,
    public readonly isExhausted = false,
  ) {
    super(
      `[${provider}] ${isExhausted ? 'quota exhausted' : 'transient failure'}: ${cause instanceof Error ? cause.message : String(cause)}`,
    );
    this.name = 'ProviderTransientError';
  }
}

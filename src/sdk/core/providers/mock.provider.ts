import { LLMProvider } from './base.provider';
import { GenerateRequest, GenerateResponse, GenerateChunk } from './provider.types';

// A query the SQL guard accepts, so the text-to-SQL path still runs end to end
export const MOCK_REPLY = 'SELECT count(*) AS total FROM "Brand"';

// Never in production: a canned answer must not reach a real user
export function isAiMocked(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== 'production' && env.AI_MOCK === 'true';
}

// Stands in for a vendor during load tests, so AI routes can be hammered at no cost.
// Text generation only, it has no embeddings
export class MockProvider implements LLMProvider {
  readonly supportsEmbedding = false;

  constructor(
    readonly name: string,
    // Roughly what a short completion takes, so requests stay in flight like real ones
    private readonly delayMs = Number(process.env.AI_MOCK_DELAY_MS ?? 800),
  ) {}

  async generate(request: GenerateRequest): Promise<GenerateResponse> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return { content: MOCK_REPLY, provider: this.name, model: request.model };
  }

  async *stream(request: GenerateRequest): AsyncIterable<GenerateChunk> {
    const { content } = await this.generate(request);
    yield { contentDelta: content, done: false };
    yield { contentDelta: '', done: true };
  }
}

import { ClientFactory } from '../client-factory';
import { guardSql } from '../../sql/sql-guard';
import { isAiMocked, MockProvider, MOCK_REPLY } from './mock.provider';

describe('AI mock engine', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('never turns on in production', () => {
    expect(isAiMocked({ NODE_ENV: 'production', AI_MOCK: 'true' })).toBe(false);
  });

  it('is off unless asked for', () => {
    expect(isAiMocked({ NODE_ENV: 'development' })).toBe(false);
    expect(isAiMocked({ NODE_ENV: 'development', AI_MOCK: 'true' })).toBe(true);
  });

  it('replaces every provider, without any API key', () => {
    process.env = { NODE_ENV: 'development', AI_MOCK: 'true' };
    const factory = new ClientFactory();

    expect(factory.isConfigured('gemini')).toBe(true);
    expect(factory.get('gemini')).toBeInstanceOf(MockProvider);
  });

  it('keeps the real key check in production', () => {
    process.env = { NODE_ENV: 'production', AI_MOCK: 'true' };

    expect(new ClientFactory().isConfigured('gemini')).toBe(false);
  });

  it('answers with a query the SQL guard lets through', async () => {
    const reply = await new MockProvider('gemini', 0).generate({ model: 'm', messages: [] });

    expect(reply.content).toBe(MOCK_REPLY);
    expect(guardSql(reply.content).ok).toBe(true);
  });
});

import { ToolDefinition, ToolCall } from './provider.types';

// Our ToolDefinition in the OpenAI function shape that every LangChain bindTools() accepts
export function toBindableTools(tools: ToolDefinition[] | undefined) {
  if (!tools || tools.length === 0) return undefined;
  return tools.map((t) => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));
}

export function normalizeToolCalls(rawToolCalls: any[] | undefined): ToolCall[] | undefined {
  if (!rawToolCalls || rawToolCalls.length === 0) return undefined;
  return rawToolCalls.map((call, index) => ({
    id: call.id ?? `call_${index}`,
    name: call.name,
    arguments: call.args ?? {},
  }));
}

// Some providers return content as an array of blocks instead of a string
export function normalizeContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : (part?.text ?? '')))
      .join('');
  }
  return '';
}

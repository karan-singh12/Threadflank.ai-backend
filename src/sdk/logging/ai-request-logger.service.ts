import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppLogger } from '../../shared/logger/logger.service';
import { UsageInfo } from '../core/providers/provider.types';
import { estimateCostUsd } from './ai-cost';
import { aiCallCost, aiCallDuration } from '../../metrics/metrics';

export interface AiRequestLogInput {
  provider: string;
  model: string;
  taskType?: string;
  usage?: UsageInfo;
  latencyMs: number;
  success: boolean;
  errorMessage?: string;
  requestedBy?: string;
  outputUrl?: string;
  metadata?: Record<string, unknown>;
}

// Saves which provider and model served each request, with tokens and estimated cost. Never throws
@Injectable()
export class AiRequestLoggerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: AppLogger,
  ) {}

  async log(input: AiRequestLogInput): Promise<void> {
    this.logger.info('AiRequestLogger', `${input.provider}/${input.model} (${input.taskType ?? 'n/a'})`, {
      success: input.success,
      latencyMs: input.latencyMs,
      totalTokens: input.usage?.totalTokens,
    });

    const costUsd = input.success ? estimateCostUsd(input.model, input.usage) : null;
    aiCallDuration.observe({ provider: input.provider, task: input.taskType ?? 'none', success: String(input.success) }, input.latencyMs / 1000);
    if (costUsd) aiCallCost.inc({ provider: input.provider }, costUsd);

    // The SQL eval asks questions about this table, so it turns logging off or a run would
    // change the numbers it checks. Never set in production
    if (process.env.AI_REQUEST_LOG === 'off') return;

    try {
      await this.prisma.aiRequestLog.create({
        data: {
          provider: input.provider,
          model: input.model,
          taskType: input.taskType ?? null,
          promptTokens: input.usage?.promptTokens ?? null,
          completionTokens: input.usage?.completionTokens ?? null,
          totalTokens: input.usage?.totalTokens ?? null,
          latencyMs: input.latencyMs,
          success: input.success,
          errorMessage: input.errorMessage?.slice(0, 1000) ?? null,
          requestedBy: input.requestedBy ?? null,
          // A call that never reached the model isn't billed
          costUsd,
          outputUrl: input.outputUrl ?? null,
          metadata: (input.metadata as any) ?? undefined,
        },
      });
    } catch (error) {
      this.logger.error('AiRequestLogger', 'Failed to persist AiRequestLog row', error);
    }
  }
}

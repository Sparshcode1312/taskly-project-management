import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { aiSummaryNarrativeSchema } from '../../validators/board-summary.validator.js';
import { accessService } from '../shared/access.service.js';
import type {
  BoardAiSummaryRecord,
  BoardSummaryMetrics,
} from './board-summary.types.js';
import { boardSummaryAiService } from './board-summary-ai.service.js';
import { boardSummaryDataService } from './board-summary-data.service.js';
import { calculateBoardSummaryMetrics } from './board-summary-metrics.service.js';

const inFlightGenerations = new Map<string, Promise<BoardAiSummaryRecord>>();

function mapPersistedSummary(
  row: {
    boardId: string;
    summary: unknown;
    metrics: unknown;
    boardDataVersion: string;
    provider: string;
    model: string;
    generatedAt: Date;
    generatedBy: { id: string; name: string } | null;
  },
  options: { cached: boolean; isStale: boolean }
): BoardAiSummaryRecord | null {
  const parsedNarrative = aiSummaryNarrativeSchema.safeParse(row.summary);
  if (!parsedNarrative.success) {
    return null;
  }

  return {
    boardId: row.boardId,
    metrics: row.metrics as BoardSummaryMetrics,
    narrative: parsedNarrative.data,
    provider: row.provider,
    model: row.model,
    generatedAt: row.generatedAt.toISOString(),
    generatedBy: row.generatedBy
      ? { id: row.generatedBy.id, name: row.generatedBy.name }
      : null,
    boardDataVersion: row.boardDataVersion,
    cached: options.cached,
    isStale: options.isStale,
  };
}

export const boardSummaryService = {
  async getPersistedSummary(
    boardId: string,
    userId: string
  ): Promise<BoardAiSummaryRecord | null> {
    await accessService.requireBoardAction(boardId, userId, 'BOARD_VIEW');

    const [snapshot, existing] = await Promise.all([
      boardSummaryDataService.collectBoardSnapshot(boardId),
      prisma.boardAiSummary.findUnique({
        where: { boardId },
        include: {
          generatedBy: { select: { id: true, name: true } },
        },
      }),
    ]);

    if (!existing) {
      return null;
    }

    const isStale = existing.boardDataVersion !== snapshot.boardDataVersion;
    return mapPersistedSummary(existing, { cached: true, isStale });
  },

  async generateSummary(
    boardId: string,
    userId: string,
    options: { refresh?: boolean; timeZone?: string }
  ): Promise<BoardAiSummaryRecord> {
    await accessService.requireBoardAction(boardId, userId, 'AI_SUMMARY_GENERATE');

    const [snapshot, existing] = await Promise.all([
      boardSummaryDataService.collectBoardSnapshot(boardId),
      prisma.boardAiSummary.findUnique({
        where: { boardId },
        include: {
          generatedBy: { select: { id: true, name: true } },
        },
      }),
    ]);

    if (!options.refresh && existing && existing.boardDataVersion === snapshot.boardDataVersion) {
      const mapped = mapPersistedSummary(existing, { cached: true, isStale: false });
      if (mapped) {
        return mapped;
      }
    }

    const inFlightKey = `${boardId}:${snapshot.boardDataVersion}:${options.timeZone ?? 'local'}`;
    const existingInFlight = inFlightGenerations.get(inFlightKey);
    if (existingInFlight) {
      return existingInFlight;
    }

    const generationPromise = (async (): Promise<BoardAiSummaryRecord> => {
      const metrics = calculateBoardSummaryMetrics(snapshot, {
        timeZone: options.timeZone,
      });

      const { narrative, provider, model } =
        await boardSummaryAiService.generateNarrative(snapshot, metrics);

      const generatedAt = new Date();
      const persisted = await prisma.boardAiSummary.upsert({
        where: { boardId },
        create: {
          boardId,
          summary: narrative as unknown as Prisma.InputJsonValue,
          metrics: metrics as unknown as Prisma.InputJsonValue,
          boardDataVersion: snapshot.boardDataVersion,
          provider,
          model,
          generatedById: userId,
          generatedAt,
        },
        update: {
          summary: narrative as unknown as Prisma.InputJsonValue,
          metrics: metrics as unknown as Prisma.InputJsonValue,
          boardDataVersion: snapshot.boardDataVersion,
          provider,
          model,
          generatedById: userId,
          generatedAt,
        },
        include: {
          generatedBy: { select: { id: true, name: true } },
        },
      });

      return {
        boardId: persisted.boardId,
        metrics,
        narrative,
        provider: persisted.provider,
        model: persisted.model,
        generatedAt: persisted.generatedAt.toISOString(),
        generatedBy: persisted.generatedBy
          ? { id: persisted.generatedBy.id, name: persisted.generatedBy.name }
          : null,
        boardDataVersion: persisted.boardDataVersion,
        cached: false,
        isStale: false,
      };
    })();

    inFlightGenerations.set(inFlightKey, generationPromise);
    try {
      return await generationPromise;
    } finally {
      inFlightGenerations.delete(inFlightKey);
    }
  },
};


import { z } from 'zod';

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

export const generateBoardSummaryBodySchema = z
  .object({
    refresh: z.boolean().optional().default(false),
    timeZone: z
      .string()
      .trim()
      .max(100, 'Timezone identifier is too long')
      .optional()
      .refine((value) => !value || isValidTimeZone(value), {
        message: 'Invalid IANA timezone identifier',
      }),
  })
  .optional()
  .transform((val) => val ?? { refresh: false, timeZone: undefined });

export const aiSummaryBlockerSchema = z.object({
  title: z.string().trim().min(1).max(200),
  severity: z.enum(['low', 'medium', 'high']),
  status: z.enum(['confirmed_fact', 'potential_risk']),
  evidence: z.string().trim().min(1).max(500),
  affectedTasks: z.array(z.string().trim().min(1).max(200)).max(10).default([]),
});

export const aiSummaryActionSchema = z.object({
  priorityRank: z.number().int().min(1).max(5),
  action: z.string().trim().min(1).max(300),
  rationale: z.string().trim().min(1).max(500),
  targetTasks: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
});

export const aiSummaryNarrativeSchema = z.object({
  executiveSummary: z.object({
    projectOverview: z.string().trim().min(1).max(1200),
    overallProgress: z.string().trim().min(1).max(800),
    recentDevelopments: z.string().trim().min(1).max(800),
    projectCondition: z.string().trim().min(1).max(800),
  }),
  blockersAndRisks: z.object({
    items: z.array(aiSummaryBlockerSchema).max(10),
    summaryNote: z.string().trim().min(1).max(500),
  }),
  workloadObservations: z.object({
    summary: z.string().trim().min(1).max(600),
    imbalanceDetected: z.boolean(),
    details: z
      .string()
      .trim()
      .max(600)
      .nullable()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
  }),
  recentActivitySummary: z.object({
    summary: z.string().trim().min(1).max(700),
    highlights: z
      .array(
        z.object({
          description: z.string().trim().min(1).max(300),
          timestamp: z.string().trim().min(1).max(100),
        })
      )
      .max(8)
      .default([]),
  }),
  recommendedNextActions: z.array(aiSummaryActionSchema).min(1).max(5),
});

export type GenerateBoardSummaryBody = z.infer<typeof generateBoardSummaryBodySchema>;
export type AiSummaryNarrative = z.infer<typeof aiSummaryNarrativeSchema>;


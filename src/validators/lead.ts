import { LeadStatus } from "@prisma/client";
import { z } from "zod";

export const leadQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  status: z.nativeEnum(LeadStatus).optional(),
  followUp: z.enum(["all", "today"]).optional().default("all"),
});

export const updateLeadSchema = z
  .object({
    status: z.nativeEnum(LeadStatus).optional(),
    followUpDate: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((val) => {
        if (val === undefined) return undefined;
        if (val === null || val === "") return null;
        return val;
      })
      .refine(
        (val) =>
          val === undefined ||
          val === null ||
          !Number.isNaN(Date.parse(val)),
        "Follow-up date must be a valid date."
      ),
  })
  .refine(
    (data) => data.status !== undefined || data.followUpDate !== undefined,
    { message: "Provide status or follow-up date to update." }
  );

export const createLeadNoteSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Note cannot be empty.")
    .max(2000, "Note must be at most 2000 characters."),
});

export type LeadQueryInput = z.infer<typeof leadQuerySchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type CreateLeadNoteInput = z.infer<typeof createLeadNoteSchema>;

import { z } from "zod";

export const initiateCallSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),
  type: z.literal("AUDIO").default("AUDIO"),
});

export const callIdSchema = z.object({
  callId: z.string().uuid("Invalid call ID"),
});

export const callHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const callOfferSchema = callIdSchema.extend({
  offer: z.object({
    type: z.literal("offer"),
    sdp: z.string().max(200000),
  }),
});

export const callAnswerSchema = callIdSchema.extend({
  answer: z.object({
    type: z.literal("answer"),
    sdp: z.string().max(200000),
  }),
});

export const iceCandidateSchema = callIdSchema.extend({
  candidate: z.object({
    candidate: z.string().max(8192),
    sdpMid: z.string().nullable().optional(),
    sdpMLineIndex: z.number().int().nullable().optional(),
    usernameFragment: z.string().nullable().optional(),
  }),
});

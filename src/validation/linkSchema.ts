import { z } from "zod";
import {
  NoteSchema,
  StringArrayLengthSchema,
  StringLengthSchema,
} from "./commonSchema";

export const LinkSchema = z.object({
  title: z.string().optional(),
  url: z.string(),
  topic: StringLengthSchema(50).optional(),
  tags: z.string().array().optional(),
  note: NoteSchema.optional(),
  userId: z.string(),
});

export const NonStandaloneLinKSchema = z.object({
  title: z.string().optional(),
  url: z.string(),
  note: NoteSchema.optional(),
});

export const UpdateLinkSchema = z.object({
  id: z.string(),
  title: z.string(),
  topic: StringLengthSchema(25).optional(),
  tags: StringArrayLengthSchema(5).optional(),
});

export const LinkIdsSchema = z.object({
  linkIds: z
    .string()
    .array()
    .refine(
      async (val) => val.length > 1,
      (val) => ({ message: "Links ids must not be empty" })
    ),
  userId: z.string().min(10),
});

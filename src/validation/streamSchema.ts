import { z } from "zod";
import { IMAGE, NOTE, SNIPPET, STREAM_LINK } from "../utils/constants";
import { StringArrayLengthSchema, StringLengthSchema } from "./commonSchema";
import { NonStandaloneLinKSchema } from "./linkSchema";

const StreamItemTypeSchema = z
  .enum([STREAM_LINK, IMAGE, NOTE, SNIPPET])
  .refine(async (val) => ({}));

export const StreamNoteSchema = z.object({
  chunks: StringArrayLengthSchema(1),
});

export const StreamImageSchema = z.object({
  url: z.string(),
  sourceUrl: z.string(),
  note: StreamNoteSchema.optional(),
  createdOn: z.number(),
});

export const StreamSnippetSchema = z.object({
  chunks: StringArrayLengthSchema(1),
  note: StreamNoteSchema.optional(),
  createdOn: z.number(),
  sourceUrl: z.string(),
});

export const StreamSchema = z.object({
  description: z.string().optional(),
  link: NonStandaloneLinKSchema.optional(),
  image: StreamImageSchema.optional(),
  snippet: StreamSnippetSchema.optional(),
  note: StreamNoteSchema.optional(),
  linkIds: z.string().array().optional(),
  noteIds: z.string().array().optional(),
  userId: z.string(),
});

export const SaveStreamSchema = StreamSchema.extend({
  title: StringLengthSchema(3),
});

export const UpdateStreamSchema = StreamSchema.extend({
  title: z.string().optional(),
  description: z.string().optional(),
  streamId: z.string(),
});

export const UpdateStreamFromExistingItemsSchema = z.object({
  items: z.array(z.object({ id: z.string(), type: StreamItemTypeSchema })),
  sourceStreamId: z.string(),
  userId: z.string(),
});

export const SaveStreamFromExistingItemsSchema =
  UpdateStreamFromExistingItemsSchema.extend({
    title: z.string(),
    description: z.string(),
  });

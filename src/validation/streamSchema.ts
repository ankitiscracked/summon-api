import { z } from "zod";
import { IMAGE, LINK, NOTE, SNIPPET } from "../utils/constants";
import {
  NoteSchema,
  StringArrayLengthSchema,
  StringLengthSchema,
} from "./commonSchema";
import { NonStandaloneLinKSchema } from "./linkSchema";

export const StreamItemTypeSchema = z.enum([LINK, IMAGE, NOTE, SNIPPET]);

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

export const SeletectStreamItemSchema = z.object({
  id: StringLengthSchema(25),
  type: StreamItemTypeSchema,
});

export const UpdateStreamFromExistingItemsSchema = z.object({
  items: SeletectStreamItemSchema.array(),
  sourceStreamId: StringLengthSchema(25),
  userId: StringLengthSchema(25),
});

export const SaveStreamFromExistingItemsSchema =
  UpdateStreamFromExistingItemsSchema.extend({
    title: z.string(),
    description: z.string().optional(),
  });

export const DeleteStreamItemsSchema = z.object({
  items: SeletectStreamItemSchema.array(),
});

export const UpdateNoteSchema = z.object({
  itemType: StreamItemTypeSchema,
  note: NoteSchema,
});

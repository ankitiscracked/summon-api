import { z } from "zod";
import {
  NoteSchema,
  StringArrayLengthSchema,
  StringLengthSchema,
} from "./commonSchema";
import { LinkSchema } from "./linkSchema";

export const UpdateSessionSchema = z.object({
  title: z.string(),
  tags: StringArrayLengthSchema(5).optional(),
  description: NoteSchema.optional(),
  userId: StringLengthSchema(25),
});

export const TabGroupSchema = z.object({
  id: z.number(),
  title: StringLengthSchema(25),
  color: StringLengthSchema(15),
  collapsed: z.boolean(),
  links: z.array(LinkSchema.omit({ userId: true })),
});

const LinkBundleSchema = z.object({
  hostname: z.string(),
  links: z.array(LinkSchema.omit({ userId: true })),
});

export const SessionSchema = z.object({
  title: z.string(),
  tags: StringArrayLengthSchema(5).optional(),
  description: NoteSchema.optional(),
  miscLinks: z.array(LinkSchema.omit({ userId: true })).optional(),
  tabGroups: z.array(TabGroupSchema).optional(),
  linkBundles: z.array(LinkBundleSchema).optional(),
  userId: z.string(),
});

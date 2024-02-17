import { z } from "zod";
import { StringArrayLengthSchema, StringLengthSchema } from "./commonSchema";
import { LinkSchema } from "./linkSchema";

export const UpdateSessionSchema = z.object({
  id: z.string(),
  title: z.string(),
  tags: StringArrayLengthSchema(5).optional(),
});

export const TabGroupSchema = z.object({
  id: z.number(),
  title: StringLengthSchema(25),
  color: StringLengthSchema(15),
  collapsed: z.boolean(),
  links: z.array(LinkSchema.omit({ userId: true })),
});

const LinkBundleSchema = z.object({
  hostname: StringLengthSchema(25),
  links: z.array(LinkSchema.omit({ userId: true })),
});

export const SessionSchema = z.object({
  title: z.string(),
  tags: StringArrayLengthSchema(5).optional(),
  note: StringLengthSchema(200).optional(),
  miscLinks: z.array(LinkSchema.omit({ userId: true })).optional(),
  tabGroups: z.array(TabGroupSchema).optional(),
  linkBundles: z.array(LinkBundleSchema).optional(),
});

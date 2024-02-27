import { z } from "zod";
import { NestedLinkSchema } from "./linkSchema";

export const SaveLinkMixSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Link mix title must be less than 3 characters" }),
  description: z
    .string()
    .max(400, {
      message: "Link mix descripton must not be more that 400 characters",
    })
    .optional(),
  link: NestedLinkSchema.optional(),
  linkIds: z.string().array().nonempty().optional(),
  userId: z.string(),
});

export const UpdateLinkMixSchema = SaveLinkMixSchema.partial().extend({
  released: z.boolean().optional(),
});

export const MigrateLinksSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  sourceLinkMixId: z.string(),
  linkIds: z.string().array(),
  userId: z.string(),
});

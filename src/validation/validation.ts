import { Response } from "express";
import { z, ZodError, ZodTypeAny } from "zod";
import { LINK, SESSION } from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";

const ItemTypeSchema = z.enum([LINK, SESSION]).refine(async (val) => ({}));
const CountSchema = (count: number) =>
  z.string().refine(
    async (val) => parseInt(val) <= count,
    (val) => ({ message: `count can't be more than 50 😔. provided: ${val}` })
  );

const OffsetSchema = (offset: number) =>
  z.string().refine(
    async (val) => parseInt(val) >= offset,
    (val) => ({ message: `offset can't be less than 0 😅. provided: ${val}` })
  );

export const StringLengthSchema = (length: number) =>
  z.string().refine(
    async (val) => val && val.length <= length,
    (val) => ({})
  );

const OptionalStringLengthSchema = (length: number) =>
  z
    .string()
    .optional()
    .refine(
      async (val) => val && val.length <= length,
      (val) => ({})
    );

const OptionalStringArrayLengthSchema = (length: number) =>
  z
    .string()
    .array()
    .optional()
    .refine(
      async (val) => val && val.length <= length,
      (val) => ({})
    );

export const GetSchema = z.object({
  count: CountSchema(50),
  offset: OffsetSchema(0),
});

export const LinkSchema = z.object({
  title: z.string(),
  url: z.string(),
  topic: OptionalStringLengthSchema(25),
  tags: OptionalStringLengthSchema(5),
  note: OptionalStringLengthSchema(200),
});

const TabGroupSchema = z.object({
  id: z.number(),
  title: OptionalStringLengthSchema(25),
  color: OptionalStringLengthSchema(15),
  collapsed: z.boolean(),
  links: z.array(LinkSchema),
});

const LinkBundleSchema = z.object({
  hostname: OptionalStringLengthSchema(25),
  links: z.array(LinkSchema),
});

export const SessionSchema = z.object({
  title: z.string(),
  tags: OptionalStringArrayLengthSchema(5),
  note: OptionalStringLengthSchema(200),
  miscLinks: z.array(LinkSchema).optional(),
  tabGroups: TabGroupSchema.optional(),
  linkBundles: LinkBundleSchema.optional(),
});

export const InboxSchema = z.object({
  itemId: z.string(),
  itemType: ItemTypeSchema,
  unread: z.boolean(),
});

export const PinSchema = z.object({
  itemId: z.string(),
  itemType: ItemTypeSchema,
});

export const GetPinSchema = z.object({
  itemType: ItemTypeSchema,
  count: CountSchema(50),
});

export const validateRequest = async (
  schema: ZodTypeAny,
  data: unknown,
  res: Response
) => {
  try {
    await schema.parseAsync(data);
  } catch (err) {
    console.log("validation error:\n", err);
    if (err instanceof ZodError) {
      res.status(400).send(err.errors.map((e) => e.message).join("\n"));
    }

    res.status(500).send(INTERNAL_SERVER_ERROR);
  }
};

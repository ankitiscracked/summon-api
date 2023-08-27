import { Request, Response } from "express";
import { string, z, ZodError, ZodTypeAny } from "zod";
import { LINK, LINKMIX, SESSION, TAG, TOPIC } from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";

const ItemTypeSchema = z
  .enum([LINK, SESSION, TAG, TOPIC, LINKMIX])
  .refine(async (val) => ({}));

const MediaTypeSchema = z
  .enum(["IMAGE", "VIDEO", "AUDIO"])
  .refine(async (val) => ({}));

const CountSchema = (count: number) =>
  z.string().refine(
    async (val) => parseInt(val) <= count,
    (val) => ({ message: `count can't be more than 50 😔. provided: ${val}` })
  );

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

const OffsetSchema = (offset: number) =>
  z.string().refine(
    async (val) => parseInt(val) >= offset,
    (val) => ({ message: `offset can't be less than 0 😅. provided: ${val}` })
  );

export const StringLengthSchema = (length: number) =>
  z.string().refine(
    async (val) => val && val.length <= length,
    (value) => ({})
  );

const StringArrayLengthSchema = (length: number) =>
  z
    .string()
    .array()
    .refine(
      async (val) => val && val.length <= length,
      (val) => ({})
    );

export const GetSchema = z.object({
  count: CountSchema(50),
  offset: OffsetSchema(0),
});

export const UrlSchema = z.object({
  url: z.string().url({ message: "Provided string is not a valid URL" }),
});

export const LinkSchema = z.object({
  title: z.string().optional(),
  url: z.string(),
  topic: StringLengthSchema(25).optional(),
  tags: StringArrayLengthSchema(5).optional(),
  note: StringLengthSchema(200).optional(),
  linkMixId: z.string().optional(),
  mediaType: MediaTypeSchema.optional(),
});

export const UpdateLinkSchema = z.object({
  id: z.string(),
  title: z.string(),
  topic: StringLengthSchema(25).optional(),
  tags: StringArrayLengthSchema(5).optional(),
});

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
  links: z.array(LinkSchema),
});

const LinkBundleSchema = z.object({
  hostname: StringLengthSchema(25),
  links: z.array(LinkSchema),
});

export const SessionSchema = z.object({
  title: z.string(),
  tags: StringArrayLengthSchema(5).optional(),
  note: StringLengthSchema(200).optional(),
  miscLinks: z.array(LinkSchema).optional(),
  tabGroups: z.array(TabGroupSchema).optional(),
  linkBundles: z.array(LinkBundleSchema).optional(),
});

export const InboxSchema = z.object({
  itemId: z.string(),
  itemType: ItemTypeSchema,
  unread: z.boolean(),
  userId: z.string(),
});

export const BulkInboxSchema = z.object({
  items: z.array(InboxSchema.omit({ userId: true })),
  userId: z.string(),
});

export const BulkInboxItemIdsSchema = z
  .array(
    z.string().min(10, { message: "Item id cannot be less than 10 characters" })
  )
  .nonempty({ message: "Inbox item ids cannot be empty" });

export const PinSchema = z.object({
  itemId: z.string(),
  itemType: ItemTypeSchema,
});

export const GetPinSchema = z.object({
  itemType: ItemTypeSchema,
  count: CountSchema(50),
});

export const UserPreferenceSchema = z.object({
  userId: z.string(),
  name: z.string().min(2, {
    message: "User prefereence name can't be less than 2 characters.",
  }),
  value: z.any(),
});

export const ActionTypeSchema = z.enum([
  "OPENED",
  "UPDATED",
  "DELETED",
  "INBOXED",
  "PINNED",
]);

export const AppComponentSchema = z.enum([
  "COMMAD_BAR",
  "ADVANCED_SEARCH",
  "RECENTS_TAB",
  "INBOX_TAB",
  "LINKS_TAB",
]);

export const ItemActionSchema = z.object({
  itemId: z.string(),
  itemType: ItemTypeSchema,
  actionType: ActionTypeSchema,
  appComponent: AppComponentSchema,
  userId: z.string(),
});

export const TimeRangeSchema = z.enum(["DAY", "WEEK", "MONTH", "YEAR"]);

export const ItemActionsQuerySchema = z.object({
  itemType: ItemTypeSchema,
  actionType: ActionTypeSchema,
  appComponent: AppComponentSchema.optional(),
  timeRange: TimeRangeSchema.optional(),
  timeRanges: z.array(TimeRangeSchema).optional(),
});

export const validateRequest = async (
  schema: ZodTypeAny,
  data: unknown,
  req: Request,
  res: Response
) => {
  try {
    await schema.parseAsync(data);
  } catch (err) {
    console.log("validation error:\n", err);
    if (err instanceof ZodError) {
      res.status(400).send({
        timestamp: Date.now(),
        path: req.originalUrl,
        errors: err.errors.map((e) => {
          if (e.code == "invalid_type") {
            return `${e.path} contains an invalid value: ${e.received}`;
          }
        }),
      });
    } else {
      res.status(500).send(INTERNAL_SERVER_ERROR);
    }
  }
};

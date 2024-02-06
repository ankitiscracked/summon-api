import { Request, Response } from "express";
import { ZodError, ZodTypeAny, z } from "zod";
import {
  IMAGE,
  INTERNAL_SERVER_ERROR,
  LINK,
  LINKMIX,
  LINKMIX_LINK,
  NOTE,
  SESSION,
  SNIPPET,
  STREAM_LINK,
  TAG,
  TOPIC,
} from "../utils/constants";

const ItemTypeSchema = z
  .enum([LINK, SESSION, TAG, TOPIC, LINKMIX, LINKMIX_LINK, STREAM_LINK])
  .refine(async (val) => ({}));

const StreamItemTypeSchema = z
  .enum([STREAM_LINK, IMAGE, NOTE, SNIPPET])
  .refine(async (val) => ({}));

const CountSchema = (count: number) =>
  z.string().refine(
    async (val) => parseInt(val) <= count,
    (val) => ({ message: `count can't be more than 50 😔. provided: ${val}` })
  );

const NoteSchema = z.object({
  chunks: z.string().array().optional(),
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
  note: NoteSchema.optional(),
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
  link: NonStandaloneLinKSchema.optional(),
  linkIds: z.string().array().nonempty().optional(),
  userId: z.string(),
});

export const UpdateLinkMixSchema = SaveLinkMixSchema.partial().extend({
  released: z.boolean().optional(),
});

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

export const validateRequest = async (
  schema: ZodTypeAny,
  data: unknown,
  req: Request,
  res: Response
) => {
  try {
    await schema.parseAsync(data);
  } catch (err) {
    console.log("Validation error:\n", err);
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

import { z } from "zod";
import { CountSchema, ItemTypeSchema } from "./commonSchema";

export const UserPreferenceSchema = z.object({
  userId: z.string(),
  name: z.string().min(2, {
    message: "User prefereence name can't be less than 2 characters.",
  }),
  value: z.any(),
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

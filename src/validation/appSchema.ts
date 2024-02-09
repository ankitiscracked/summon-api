import { z } from "zod";
import { ItemTypeSchema } from "./commonSchema";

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

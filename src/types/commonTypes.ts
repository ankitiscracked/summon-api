import { Session } from "inspector";
import { Stream } from "stream";
import { z } from "zod";

import { Conversation, ConversationFlavor } from "@grammyjs/conversations";
import { Context } from "grammy";
import { Message } from "grammy/types";
import {
  ActionTypeSchema,
  AppComponentSchema,
  ItemActionSchema,
  ItemActionsQuerySchema,
  TimeRangeSchema,
} from "../validation/appSchema";
import { LinkMix, LinkMixLink } from "./linkMixTypes";
import { Link } from "./linkTypes";
import {
  StreamImage,
  StreamLink,
  StreamNote,
  StreamSnippet,
} from "./streamTypes";
import { NestedLinkSchema } from "../validation/linkSchema";
import {
  IntegrationTypeSchema,
  NoteSchema,
  SearchParamsSchema,
} from "../validation/commonSchema";

export interface ItemAction extends z.infer<typeof ItemActionSchema> {
  createdOn: number;
}

export type ActionType = z.infer<typeof ActionTypeSchema>;

export type AppComponent = z.infer<typeof AppComponentSchema>;

export type TimeRange = z.infer<typeof TimeRangeSchema>;

export type ItemActionsQuery = z.infer<typeof ItemActionsQuerySchema>;

export type ItemType =
  | "LINK"
  | "SESSION"
  | "TAG"
  | "TOPIC"
  | "LINKMIX"
  | "LINKMIX_LINK"
  | "STREAM_LINK";

export type FilterType = "Tag" | "Topic" | "Publisher" | "Author";

export type ColoredTag = {
  name: string;
  bgColor: string;
  fgColor: string;
};

export type NotePayload = z.infer<typeof NoteSchema>;
export interface Topic {
  topicId?: string;
  title: string;
  createdOn: number;
  lastOpenedOn: number;
  itemType: ItemType;
  itemsCount: number;
  userId: string;
  bgColor: string;
  fgColor: string;
}

export interface Tag {
  tagId?: string;
  title: string;
  createdOn: number;
  lastOpenedOn: number;
  itemType: ItemType;
  itemsCount: number;
  userId: string;
  bgColor: string;
  fgColor: string;
}

export interface PinItem {
  itemId: string;
  pinnedOn?: number;
  itemType: ItemType;
  item?: Link | Session;
  userId: string;
}

export interface DeletePinItem {
  pinId: string;
  type: ItemType;
  userId: string;
}

type FilterValue = {
  title: string;
};

export interface Filter {
  type: FilterType;
  value: FilterValue;
  count?: number;
}

export type Facet = {
  title: string;
  count: number;
};

export const fieldNameFilterTypeMap: Record<string, FilterType> = {
  tags: "Tag",
  topic: "Topic",
  "metadata.publisher": "Publisher",
  "metadata.author": "Author",
};

export type ResourceCreateListeners = {
  [event: string]: ((data: any) => void)[];
};

export type NestedResourceCreateListeners = {
  [event: string]: ((docId: string, data: any) => void)[];
};

export type SummonItems =
  | Link
  | Session
  | Topic
  | Tag
  | LinkMix
  | Stream
  | LinkMixLink;

export type NestedSummonItems =
  | StreamImage
  | StreamSnippet
  | StreamNote
  | StreamLink
  | LinkMixLink;

export type SummonCollections =
  | "links"
  | "sessions"
  | "topics"
  | "tags"
  | "inbox"
  | "topicsByAlphabets"
  | "tagsByAlphabets"
  | "pins"
  | "userPreferences"
  | "itemActions"
  | "linkMixes"
  | "streams"
  | "waitlist"
  | "published_streams"
  | "published_linkmixes";

export type NestedSummonCollections =
  | "links"
  | "notes"
  | "images"
  | "snippets"
  | "tabGroups"
  | "linkBundles"
  | "miscLinks"
  | "photos";

export type NestedLink = z.infer<typeof NestedLinkSchema>;
interface SessionData {
  lastInlineMessageId: number;
  // ... more session data go here
}
export type SummonContext = Context & ConversationFlavor;
export type SummonConversation = Conversation<SummonContext>;

export type RecentBotItem = Message.TextMessage & {
  itemType: "LINK" | "IMAGE" | "SNIPPET" | "NOTE";
  saveInto?: "STREAM" | "LINKMIX";
};
export interface SummonTelegramUser {
  telegramUserId: number;
  telegramUserHash: string;
  userId: string;
}

export interface GenericOption {
  id: string;
  label: string;
  value: string;
}

export type SearchParams = z.infer<typeof SearchParamsSchema>;

export type IntegrationType = z.infer<typeof IntegrationTypeSchema>;

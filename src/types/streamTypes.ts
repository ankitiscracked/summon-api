import { z } from "zod";

import {
  DeleteStreamItemsSchema,
  SaveStreamFromExistingItemsSchema,
  SaveStreamSchema,
  SeletectStreamItemSchema,
  StreamImageSchema,
  StreamItemTypeSchema,
  StreamNoteSchema,
  StreamPhotoSchema,
  StreamSchema,
  StreamSnippetSchema,
  UpdateNoteSchema,
  UpdateStreamFromExistingItemsSchema,
  UpdateStreamSchema,
} from "../validation/streamSchema";
import { Link } from "./linkTypes";
import { FieldValue } from "firebase-admin/firestore";

export type StreamPayload = z.infer<typeof StreamSchema>;
export type SaveStreamPayload = z.infer<typeof SaveStreamSchema>;
export type UpdateStreamPayload = z.infer<typeof UpdateStreamSchema>;
export type SaveStreamFromExistingItemsPaylaod = z.infer<
  typeof SaveStreamFromExistingItemsSchema
>;
export type UpdateStreamFromExistingItemsPaylaod = z.infer<
  typeof UpdateStreamFromExistingItemsSchema
>;

export interface Stream extends StreamPayload {
  id?: string;
  title?: string;
  description?: string;
  totalItems: number | FieldValue;
  createdOn: number;
  updatedOn?: number;
  publishedUuid?: string;
  bgColor: string;
  fgColor: string;
}
export interface StreamResult
  extends Omit<Stream, "linkIds" | "noteIds" | "userId"> {
  items: StreamItem[];
}

export type StreamItemType = z.infer<typeof StreamItemTypeSchema>;
export interface StreamItem {
  id?: string;
  createdOn: number;
  type: StreamItemType;
}

export type StreamLink = Omit<
  Link,
  "title" | "topics" | "tags" | "userId" | "itemType"
> & {
  title?: string;
  itemType: StreamItemType;
};

export type StreamImage = z.infer<typeof StreamImageSchema> & {
  createdOn: number;
};

export type StreamSnippet = z.infer<typeof StreamSnippetSchema> & {
  createdOn: number;
};

export type StreamNote = z.infer<typeof StreamNoteSchema> & {
  createdOn: number;
  updatedOn: number;
  bgColor: string;
  fgColor: string;
};

export type StreamPhoto = z.infer<typeof StreamPhotoSchema> & {
  createdOn: number;
};

export type SelectedStreamItem = z.infer<typeof SeletectStreamItemSchema>;
export type DeleteStreamItemsPayload = z.infer<typeof DeleteStreamItemsSchema>;
export type UpdateNotePayload = z.infer<typeof UpdateNoteSchema>;

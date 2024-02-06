import { z } from "zod";
import {
  UpdateStreamFromExistingItemsSchema,
  SaveStreamSchema,
  StreamImageSchema,
  StreamNoteSchema,
  StreamSchema,
  StreamSnippetSchema,
  UpdateStreamSchema,
  SaveStreamFromExistingItemsSchema,
} from "../validation/apiSchema";
import { Link } from "./linkTypes";
import { NotePayload } from "./commonTypes";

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
  description: string;
  totalItems: number;
  createdOn: number;
  updatedOn: number;
  publishedUuid?: string;
}
export interface StreamResult
  extends Omit<Stream, "linkIds" | "noteIds" | "userId"> {
  items: StreamItem[];
}

export type StreamItemType = "LINK" | "SNIPPET" | "IMAGE" | "NOTE";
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

export interface SelectedStreamItem {
  id: string;
  type: StreamItemType;
}

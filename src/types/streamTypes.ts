import { z } from "zod";
import {
  SaveStreamSchema,
  StreamImageSchema,
  StreamNoteSchema,
  StreamSchema,
  StreamSnippetSchema,
  UpdateStreamSchema,
} from "../validation/apiSchema";
import { Link } from "./linkTypes";

export type StreamPayload = z.infer<typeof StreamSchema>;
export type SaveStreamPayload = z.infer<typeof SaveStreamSchema>;
export type UpdateStreamPayload = z.infer<typeof UpdateStreamSchema>;

export interface Stream extends StreamPayload {
  id?: string;
  title?: string;
  createdOn: number;
  updatedOn: number;
}
export interface StreamResult
  extends Omit<Stream, "linkIds" | "noteIds" | "userId"> {
  items: StreamItem[];
}

export type StreamItemType = "LINK" | "SNIPPET" | "IMAGE" | "NOTE";
export interface StreamItem {
  createdOn: number;
  type: StreamItemType;
}

export interface StreamLink
  extends Omit<
    Link,
    "title" | "openCount" | "updatedOn" | "userId" | "topics" | "tags"
  > {
  title?: string;
}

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

import { Link } from "./linkTypes";

export interface Note {
  chunks: string[];
  createdOn: number;
  updatedOn: number;
}

export interface Snippet {
  chunks: string[];
  note: Note;
  createdOn: number;
  sourceUrl: string;
}

export interface Image {
  url: string;
  sourceUrl: string;
  note: Note;
  createdOn: number;
}

export interface StreamPayload {
  link?: Pick<Link, "title" | "url" | "note" | "createdOn">;
  image?: Image;
  snippet?: Snippet;
  note?: Note;
  linkIds?: string[];
  noteIds?: string[];
  userId: string;
}
export interface SaveStreamPayload extends StreamPayload {
  title: string;
}

export interface UpdateStreamPayload extends StreamPayload {
  streamId: string;
}

export interface Stream extends StreamPayload {
  id?: string;
  title?: string;
  linkIds?: string[];
  noteIds?: string[];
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

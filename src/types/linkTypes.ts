import { z } from "zod";
import { ColoredTag, ItemType } from "./commonTypes";
import { LinkSchema, UpdateLinkSchema } from "../validation/apiSchema";

export interface LinkPayload extends z.infer<typeof LinkSchema> {
  userId: string;
}

export interface UpdateLinkPayload extends z.infer<typeof UpdateLinkSchema> {
  userId: string;
}

export interface LinkMetadata {
  author?: string;
  data?: string;
  description?: string;
  image?: string;
  logo?: string;
  publisher?: string;
  video?: string;
  audio?: string;
  lang?: string;
  title?: string;
}

export type Link = Omit<z.infer<typeof LinkSchema>, "topic" | "tags"> & {
  id?: string;
  openCount: number;
  sharedCount?: number;
  createdOn: number;
  updatedOn?: number;
  lastOpenedOn: number;
  itemType: ItemType;
  metadata?: LinkMetadata;
  userId: string;
  topic?: ColoredTag;
  tags?: ColoredTag[];
  tagTitles?: string[];
  linkMixId?: string;
};

export interface CopiedLinkIds {
  createdOn: number;
  linkIds: string[];
}

export interface CopiedLinks {
  createdOn: number;
  links: Link[];
}

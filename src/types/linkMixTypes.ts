import {
  SaveLinkMixSchema,
  UpdateLinkMixSchema,
} from "../validation/apiSchema";
import { ItemType } from "./commonTypes";
import { Link } from "./linkTypes";
import { z } from "zod";

export type SaveLinkMixPayload = z.infer<typeof SaveLinkMixSchema>;

export type UpdateLinkMixPayload = z.infer<typeof UpdateLinkMixSchema>;
export interface LinkMix extends SaveLinkMixPayload {
  id?: string;
  links?: LinkMixLink[];
  published: boolean;
  publishedOn?: number;
  views: number;
  hearts: number;
  bgColor: string;
  fgColor: string;
  itemType: ItemType;
  createdOn: number;
  updatedOn?: number;
  userId: string;
  totalLinks?: number;
  publishedUuid?: string;
}

export interface LinkMixLink
  extends Omit<Link, "title" | "userId" | "topics" | "tags"> {
  title?: string;
}
export interface MigrateLinksPayload {
  title?: string;
  description?: string;
  sourceLinkMixId: string;
  linkIds: string[];
  userId: string;
}

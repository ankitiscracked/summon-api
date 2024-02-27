import { z } from "zod";
import {
  MigrateLinksSchema,
  SaveLinkMixSchema,
  UpdateLinkMixSchema,
} from "../validation/linkmixSchema";
import { ItemType } from "./commonTypes";
import { Link } from "./linkTypes";
import { FieldValue } from "firebase-admin/firestore";

export type SaveLinkMixPayload = z.infer<typeof SaveLinkMixSchema>;

export type UpdateLinkMixPayload = z.infer<typeof UpdateLinkMixSchema>;
export interface LinkMix extends SaveLinkMixPayload {
  id?: string;
  links?: LinkMixLink[];
  published: boolean;
  publishedOn?: number;
  bgColor: string;
  fgColor: string;
  itemType: ItemType;
  createdOn: number;
  updatedOn?: number;
  userId: string;
  totalLinks?: FieldValue | number;
  publishedUuid?: string;
}

export interface LinkMixLink
  extends Omit<Link, "title" | "userId" | "topics" | "tags"> {
  title?: string;
}
export type MigrateLinksPayload = z.infer<typeof MigrateLinksSchema>;

import { z } from "zod";
import {
  SessionSchema,
  TabGroupSchema,
  UpdateSessionSchema,
} from "../validation/apiSchema";
import { Link } from "./linkTypes";
import { ColoredTag, ItemType } from "./commonTypes";

export interface TabGroup extends z.infer<typeof TabGroupSchema> {
  createdOn: number;
  lastOpenedOn: number;
}

export interface SessionLinkBundle {
  identifier: string;
  hostname: string;
  links: Link[];
  createdOn: number;
  lastOpenedOn: number;
}

export interface UpdateSessionPayload
  extends z.infer<typeof UpdateSessionSchema> {
  userId: string;
}

export interface SessionPaylaod extends z.infer<typeof SessionSchema> {
  userId: string;
}

export type Session = Omit<z.infer<typeof SessionSchema>, "tags"> & {
  id?: string;
  createdOn: number;
  lastOpenedOn: number;
  openCount: number;
  itemType: ItemType;
  userId: string;
  tags?: ColoredTag[];
  bgColor: string;
  fgColor: string;
  tagTitles?: string[];
};

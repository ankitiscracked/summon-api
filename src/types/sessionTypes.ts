import { z } from "zod";

import {
  SessionSchema,
  TabGroupSchema,
  UpdateSessionSchema,
} from "../validation/sessionSchema";
import { ColoredTag, ItemType } from "./commonTypes";
import { LinkMetadata } from "./linkTypes";

export interface TabGroup extends z.infer<typeof TabGroupSchema> {
  docId: string;
  createdOn: number;
  lastOpenedOn: number;
}

export interface LinkBundle {
  docId: string;
  identifier: string;
  hostname: string;
  links: SessionLink[];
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
};

export interface SessionLink {
  id?: string;
  index: number;
  muted: boolean;
  title: string;
  url: string;
  metadata?: LinkMetadata;
}

export interface PagedSessions {
  sessions: Session[];
  nextPage: number | null;
}

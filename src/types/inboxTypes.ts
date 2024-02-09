import { Session } from "inspector";
import { Link } from "./linkTypes";
import { z } from "zod";
import { InboxSchema } from "../validation/userSchema";

export type InboxPayload = z.infer<typeof InboxSchema>;

export interface InboxItem extends z.infer<typeof InboxSchema> {
  addedOn: number;
  remindOn?: number;
  item?: Link | Session;
}

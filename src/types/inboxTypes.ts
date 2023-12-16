import { Session } from "inspector";
import { InboxSchema } from "../validation/apiSchema";
import { Link } from "./linkTypes";
import { z } from "zod";

export type InboxPayload = z.infer<typeof InboxSchema>;

export interface InboxItem extends z.infer<typeof InboxSchema> {
  addedOn: number;
  remindOn?: number;
  item?: Link | Session;
}

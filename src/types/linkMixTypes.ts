import { ItemType } from "./commonTypes";
import { Link } from "./linkTypes";

export interface LinkMixPayload {
  title: string;
  description: string;
  linkIds: string[];
}

export interface LinkMixUpdataPayload {
  linkMixId: string;
  released?: boolean;
}
export interface LinkMix extends LinkMixPayload {
  id?: string;
  links?: Link[];
  createdOn: number;
  updatedOn?: number;
  releasedOn?: number;
  views: number;
  hearts: number;
  bgColor: string;
  fgColor: string;
  itemType: ItemType;
}

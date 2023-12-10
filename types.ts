import { z } from "zod";
import {
  ActionTypeSchema,
  AppComponentSchema,
  InboxSchema,
  ItemActionSchema,
  ItemActionsQuerySchema,
  LinkSchema,
  SessionSchema,
  TabGroupSchema,
  TimeRangeSchema,
  UpdateLinkSchema,
  UpdateSessionSchema,
  UserPreferenceSchema,
} from "./src/validation/validation";

export type ItemType = "LINK" | "SESSION" | "TAG" | "TOPIC" | "LINKMIX";
export type FilterType = "Tag" | "Topic" | "Publisher" | "Author";

export type ColoredTag = {
  name: string;
  bgColor: string;
  fgColor: string;
};

export interface LinkPayload extends z.infer<typeof LinkSchema> {
  userId: string;
}

export interface UpdateLinkPayload extends z.infer<typeof UpdateLinkSchema> {
  userId: string;
}

export interface UpdateSessionPayload
  extends z.infer<typeof UpdateSessionSchema> {
  userId: string;
}

export interface SessionPaylaod extends z.infer<typeof SessionSchema> {
  userId: string;
}

export interface NotePayload {
  chunks: string[];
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

export interface Topic {
  topicId?: string;
  title: string;
  createdOn: number;
  lastOpenedOn: number;
  itemType: ItemType;
  itemsCount: number;
  userId: string;
  bgColor: string;
  fgColor: string;
}

export interface Tag {
  tagId?: string;
  title: string;
  createdOn: number;
  lastOpenedOn: number;
  itemType: ItemType;
  itemsCount: number;
  userId: string;
  bgColor: string;
  fgColor: string;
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

export interface Project {
  projectId: string;
  title: string;
  taskType: string;
  createdOn: number;
  lastOpenedOn: number;
}

export interface Task {
  taskId: string;
  title: string;
  createdOn: number;
  lastOpenedOn: number;
  scheduledOn: number;
}



  expirynumber: string;
}

export interface User {
  firstName: string;
  lastName: string;
  emailId: string;
  createdOn: number;
  lastLoggedInOn: number;

}

export interface SearchPayload {
  searchString: string;
  collection: string;
  collections: string[];
  filters: string[];
  secondaryFilters: string[];
  linksInCollectionSearch: boolean;
}

export interface SearchResult {
  links?: Link[];
  sessions?: Session[];
  projects?: Project[];
}

export interface QueryResult {
  data: any;
  errorMessage: string;
  errorCode: number;
  successCode: number;
  confirmationMessage: string;
  nextPage?: number | null;
}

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

export interface ProjectPayload {
  projectId?: string;
  title: string;
  taskType?: string;
  tag?: string;
  tabGroupLinks?: Link[];
  linkBundleLinks?: Link[];
}

export interface FetchParams {
  count: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  collection: string;
  ids?: string[];
  userId: string;
}

export type InboxPayload = z.infer<typeof InboxSchema>;

export interface InboxItem extends z.infer<typeof InboxSchema> {
  addedOn: number;
  remindOn?: number;
  item?: Link | Session;
}

export interface PinItem {
  itemId: string;
  pinnedOn?: number;
  itemType: ItemType;
  item?: Link | Session;
  userId: string;
}

export interface DeletePinItem {
  pinId: string;
  type: ItemType;
  userId: string;
}

export interface LinkBundle {
  id?: string;
  title: string;
  description: string;
  linkIds: string[];
}

export interface DataSource {
  id: string;
  serviceName: string;
  integratedOn: string;



}

export interface DataSourcePayload {
  serviceName: string;


}

export interface FuzzyMultiSearchResult {
  links?: Link[];
  sessions?: Session[];
  topics?: Topic[];
  tags?: Tag[];
}

export type Facet = {
  title: string;
  count: number;
};

export type FilterMetadata = {
  relatedTags?: Filter[];
  relatedTopics?: Filter[];
  relatedPublishers?: Filter[];
  relatedAuthors?: Filter[];
};

export interface MultiSearchResult {
  data: Array<Link | Session>;
  filterMetadata: FilterMetadata;
}

type FilterValue = {
  title: string;
};

export interface Filter {
  type: FilterType;
  value: FilterValue;
  count?: number;
}

export type ResourceCreateListeners = {
  [event: string]: ((data: any) => void)[];
};

export const fieldNameFilterTypeMap: Record<string, FilterType> = {
  tags: "Tag",
  topic: "Topic",
  "metadata.publisher": "Publisher",
  "metadata.author": "Author",
};

export type UserPreferencePayload = z.infer<typeof UserPreferenceSchema>;

export interface ItemAction extends z.infer<typeof ItemActionSchema> {
  createdOn: number;
}

export type ActionType = z.infer<typeof ActionTypeSchema>;

export type AppComponent = z.infer<typeof AppComponentSchema>;

export type TimeRange = z.infer<typeof TimeRangeSchema>;

export type ItemActionsQuery = z.infer<typeof ItemActionsQuerySchema>;

export interface CopiedLinkIds {
  createdOn: number;
  linkIds: string[];
}

export interface CopiedLinks {
  createdOn: number;
  links: Link[];
}

export interface ApiErrorResponse {
  timestamp: number;
  path: string;
  errors: string[];
}

export interface LinkMixPayload {
  title: string;
  description: string;
  linkIds: string[];
  released: boolean;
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

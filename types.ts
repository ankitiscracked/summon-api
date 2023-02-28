type ItemType = "LINK" | "SESSION" | "TAG" | "TOPIC";

export interface Link {
  title: string;
  url: string;
  openCount: number;
  sharedCount?: number;
  createdOn: number;
  lastOpenedOn: number;
  tag?: string;
  topic?: string;
  itemType: ItemType;
}

export interface TopicLink extends Link {
  topic?: string;
}

export interface TabGroupSessionLink extends Link {
  tabGroupId: string;
  tabGroupTitle: string;
}

export interface LinkBundleSessionLink extends Link {
  linkBundleId?: string;
  linkBundleTitle?: string;
  domainUrl: string;
}

export interface ProjectLink extends Link {
  projectTitle: string;
  projectId: string;
  groupId: string;
  linkBundleId: string;
}

export interface Topic {
  topicId?: string;
  title: string;
  createdOn: number;
  lastOpenedOn: number;
  itemType: ItemType;
  itemsCount: number;
}

export interface Tag {
  tagId?: string;
  title: string;
  createdOn: number;
  lastOpenedOn: number;
  itemType: ItemType;
  itemsCount: number;
}

export interface Session {
  sessionId?: string;
  title: string;
  tag?: string;
  tabGroups?: TabGroup[];
  linkBundles?: SessionLinkBundle[];
  miscLinks?: Link[];
  createdOn: number;
  lastOpenedOn: number;
  openCount: number;
  itemType: ItemType;
}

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
}

export interface StandaloneLinkPayload {
  title: string;
  url: string;
  topic?: string;
  tag?: string;
  openCount: number;
  lastOpenedOn: number;
}

export interface TabGroup {
  id: string;
  title: string;
  color: string;
  collapsed: boolean;
  links?: TabGroupSessionLink[];
  createdOn: number;
  lastOpenedOn: number;
}

export interface SessionLinkBundle {
  identifier: string;
  hostname: string;
  links: LinkBundleSessionLink[];
  createdOn: number;
  lastOpenedOn: number;
}

export interface SessionPaylaod {
  sessionId?: string;
  title: string;
  tag?: string;
  tabGroups?: TabGroup[];
  linkBundles?: SessionLinkBundle[];
  miscLinks?: Link[];
}

export interface ProjectPayload {
  projectId?: string;
  title: string;
  taskType?: string;
  tag?: string;
  tabGroupLinks?: TabGroupSessionLink[];
  linkBundleLinks?: LinkBundleSessionLink[];
}

export interface FetchParams {
  count: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  collection: string;
  ids?: string[];
}

export interface InboxItem {
  itemId: string;
  addedOn: number;
  itemType: "LINK" | "SESSION";
  remindOn?: number;
  unread: boolean;
  item?: Link | Session;
}

export interface PinItem {
  itemId: string;
  pinnedOn?: number;
  itemType: "LINK" | "SESSION";
  item?: Link | Session;
}

export interface DeletePinItem {
  itemId: string;
  type: "LINK" | "SESSION";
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

export interface MultiSearchResult {
  data: Array<Link | Session>;
  relatedTopics?: Record<string, number>;
  relatedTags?: Record<string, number>;
}

type FilterType = "Tag" | "Topic";

interface TagFilter {
  title: string;
}

interface TopicFilter {
  title: string;
}

export interface Filter {
  type: FilterType;
  value: TagFilter | TopicFilter;
}

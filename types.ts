export interface Link {
  title: string;
  url: string;
  openCount?: number;
  sharedCount?: number;
  savedOn: Date;
  lastOpenedOn?: Date;
  tag: string;
}

export interface TopicLink extends Link {
  topic: string;
  subTopic: string;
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
  topicId: string;
  title: string;
  subTopic: string;
  createdOn: Date;
  lastOpenedOn: Date;
}

export interface Session {
  sessionId: string;
  sessionTitle: string;
  createdOn: Date;
  lastOpenedOn: Date;
}

export interface Project {
  projectId: string;
  title: string;
  taskType: string;
  createdOn: Date;
  lastOpenedOn: Date;
}

export interface Task {
  taskId: string;
  title: string;
  createdOn: Date;
  lastOpenedOn: Date;
  scheduledOn: Date;
}



  expiryDate: string;
}

export interface User {
  firstName: string;
  lastName: string;
  emailId: string;
  createdOn: Date;
  lastLoggedInOn: Date;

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

export interface StandaloneLinkPayload {
  title: string;
  url: string;
  topic?: string;
  subTopic?: string;
  sessionId?: string;
  sessionTitle?: string;
  projectId?: string;
  projectTitle?: string;
  taskType?: string;
  tag?: string;
}

export interface SessionPaylaod {
  sessionId?: string;
  title: string;
  tag?: string;
  tabGroupLinks?: TabGroupSessionLink[];
  linkBundleLinks?: LinkBundleSessionLink[];
}

export interface ProjectPayload {
  projectId?: string;
  title: string;
  taskType?: string;
  tag?: string;
  tabGroupLinks?: TabGroupSessionLink[];
  linkBundleLinks?: LinkBundleSessionLink[];
}

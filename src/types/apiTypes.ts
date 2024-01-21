import { Filter, Tag, Topic } from "./commonTypes";
import { Link } from "./linkTypes";
import { Session } from "./sessionTypes";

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
}

export interface QueryResult {
  data: any;
  errorMessage: string;
  errorCode: number;
  successCode: number;
  confirmationMessage: string;
  nextPage?: number | null;
}

export interface FuzzyMultiSearchResult {
  links?: Link[];
  sessions?: Session[];
  topics?: Topic[];
  tags?: Tag[];
}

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

export interface FetchParams {
  offset: number;
  count: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  collection: string;
  ids?: string[];
  userId: string;
}

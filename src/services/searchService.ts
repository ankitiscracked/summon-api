import { SearchParams } from "typesense/lib/Typesense/Documents";
import { MultiSearchResponse } from "typesense/lib/Typesense/MultiSearch";
import { getTypesenseClient } from "../search/typesense";
import {
  Link,
  Session,
  Project,
  SearchPayload,
  SearchResult,
} from "../../types";
import { type } from "os";

const typesenseClient = getTypesenseClient();

class Result implements SearchResult {
  links: Link[];
  sessions: Session[];
  projects: Project[];
  errorMessage?: string;
}

const prepareTypesenseSearchParams = (
  searchPayload: SearchPayload
): SearchParams => {
  return { q: "", query_by: "" };
};

export const getFuzzySearchResults = async (
  searchString: string
): Promise<Result> => {
  // todo: search through all the collections

  let searchRequests = {
    searches: [
      {
        collection: "links",
        q: searchString,
        query_by: "title, url, tag",
      },
      {
        collection: "sessions",
        q: searchString,
        query_by: "title, tag",
      },
      {
        collection: "projects",
        q: searchString,
        query_by: "title, taskType, tag",
      },
    ],
  };

  const result = new Result();

  try {
    const response: MultiSearchResponse =
      await typesenseClient.multiSearch.perform(searchRequests);
    const results = response.results;
    if (results) {
      if (results[0]) {
        result.links = results[0].hits?.map((hit) => hit.document) as Link[];
      }

      if (results[1]) {
        result.sessions = results[0].hits?.map(
          (hit) => hit.document
        ) as Session[];
      }

      if (results[2]) {
        result.projects = results[0].hits?.map(
          (hit) => hit.document
        ) as Project[];
      }
    }
  } catch (err) {
    // todo: integrate pino.js logger
    console.log("error while fuzzy search: ", err);
  }

  return result;
};

export const getSearchResults = (
  searchPayload: SearchPayload
): SearchResult => {
  return {};
};

export const getLinksForTopics = async (topics: string[]) => {
  let result;
  const searchParams = {
    q: "*",
    query_by: "topic",
    filter_by: `topic:[${topics.join(",")}]`,
    group_by: "topic",
    group_limit: 10,
  };

  const response = await typesenseClient
    .collections("links")
    .documents()
    .search(searchParams);
  const groupedHits = response.grouped_hits;
  if (groupedHits) {
    result = groupedHits.map((groupedHit) => ({
      title: groupedHit.group_key[0],
      links: groupedHit.hits.map((hit) => hit.document),
    }));
  }
  return result;
};

export const getDocumentsForTags = async (tags: string[]) => {
  const searchRequests = {
    searches: [
      {
        collection: "links",
        q: "*",
        query_by: "tag",
        filter_by: `tag:[${tags.join(",")}]`,
        group_by: "tag",
        group_limit: 5,
      },
      {
        collection: "sessions",
        q: "*",
        query_by: "tag",
        filter_by: `tag:[${tags.join(",")}]`,
        group_by: "tag",
        group_limit: 5,
      },
    ],
  };

  const response = await typesenseClient.multiSearch.perform(searchRequests);
  const linkGroupedHits = response.results[0].grouped_hits;
  const linkTagMap =
    linkGroupedHits?.reduce((acc, obj) => {
      return {
        ...acc,
        [obj.group_key[0]]: obj.hits.map((hit) => hit.document),
      };
    }, {}) ?? {};

  const sessionGroupedHits = response.results[1].grouped_hits;
  const sessionTagsMap =
    sessionGroupedHits?.reduce((acc, obj) => {
      return {
        ...acc,
        [obj.group_key[0]]: obj.hits.map((hit) => hit.document),
      };
    }, {}) ?? {};
  const result = tags.map(
    (tag) =>
      ({
        title: tag,
        links: linkTagMap[tag] ?? [],
        sessions: sessionTagsMap[tag] ?? [],
      } ?? [])
  );
  return result;
};

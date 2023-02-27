import { SearchClient } from "typesense";
import { SearchParams } from "typesense/lib/Typesense/Documents";
import { MultiSearchResponse } from "typesense/lib/Typesense/MultiSearch";
import {
  Link,
  MultiSearchResult,
  Project,
  QueryResult,
  SearchPayload,
  SearchResult,
  Session,
  Tag,
  Topic,
} from "../../types";
import { logger } from "../logger";
import { getTypesenseClient } from "../search/typesense";
import { fuzzyMultiSearchParams } from "../utils/fuzzySearchUtils";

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
): Promise<QueryResult> => {
  const result = <QueryResult>{};
  const multiSearchResult = <MultiSearchResult>{};

  try {
    const response: MultiSearchResponse =
      await typesenseClient.multiSearch.perform(
        fuzzyMultiSearchParams(searchString)
      );
    const results = response.results;
    if (results) {
      if (results[0]) {
        multiSearchResult.links = results[0].hits?.map((hit) =>
          Object.assign({}, hit.document, { itemType: "LINK" })
        ) as Link[];
      }

      if (results[1]) {
        multiSearchResult.sessions = results[1].hits?.map((hit) =>
          Object.assign({}, hit.document, { itemType: "SESSION" })
        ) as Session[];
      }

      if (results[2]) {
        multiSearchResult.topics = results[2].hits?.map((hit) =>
          Object.assign({}, hit.document, { itemType: "TOPIC" })
        ) as Topic[];
      }

      if (results[3]) {
        multiSearchResult.tags = results[3].hits?.map((hit) =>
          Object.assign({}, hit.document, { itemType: "TAG" })
        ) as Tag[];
      }

      result.data = multiSearchResult;
      result.successCode = 200;
    }
  } catch (err) {
    const errorMessage = `Internal error occurred while doing fuzzy search for search text: ${searchString}`;
    logger.error(err, errorMessage);
    result.errorMessage = errorMessage;
    result.errorCode = 500;
  }

  return result;
};

export const getSearchResults = async (tag: string) => {
  const result = <QueryResult>{};

  let searchRequests = {
    searches: [
      {
        collection: "links",
        q: tag,
        query_by: "tag",
      },
      {
        collection: "sessions",
        q: tag,
        query_by: "tag",
      },
    ],
  };

  try {
    const response = await typesenseClient.multiSearch.perform(searchRequests);
    if (response.results) {
      result.data = response.results
        .map((result) => result.hits?.map((hit) => hit.document))
        .flat();
      result.successCode = 200;
    }
  } catch (error) {
    console.log("error occured while performing advanced search");
    result.errorCode = 500;
    result.errorMessage = "error occured while performing advanced search";
  }

  return result;
};

export const getLinksForTopics = async (topics: string[]) => {
  let result = <QueryResult>{};

  const searchParams = {
    q: "*",
    query_by: "topic",
    filter_by: `topic:[${topics.join(",")}]`,
    group_by: "topic",
    group_limit: 10,
  };

  try {
    const response = await typesenseClient
      .collections("links")
      .documents()
      .search(searchParams);
    const groupedHits = response.grouped_hits;
    if (groupedHits) {
      result.data = groupedHits.map((groupedHit) => ({
        title: groupedHit.group_key[0],
        links: groupedHit.hits.map((hit) => hit.document),
      }));
    }
  } catch (error) {
    result.errorMessage = "Internal server occured";
    result.errorCode = 500;
  }

  return result;
};

export const getDocumentsForTags = async (tags: string[]) => {
  let result = <QueryResult>{};

  const searchRequests = getSearchRequests(tags);

  try {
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

    result.data = tags.map(
      (tag) =>
        ({
          title: tag,
          links: linkTagMap[tag] ?? [],
          sessions: sessionTagsMap[tag] ?? [],
        } ?? [])
    );
  } catch (error) {
    result.errorCode = 500;
    result.errorMessage = "Internal server occured";
  }

  return result;
};

function getSearchRequests(tags: string[]) {
  return {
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
}

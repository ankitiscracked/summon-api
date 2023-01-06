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

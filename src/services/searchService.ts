import {
  SearchParams,
  SearchResponse,
} from "typesense/lib/Typesense/Documents";
import { MultiSearchResponse } from "typesense/lib/Typesense/MultiSearch";

import { db } from "../database/firebase";
import { logger } from "../logger";
import { getTypesenseClient } from "../search/typesense";
import {
  LINK,
  LINK_COLLECTION,
  SESSION,
  SESSION_COLLECTION,
  TAG,
  TOPIC,
} from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import {
  fuzzyMultiSearchParams,
  multiSearchParams,
} from "../utils/searchUtils";
import { Link } from "../types/linkTypes";
import {
  FilterMetadata,
  FuzzyMultiSearchResult,
  MultiSearchResult,
  QueryResult,
  SearchPayload,
  SearchResult,
} from "../types/apiTypes";
import {
  Filter,
  FilterType,
  Tag,
  Topic,
  fieldNameFilterTypeMap,
} from "../types/commonTypes";
import { Session } from "../types/sessionTypes";

const typesenseClient = getTypesenseClient();

class Result implements SearchResult {
  links: Link[];
  sessions: Session[];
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
  const multiSearchResult = <FuzzyMultiSearchResult>{};

  try {
    const response: MultiSearchResponse =
      await typesenseClient.multiSearch.perform(
        fuzzyMultiSearchParams(searchString)
      );
    const results = response.results;
    if (results) {
      multiSearchResult.links = results[0]?.hits?.map((hit) =>
        Object.assign({}, hit.document, { itemType: LINK })
      ) as Link[];

      multiSearchResult.sessions = results[1]?.hits?.map((hit) =>
        Object.assign({}, hit.document, { itemType: SESSION })
      ) as Session[];

      multiSearchResult.topics = results[2]?.hits?.map((hit) =>
        Object.assign({}, hit.document, { itemType: TAG })
      ) as Tag[];

      multiSearchResult.tags = results[3]?.hits?.map((hit) =>
        Object.assign({}, hit.document, { itemType: TOPIC })
      ) as Topic[];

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

const getFilters = (filters: Filter[], type: FilterType) => {
  return filters.filter((f) => f.type === type).map((f) => f.value.title);
};

const getRelatedFilters = (
  result: SearchResponse<{}>,
  field: string,
  appliedFilters: string[]
) => {
  return result?.facet_counts
    ?.find((facet) => facet.field_name == field)
    ?.counts.map((count) => ({
      type: fieldNameFilterTypeMap[field],
      value: { title: count.value },
      count: count.count,
    }))
    .filter((f) => !appliedFilters.includes(f.value.title))
    .sort((a, b) => (a.count > b.count ? -1 : 1));
};

export const getSimpleSearchResults = async (filters: Filter[]) => {
  const result = <QueryResult>{};

  try {
    if (filters[0].type === "Topic") {
      const topic = filters[0].value.title;

      const snapshot = await db
        .collection(LINK_COLLECTION)
        .where("topic.name", "==", topic)
        .get();

      result.data = snapshot.empty
        ? []
        : snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Link));
    } else if (filters[0].type === "Tag") {
      const tag = filters[0].value.title;

      console.log("tag received: ", tag);

      const snapshots = await Promise.all([
        db
          .collection(LINK_COLLECTION)
          .where("tagTitles", "array-contains", tag)
          .get(),
        db
          .collection(SESSION_COLLECTION)
          .where("tagtitles", "array-contains", tag)
          .get(),
      ]);

      const links = snapshots[0].empty
        ? []
        : snapshots[0].docs.map(
            (doc) => ({ id: doc.id, ...doc.data() } as Link)
          );

      const sessions = snapshots[1].empty
        ? []
        : snapshots[0].docs.map(
            (doc) => ({ id: doc.id, ...doc.data() } as Link)
          );

      result.data = [...links, ...sessions];
    }
    result.successCode = 200;
  } catch (err) {
    logger.error(
      err,
      "Error occured while searching by topic or tags",
      filters
    );
    result.errorCode = 500;
    result.errorMessage = "Error occured while searching by topic or tags";
  }

  return result;
};

export const getSearchResults = async (filters: Filter[]) => {
  const topicFilters = getFilters(filters, "Topic");
  const tagFilters = getFilters(filters, "Tag");
  const publisherFilters = getFilters(filters, "Publisher");
  const authorFilters = getFilters(filters, "Author");

  const result = <QueryResult>{};
  const multiSearchResult = <MultiSearchResult>{};
  const msp = multiSearchParams(filters);

  try {
    const response = await typesenseClient.multiSearch.perform(msp);
    const results = response.results;

    if (results) {
      multiSearchResult.data = response.results
        .map((result, index) =>
          result?.hits?.map(
            (hit) =>
              Object.assign(hit.document, {
                itemType: index === 0 ? LINK : SESSION,
              }) as any
          )
        )
        .flat()
        .filter(Boolean);

      const filterMetadata = <FilterMetadata>{};

      if (results[0]) {
        filterMetadata.relatedTopics = getRelatedFilters(
          results[0],
          "topic",
          topicFilters
        );

        filterMetadata.relatedPublishers = getRelatedFilters(
          results[0],
          "metadata.publisher",
          publisherFilters
        );

        filterMetadata.relatedAuthors = getRelatedFilters(
          results[0],
          "metadata.author",
          authorFilters
        );
      }

      const linkRelatedTags = getRelatedFilters(
        results[0],
        "tags",
        tagFilters
      ) as Filter[];
      const sessionRelatedTags = getRelatedFilters(
        results[1],
        "tags",
        tagFilters
      ) as Filter[];

      filterMetadata.relatedTags = linkRelatedTags
        ?.concat(sessionRelatedTags)
        .filter(Boolean)
        .sort((a, b) => (a.count! > b.count! ? -1 : 1));

      multiSearchResult.filterMetadata = filterMetadata;
      result.data = multiSearchResult;
      result.successCode = 200;
    }
  } catch (error) {
    result.errorCode = 500;
    result.errorMessage = "Error occured while performing advanced search";
  }

  return result;
};

export const getLinksForTopics = async (topics: string[], userId: string) => {
  let result = <QueryResult>{};

  const searchParams = {
    q: "*",
    query_by: "topic",
    filter_by: `topic.name:[${topics.join(",")}]&&userId:=${userId}`,
    group_by: "topic.name",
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
    result.errorMessage = INTERNAL_SERVER_ERROR;
    result.errorCode = 500;
  }

  return result;
};

export const getDocumentsForTags = async (tags: string[], userId: string) => {
  let result = <QueryResult>{};
  const searchRequests = getSearchRequests(tags, userId);

  try {
    const response = await typesenseClient.multiSearch.perform(searchRequests);

    let links: Record<string, Link[]> = {};
    let sessions: Record<string, Session[]> = {};

    const linkGroupHits = response.results[0].grouped_hits;
    const sessionGroupHits = response.results[1].grouped_hits;

    if (linkGroupHits) {
      const taggedLinks = linkGroupHits
        .map((groupHit) => {
          return groupHit.group_key.map((key) => ({
            key: key,
            documents: groupHit.hits.map((hit) => hit.document as Link),
          }));
        })
        .flat();

      links = taggedLinks.reduce((acc, obj) => {
        const key = obj.key;
        const documents = acc[key] ?? ([] as Link[]);
        return { ...acc, [key]: [...documents, obj.documents] };
      }, {});
    }

    if (sessionGroupHits) {
      const taggedSessions = sessionGroupHits
        .map((groupHit) => {
          return groupHit.group_key.map((key) => ({
            key: key,
            documents: groupHit.hits.map((hit) => hit.document as Session),
          }));
        })
        .flat();

      sessions = taggedSessions.reduce((acc, obj) => {
        const key = obj.key;
        const documents = acc[key] ?? ([] as Session[]);
        return { ...acc, [key]: [...documents, obj.documents] };
      }, {});
    }

    result.data = tags.map((tag) => ({
      title: tag,
      links: links[tag] ?? [],
      sessions: sessions[tag] ?? [],
    }));
  } catch (error) {
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

function getSearchRequests(tags: string[], userId: string) {
  return {
    searches: [
      {
        collection: "links",
        q: "*",
        query_by: "tags",
        filter_by: `tags.name:[${tags.join(",")}]&&userId:=${userId}`,
        group_by: "tags.name",
        group_limit: 5,
      },
      {
        collection: "sessions",
        q: "*",
        query_by: "tags",
        filter_by: `tags.name:[${tags.join(",")}]&&userId:=${userId}`,
        group_by: "tags.name",
        group_limit: 5,
      },
    ],
  };
}

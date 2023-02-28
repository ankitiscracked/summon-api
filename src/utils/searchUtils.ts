import { Filter } from "../../types";

export const fuzzyMultiSearchParams = (searchString: string) => {
  return {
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
        collection: "tags",
        q: searchString,
        query_by: "title",
      },
      {
        collection: "topics",
        q: searchString,
        query_by: "title",
      },
    ],
  };
};

export const multiSearchParams = (filters: Filter[]) => {
  let tagFilters: string[] = [];
  let topicFilters: string[] = [];

  filters?.forEach((filter) => {
    if (filter.type == "Tag") {
      tagFilters = [...tagFilters, filter.value.title];
    } else if (filter.type === "Topic") {
      topicFilters = [...topicFilters, filter.value.title];
    }
  });

  return {
    searches: [
      {
        collection: "links",
        q: "*",
        query_by: "tag, topic",
        filter_by: `${
          tagFilters.length ? `tag:[${tagFilters.join(",")}] || ` : ""
        } ${topicFilters.length ? `topic:[${topicFilters.join(",")}]` : ""}`,
      },
      {
        collection: "sessions",
        q: "*",
        query_by: "tag",
        filter_by: `tag:[${tagFilters.join(",")}]`,
      },
    ],
  };
};

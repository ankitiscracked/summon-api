import { SearchResponse } from "typesense/lib/Typesense/Documents";
import { MultiSearchRequestSchema } from "typesense/lib/Typesense/MultiSearch";
import { Filter } from "../types/commonTypes";

export const fuzzyMultiSearchParams = (searchString: string) => {
  return {
    searches: [
      {
        collection: "links",
        q: searchString,
        query_by:
          "title, url, metadata.description, metadata.author, metadata.publisher",
      },
      {
        collection: "sessions",
        q: searchString,
        query_by: "title",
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
  const filterParams = filters.map((f) => {
    switch (f.type) {
      case "Tag":
        return `tags:=${f.value.title}`;
      case "Topic":
        return `topic:=${f.value.title}`;
      case "Publisher":
        return `metadata.publisher:=${f.value.title}`;
      case "Author":
        return `metadata.author:=${f.value.title}`;
      default:
        throw new Error("Filter type is not supported");
    }
  });

  let searches: MultiSearchRequestSchema[] = [];
  searches = [
    ...searches,
    {
      collection: "links",
      q: "*",
      query_by: "tags, topic, metadata.publisher, metadata.author",
      filter_by: filterParams.join("&&"),
      facet_by: "tags, topic, metadata.publisher, metadata.author",
    },
  ];

  const nonTagFilters = filters.filter((f) => f.type !== "Tag");
  if (!(nonTagFilters.length > 0)) {
    const tagFilterParams = filters
      .filter((f) => f.type === "Tag")
      .map((f) => `tags:=${f.value.title}`);

    searches = [
      ...searches,
      {
        collection: "sessions",
        q: "*",
        query_by: "tags",
        filter_by: tagFilterParams.join("&&"),
        facet_by: "tags",
      },
    ];
  }

  return { searches: searches };
};

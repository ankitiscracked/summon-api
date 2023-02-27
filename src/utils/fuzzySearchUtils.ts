export const fuzzyMultiSearchParams = (searchString) => {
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

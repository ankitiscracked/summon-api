import { getObjects } from "../database/database";
import { getDocumentsForTags } from "./searchService";

export const getRecentTags = async (count: number) => {
  const recentTags = await getObjects({
    count: 10,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "tags",
  });

  if (recentTags.data) {
    recentTags.data = getDocumentsForTags(
      recentTags.data.map((tag) => tag.title)
    );
  } else {
    recentTags.errorMessage = "No tags exist.";
  }
  return recentTags;
};

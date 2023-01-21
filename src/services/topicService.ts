import { getObjects } from "../database/database";
import { getLinksForTopics } from "./searchService";

export const getRecentTopics = async (count: number) => {
  const topics = await getObjects({
    count: count,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "topics",
  });
  if (topics.data) {
    topics.data = await getLinksForTopics(
      topics.data.map((topic) => topic.title)
    );
  } else {
    topics.errorMessage = "No topics exist";
  }

  return topics;
};

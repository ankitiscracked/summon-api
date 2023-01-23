import { Topic } from "../../types";
import {
  getAllTopicsGroupedByAlphabets,
  getObjects,
} from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { getLinksForTopics } from "./searchService";

export const saveTopic = async (topic: Topic) => {
  try {
    await db.collection("topics").add(topic);
  } catch (error) {
    logger.error("Internal server error while saving the topic", topic);
  }
};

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

export const getAllTopicsByAlphabets = async () => {
  return getAllTopicsGroupedByAlphabets();
};

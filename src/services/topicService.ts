import { database } from "firebase-admin";
import { Timestamp } from "firebase-admin/firestore";
import { QueryResult, Topic } from "../../types";
import {
  getAllTopicsGroupedByAlphabets,
  getObjects,
} from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { populateError } from "../utils/routerUtils";
import { getLinksForTopics } from "./searchService";

export const saveTopic = async (topic: Topic) => {
  let result = <QueryResult>{};
  try {
    const topicRef = await db.collection("topics").add(topic);
    result.data = topicRef;
    console.log("Topic created successfully: ", topic);
  } catch (error) {
    logger.error("Internal server error while saving the topic", topic);
  }
  return result;
};

export const addTopicToAlphabetGroup = async (
  topicId: string,
  topicName: string
) => {
  try {
    const alphabet = topicName.charAt(0).toUpperCase();
    const alphabetRef = db.collection("topicsByAlphabets").doc(alphabet);
    const topicsRef = alphabetRef.collection("topics");
    const topicExistsQuery = topicsRef.where("title", "==", topicName);

    if (!(await alphabetRef.get()).exists) {
      await alphabetRef.set({ createdOn: Timestamp.now().toMillis() });
    } else if (!(await topicExistsQuery.get()).empty) {
      return;
    }

    await topicsRef.add({ id: topicId, title: topicName });
  } catch (error) {
    logger.error("Error occured while adding topic to alphabet group", topicId);
  }
};

export const getRecentTopics = async (count: number) => {
  let result = <QueryResult>{};

  const topics = await getObjects({
    count: count,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "topics",
  });

  if (topics.data) {
    const topicLinks =
      topics.data.length > 0
        ? await getLinksForTopics(topics.data.map((topic) => topic.title))
        : <QueryResult>{ data: [] };

    topicLinks.data
      ? (result.data = topicLinks.data)
      : populateError(topicLinks, result);
  } else {
    populateError(topics, result);
  }

  return result;
};

export const getAllTopicsByAlphabets = async () => {
  return getAllTopicsGroupedByAlphabets();
};

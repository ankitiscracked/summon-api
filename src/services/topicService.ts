import { Timestamp } from "firebase-admin/firestore";
import { QueryResult, Topic } from "../../types";
import {
  getAllTopicsGroupedByAlphabets,
  getObjects,
} from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { getTypesenseClient } from "../search/typesense";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import { populateError } from "../utils/routerUtils";
import { getLinksForTopics } from "./searchService";

const typesenseClient = getTypesenseClient();

export const saveTopic = async (topic: Topic) => {
  let result = <QueryResult>{};
  try {
    const topicRef = await db.collection("topics").add(topic);
    result.data = topicRef;
    console.log("Topic created successfully");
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
    console.log("Topic added to the alphabet group successfully");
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

export const indexTopic = async (topicId: string, topic: Topic) => {
  try {
    typesenseClient
      .collections("topics")
      .documents()
      .create({ id: topicId, ...topic });
    console.log("Topic indexed successfully");
  } catch (error) {
    console.log("Error occured while indexing the topic");
  }
};

export const getAllTopics = async (query?: string) => {
  const result = <QueryResult>{};
  const q = query ?? "*";

  const searchParams = {
    q: q,
    query_by: "title",
  };

  try {
    const response = await typesenseClient
      .collections("topics")
      .documents()
      .search(searchParams);
    const topics = response.hits
      ?.map((hit) => hit.document as Topic)
      .map((topic) => topic.title);
    result.data = topics;
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getTopTopics = async () => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection("topics")
      .orderBy("itemsCount", "desc")
      .limit(5)
      .get();
    if (snapshot.empty) {
      result.data = [];
    } else {
      result.data = snapshot.docs.map((doc) => doc.data().title);
      result.successCode = 200;
    }
  } catch (error) {
    logger.error("Error occured while fetching top topics");
    result.errorCode = 500;
  }
  return result;
};

import { Timestamp } from "firebase-admin/firestore";
import { QueryResult, Topic } from "../../types";
import {
  getAllTopicsGroupedByAlphabets,
  getObjects,
} from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { getTypesenseClient } from "../search/typesense";
import {
  TOPIC,
  TOPICS_BY_ALPHABETS_COLLECTION,
  TOPIC_COLLECTION,
} from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import {
  logCreateError,
  populateError,
  setCreateParams,
} from "../utils/routerUtils";
import { getLinksForTopics } from "./searchService";

const typesenseClient = getTypesenseClient();

export const saveTopic = async (topic: Topic) => {
  let result = <QueryResult>{};
  try {
    const topicRef = await db.collection(TOPIC_COLLECTION).add(topic);
    setCreateParams(result, TOPIC, topicRef);
    logger.info("Topic has been saved");
  } catch (error) {
    logCreateError(error, TOPIC, topic);
  }
  return result;
};

export const addTopicToAlphabetGroup = async (topic: Topic, userId: string) => {
  try {
    const alphabet = topic.title.charAt(0).toUpperCase();
    const userRef = db.collection(TOPICS_BY_ALPHABETS_COLLECTION).doc(userId);
    const alphabetRef = userRef.collection(alphabet);
    const topicExistsQuery = alphabetRef.where("title", "==", topic.title);

    if (!(await userRef.get()).exists) {
      await userRef.set({ createdOn: Timestamp.now().toMillis() });
    } else if (!(await topicExistsQuery.get()).empty) {
      return;
    }

    await alphabetRef.add({
      topicId: topic.topicId,
      title: topic.title,
      bgColor: topic.bgColor,
      fgColor: topic.fgColor,
    });
    logger.info("Topic has been added to the alphabet group");
  } catch (error) {
    logger.error(
      error,
      "Error occured while adding topic to alphabet group",
      topic
    );
  }
};

export const getRecentTopics = async (count: number, userId: string) => {
  let result = <QueryResult>{};

  const topics = await getObjects({
    count: count,
    sortBy: "createdOn",
    sortOrder: "desc",
    collection: "topics",
    userId: userId,
  });

  if (topics.data) {
    const topicLinks =
      topics.data.length > 0
        ? await getLinksForTopics(
            topics.data.map((topic) => topic.title),
            userId
          )
        : <QueryResult>{ data: [] };

    topicLinks.data
      ? (result.data = topicLinks.data)
      : (result.data = topics.data.map((topic) => ({
          title: topic.title,
          links: [],
          sessions: [],
        })));
  } else {
    populateError(topics, result);
  }

  return result;
};

export const getAllTopicsByAlphabets = async (userId: string) => {
  return getAllTopicsGroupedByAlphabets(userId);
};

export const indexTopic = async (topicId: string, topic: Topic) => {
  try {
    typesenseClient
      .collections(TOPIC_COLLECTION)
      .documents()
      .create({ id: topicId, ...topic });
    logger.info("Topic has been indexed");
  } catch (error) {
    logger.error(topic, "Error occured while indexing the topic");
  }
};

export const getTopics = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    const snapshots = await db
      .collection(TOPIC_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.successCode = 200;
    if (!snapshots.empty) {
      result.data = snapshots.docs.map((doc) => doc.data());
    } else {
      result.data = [];
    }
  } catch (err) {
    logger.error(err, "Error occurred while fetching topics");
    result.errorCode = 500;
    result.errorMessage = "Error occurred while fetching topics";
  }
  return result;
};

export const getAllTopics = async (userId: string, query?: string) => {
  const result = <QueryResult>{};
  const q = query ?? "*";

  const searchParams = {
    q: q,
    query_by: "title",
    filter_by: `userId:=${userId}`,
  };

  try {
    // const response = await typesenseClient
    //   .collections("topics")
    //   .documents()
    //   .search(searchParams);
    // const topics = response.hits
    //   ?.map((hit) => hit.document as Topic)
    //   .map((topic) => topic.title);

    const snapshot = await db
      .collection(TOPIC_COLLECTION)
      .where("title", ">=", query)
      .where("title", "<=", query + "\uf8ff")
      .get();
    result.data = snapshot.docs
      ?.map((doc) => doc.data() as Topic)
      .map((topic) => topic.title);
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getTopTopics = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(TOPIC_COLLECTION)
      .where("userId", "==", userId)
      .orderBy("createdOn", "desc")
      .limit(7)
      .get();
    if (snapshot.empty) {
      result.data = [];
    } else {
      result.data = snapshot.docs.map((doc) =>
        Object.assign({}, { id: doc.id }, doc.data())
      );
      result.successCode = 200;
    }
  } catch (error) {
    console.log(error);
    logger.error("Error occured while fetching top topics");
    result.errorCode = 500;
  }
  return result;
};

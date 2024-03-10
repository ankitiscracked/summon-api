import { DocumentReference, Query } from "firebase-admin/firestore";

import { logger } from "../logger";
import { FetchParams, QueryResult } from "../types/apiTypes";
import {
  NestedSummonCollections,
  NestedSummonItems,
  SummonCollections,
  SummonItems,
} from "../types/commonTypes";
import { Session } from "../types/sessionTypes";
import {
  logCreateError,
  setCreateParams,
  setErrorParams,
} from "../utils/apiUtils";
import {
  LINK_COLLECTION,
  SESSION,
  SESSION_COLLECTION,
  STREAMS_COLLECTION,
  TAGS_BY_ALPHABETS_COLLECTION,
  TOPICS_BY_ALPHABETS_COLLECTION,
} from "../utils/constants";
import { db } from "./firebase";
import {
  StreamImage,
  StreamItem,
  StreamLink,
  StreamNote,
  StreamPhoto,
  StreamSnippet,
} from "../types/streamTypes";

export const saveSession = async (session: Session) => {
  let result: any = <QueryResult>{};
  try {
    const docRef = await db.collection(SESSION_COLLECTION).add(session);
    const doc = await docRef.get();
    setCreateParams(result, SESSION, { id: docRef.id, ...doc.data() });
  } catch (error) {
    logCreateError(error, SESSION, session);
    setErrorParams(result, SESSION);
  }
  return result;
};

export const getObjects = async (
  fetchParams: FetchParams
): Promise<QueryResult> => {
  let result = <QueryResult>{};
  try {
    let collectionRef = db.collection(fetchParams.collection);
    let query: Query = collectionRef
      .offset(fetchParams.offset)
      .limit(fetchParams.count);
    if (fetchParams.sortBy && fetchParams.sortOrder) {
      query = query.orderBy(fetchParams.sortBy, fetchParams.sortOrder);
    }

    const snapshot = await query
      .where("userId", "==", fetchParams.userId)
      .get();
    if (snapshot.empty) {
      result.data = [];
      return result;
    }

    result.data = snapshot.docs.map((doc) =>
      Object.assign({}, doc.data(), { id: doc.id })
    );
  } catch (err) {
    logger.error(
      `Error occurred while fetching ${fetchParams.collection} with the following parameters.\n`,
      JSON.stringify(fetchParams),
      err
    );
    result.errorMessage = `${fetchParams.collection
      .charAt(0)
      .toUpperCase()} ${fetchParams.collection.slice(
      1
    )} could not be fetched due to an internal server error. Please contact customer support.`;
  }

  return result;
};

export const getAllTagsGroupedByAlphabets = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    const userRef = db.collection(TAGS_BY_ALPHABETS_COLLECTION).doc(userId);

    if ((await userRef.get()).exists) {
      const alphabetRefs = await userRef.listCollections();
      const groupedTagsPromises = alphabetRefs.map((alphabet) =>
        alphabet.get()
      );
      const snapshots = await Promise.all(groupedTagsPromises);
      const groupedTags = alphabetRefs.map((alphabet, index) => ({
        alphabet: alphabet.id,
        tags: snapshots[index].docs.map((doc) => doc.data()),
      }));
      result.data = groupedTags;
    }
  } catch (error) {
    logger.error("Error occured while fetching all tags grouped by alphabets.");
    result.errorMessage =
      "All tags could not be updated due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const getAllTopicsGroupedByAlphabets = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    const userRef = await db
      .collection(TOPICS_BY_ALPHABETS_COLLECTION)
      .doc(userId);

    if ((await userRef.get()).exists) {
      const alphabetRefs = await userRef.listCollections();
      const groupedTopicsPromises = alphabetRefs.map((alphabet) =>
        alphabet.get()
      );
      const snapshots = await Promise.all(groupedTopicsPromises);
      const groupedTopics = alphabetRefs.map((alphabet, index) => ({
        alphabet: alphabet.id,
        topics: snapshots[index].docs.map((doc) => doc.data()),
      }));
      result.data = groupedTopics;
    }
  } catch (error) {
    logger.error(
      "Error occured while fetching all topics grouped by alphabets"
    );
    result.errorMessage =
      "All topics could not be updated due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const saveItem = async (
  collection: SummonCollections,
  item: SummonItems
) => {
  return await db.collection(collection).add(item);
};

export const addNestedStreamItem = async (
  streamRef: DocumentReference,
  nestedCollection: NestedSummonCollections,
  item: StreamLink | StreamImage | StreamSnippet | StreamNote | StreamPhoto
) => {
  return streamRef.collection(nestedCollection).add(item);
};

export const addNestedCollectionItem = async (
  docRef: DocumentReference,
  nestedCollection: NestedSummonCollections,
  item: any
) => {
  return docRef.collection(nestedCollection).add(item);
};

export const updateItem = async (
  collection: SummonCollections,
  itemId: string,
  payload: any
) => {
  await db.collection(collection).doc(itemId).update(payload);
};

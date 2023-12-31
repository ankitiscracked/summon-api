import { Timestamp } from "firebase-admin/firestore";
import { getAllTagsGroupedByAlphabets } from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import { Tag } from "../types/commonTypes";
import {
  INTERNAL_SERVER_ERROR,
  TAGS_BY_ALPHABETS_COLLECTION,
  TAG_COLLECTION,
} from "../utils/constants";

export const saveTag = async (tag: Tag) => {
  const result: QueryResult = <QueryResult>{};
  try {
    const document = await db.collection("tags").add(tag);
    result.data = document;
    logger.info("Tag has been saved");
  } catch (error) {
    logger.error("Error occured while saving tag: ", tag);
  }
  return result;
};

export const addTagToAlphabetGroup = async (tag: Tag, userId: string) => {
  try {
    const alphabet = tag.title.charAt(0).toUpperCase();
    const userRef = db.collection(TAGS_BY_ALPHABETS_COLLECTION).doc(userId);
    const alphabetRef = userRef.collection(alphabet);
    const tagExistsQuery = alphabetRef.where("title", "==", tag.title);

    if (!(await userRef.get()).exists) {
      await userRef.set({ createdOn: Timestamp.now().toMillis() });
    } else if (!(await tagExistsQuery.get()).empty) {
      return;
    }

    await alphabetRef.add({
      tagId: tag.tagId,
      title: tag.title,
      bgColor: tag.bgColor,
      fgColor: tag.fgColor,
    });
    logger.info("Tag has been added to the alphabet group");
  } catch (error) {
    logger.error(
      error,
      "Error occured while adding tag to alphabet group",
      tag
    );
  }
};

export const getAllTagsByAlphabets = async (userId: string) => {
  return getAllTagsGroupedByAlphabets(userId);
};

export const getTags = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    const snapshots = await db
      .collection(TAG_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.successCode = 200;
    if (!snapshots.empty) {
      result.data = snapshots.docs.map((doc) => doc.data());
    } else {
      result.data = [];
    }
  } catch (err) {
    logger.error(err, "Error occurred while fetching tags");
    result.errorCode = 500;
    result.errorMessage = "Error occurred while fetching tags";
  }
  return result;
};

export const getTagOptions = async (userId: string, query?: string) => {
  const result = <QueryResult>{};

  try {
    const snapshot = await db
      .collection(TAG_COLLECTION)
      .where("title", ">=", query)
      .where("title", "<=", query + "\uf8ff")
      .where("userId", "==", userId)
      .get();
    result.data = snapshot.docs
      ?.map((doc) => ({ tagId: doc.id, ...doc.data() } as Tag))
      .map((tag) => ({ id: tag.tagId, label: tag.title, value: tag.title }));
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getTopTags = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(TAG_COLLECTION)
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
    logger.error("Error occured while fetching top tags");
    result.errorCode = 500;
  }
  return result;
};

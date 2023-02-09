import { Timestamp } from "firebase-admin/firestore";
import { QueryResult, Tag } from "../../types";
import { getAllTagsGroupedByAlphabets, getObjects } from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { populateError } from "../utils/routerUtils";
import { getDocumentsForTags } from "./searchService";

export const getRecentTags = async (count: number) => {
  let result = <QueryResult>{};

  const recentTags = await getObjects({
    count: count,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "tags",
  });

  if (recentTags.data) {
    const tagDocuments =
      recentTags.data.length > 0
        ? await getDocumentsForTags(recentTags.data.map((tag) => tag.title))
        : <QueryResult>{ data: [] };

    tagDocuments.data
      ? (result.data = tagDocuments.data)
      : populateError(tagDocuments, result);
  } else {
    populateError(recentTags, result);
  }

  return result;
};

export const saveTag = async (tag: Tag) => {
  const result: QueryResult = <QueryResult>{};
  try {
    const document = await db.collection("tags").add(tag);
    console.log("Tag created successfully");
    result.data = document;
  } catch (error) {
    logger.error("Error occured while saving tag: ", tag);
  }
  return result;
};

export const addTagToAlphabetGroup = async (tagId: string, tagName: string) => {
  try {
    const alphabet = tagName.charAt(0).toUpperCase();
    const alphabetRef = db.collection("tagsByAlphabets").doc(alphabet);
    const tagsRef = alphabetRef.collection("tags");
    const tagExistsQuery = tagsRef.where("title", "==", tagName);

    if (!(await alphabetRef.get()).exists) {
      await alphabetRef.set({ createdOn: Timestamp.now().toMillis() });
    } else if (!(await tagExistsQuery.get()).empty) {
      return;
    }

    await tagsRef.add({ id: tagId, title: tagName });
  } catch (error) {
    console.log("Error occured while adding tag to alphabet group", error);
    // logger.error("Error occured while adding tag to alphabet group");
  }
};

export const getAllTagsByAlphabets = async () => {
  return getAllTagsGroupedByAlphabets();
};

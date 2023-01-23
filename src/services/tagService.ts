import { Tag } from "../../types";
import { getObjects } from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { getDocumentsForTags } from "./searchService";

export const getRecentTags = async (count: number) => {
  const recentTags = await getObjects({
    count: 10,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "tags",
  });

  if (recentTags.data) {
    recentTags.data = await getDocumentsForTags(
      recentTags.data.map((tag) => tag.title)
    );
  } else {
    recentTags.errorMessage = "No tags exist.";
  }
  return recentTags;
};

export const saveTag = async (tag: Tag) => {
  try {
    await db.collection("tags").add(tag);
  } catch (error) {
    logger.error("Error occured while saving tag: ", tag);
  }
};

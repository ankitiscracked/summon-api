import { QueryResult } from "../../types";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { NOTES_COLLECTION } from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";

export const addNote = async (note: any) => {
  const result = <QueryResult>{};

  try {
    await db.collection(NOTES_COLLECTION).add(note);
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while adding a note.", note);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getNote = async (linkId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(NOTES_COLLECTION)
      .where("linkId", "==", linkId)
      .get();
    result.data = snapshot.docs[0]?.data();
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while getting a note.", linkId);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

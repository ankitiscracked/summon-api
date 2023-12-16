import { Timestamp } from "firebase-admin/firestore";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import { NotePayload } from "../types/commonTypes";
import {
  INTERNAL_SERVER_ERROR,
  NOTES_COLLECTION,
  getTagColors,
} from "../utils/constants";

export const addNote = async (note: NotePayload) => {
  const result = <QueryResult>{};
  const { bg, fg } = getTagColors();

  try {
    const docRef = await db.collection(NOTES_COLLECTION).add({
      ...note,
      bgColor: bg,
      fgColor: fg,
      createdOn: Timestamp.now().toMillis(),
      itemType: "NOTE",
    });
    result.successCode = 200;
    result.data = docRef;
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

export const getNotes = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(NOTES_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while getting all notes for user id: ",
      userId
    );
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

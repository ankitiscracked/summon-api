import { InboxObject, QueryResult } from "../../types";
import { db } from "../database/firebase";
import { logger } from "../logger";

export const addToInbox = async (inboxObject: InboxObject) => {
  let result: QueryResult = <QueryResult>{};
  try {
    await db.collection("inbox").add(inboxObject);
    result.success = true;
  } catch (error) {
    logger.error(
      `Error occured while adding ${
        inboxObject.objectType === "LINK" ? "Link" : "Session"
      } to the inbox`
    );
    result.errorMessage = `${
      inboxObject.objectType === "LINK" ? "Link" : "Session"
    } could not be saved due to an internal server error. Please contact customer support.`;
  }
  return result;
};

export const removeFromInbox = async (inboxObjectId: string) => {
  let result: QueryResult = <QueryResult>{};
  try {
    await db.collection("inbox").doc(inboxObjectId).delete();
    result.success = true;
  } catch (error) {
    logger.error(
      "Error occured while deleting inbox object from the inbox",
      inboxObjectId
    );
    result.errorMessage =
      " Inbox object could not be saved due to an internal server error. Please contact customer support.";
  }
  return result;
};

import { Timestamp } from "firebase-admin/firestore";
import { DeletePinItem, InboxItem, PinItem, QueryResult } from "../../types";
import { db } from "../database/firebase";
import { logger } from "../logger";
import {
  INBOX_COLLECTION,
  LINK,
  LINK_COLLECTION,
  PIN_COLLECTION,
  SESSION_COLLECTION,
} from "../utils/constants";

export const addToInbox = async (item: InboxItem) => {
  let result = <QueryResult>{};
  try {
    await db.collection(INBOX_COLLECTION).add(item);
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    logger.error(
      `Error occured while adding ${
        item.itemType === LINK ? "Link" : "Session"
      } to the inbox`
    );
    result.errorMessage = `${
      item.itemType === LINK ? "Link" : "Session"
    } could not be saved due to an internal server error. Please contact customer support.`;
    result.errorCode = 500;
  }
  return result;
};

export const removeFromInbox = async (itemId: string) => {
  let result = <QueryResult>{};
  try {
    await db.collection(INBOX_COLLECTION).doc(itemId).delete();
    result.successCode = 200;
  } catch (error) {
    logger.error(
      "Error occured while deleting inbox object from the inbox",
      itemId
    );
    result.errorMessage =
      "Inbox object could not be saved due to an internal server error. Please contact customer support.";
    result.errorCode = 500;
  }
  return result;
};

export const getInboxItems = async (
  offset: number,
  count: number,
  userId: string
) => {
  let result = <QueryResult>{};
  try {
    const snapshots = await db
      .collection(INBOX_COLLECTION)
      .where("userId", "==", userId)
      .offset(offset)
      .limit(count)
      .get();

    if (snapshots.empty) {
      result.data = [];
      return result;
    }

    const itemPromises = snapshots.docs.map((doc) => {
      const item = doc.data() as InboxItem;
      if (item.itemType === LINK) {
        return db.collection(LINK_COLLECTION).doc(item.itemId).get();
      } else {
        return db.collection(SESSION_COLLECTION).doc(item.itemId).get();
      }
    });

    const items = await Promise.all(itemPromises);
    result.data = snapshots.docs.map((doc, index) =>
      Object.assign({}, { id: doc.id }, doc.data(), {
        item: Object.assign({ id: items[index].id }, items[index].data()),
      })
    );
  } catch (error) {
    logger.error("Error occured while fetching inbox objects");
    result.errorCode = 500;
    result.errorMessage =
      "Inbox objects could not be fetched due to an internal server error. Please contact customer support.";
  }

  return result;
};

export const getPins = async (
  itemType: "LINK" | "SESSION",
  count: number,
  userId: string
): Promise<QueryResult> => {
  let result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(PIN_COLLECTION)
      .doc(userId)
      .collection(`${itemType === LINK ? LINK_COLLECTION : SESSION_COLLECTION}`)
      .limit(count)
      .get();

    if (snapshot.empty) {
      result.data = [];
      return result;
    }

    const itemsPromises = snapshot.docs.map((pinnedDoc) =>
      db
        .collection(
          `${itemType === LINK ? LINK_COLLECTION : SESSION_COLLECTION}`
        )
        .doc(pinnedDoc.data().itemId)
        .get()
    );

    const itemsSnapshots = await Promise.all(itemsPromises);

    result.data = snapshot.docs.map((doc, index) =>
      Object.assign({}, { id: doc.id }, doc.data(), {
        item: Object.assign(
          {},
          { id: itemsSnapshots[index].id },
          itemsSnapshots[index].data()
        ),
      })
    );
  } catch (error) {
    console.log(error);
    logger.error(
      `Error occured while fetching ${
        itemType == LINK ? "link" : "session"
      } pins`
    );
    result.errorCode = 500;
    result.errorMessage = `${
      itemType == LINK ? "link" : "session"
    } could not be fetched due to an internal server error. Please contact customer support.`;
  }

  return result;
};

export const pinItem = async (item: PinItem) => {
  let result = <QueryResult>{};
  try {
    item.pinnedOn = Timestamp.now().toMillis();
    const userRef = db.collection(PIN_COLLECTION).doc(item.userId);
    if (!(await userRef.get()).exists) {
      await userRef.set({ createdOn: Timestamp.now().toMillis() });
    }

    item.itemType === LINK
      ? await userRef.collection(LINK_COLLECTION).add(item)
      : await userRef.collection(SESSION_COLLECTION).add(item);

    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
    logger.error(
      `Error occured while pinning ${
        item.itemType === LINK ? "Link" : "Session"
      }`
    );
    result.errorMessage = `${
      item.itemType === LINK ? "Link" : "Session"
    } could not be pinned due to an internal server error. Please contact customer support.`;
  }
  return result;
};

export const unPinItem = async (item: DeletePinItem) => {
  console.log("unpin item: ", item);
  let result = <QueryResult>{};
  try {
    const userRef = db.collection(PIN_COLLECTION).doc(item.userId);
    if (item.type === LINK) {
      await userRef.collection(LINK_COLLECTION).doc(item.pinId).delete();
    } else {
      await userRef.collection(SESSION_COLLECTION).doc(item.pinId).delete();
    }
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    logger.error(
      `Error occured while unpinning ${item.type === LINK ? "Link" : "Session"}`
    );
    result.errorMessage = `${
      item.type === LINK ? "Link" : "Session"
    } could not be unpinned due to an internal server error. Please contact customer support.`;
    result.errorCode = 500;
  }
  return result;
};

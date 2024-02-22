import { Timestamp } from "firebase-admin/firestore";

import { db } from "../database/firebase";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import { DeletePinItem, ItemType, PinItem } from "../types/commonTypes";
import { InboxItem } from "../types/inboxTypes";
import {
  INBOX_COLLECTION,
  INTERNAL_SERVER_ERROR,
  LINK,
  LINK_COLLECTION,
  PIN_COLLECTION,
  SESSION_COLLECTION,
  TELEGRAM_USERS_COLLECTION,
  WAITLIST_COLLECTION,
} from "../utils/constants";

export const addToInbox = async (item: InboxItem) => {
  let result = <QueryResult>{};
  try {
    await db.collection(INBOX_COLLECTION).add(item);
    result.successCode = 200;
  } catch (error) {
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

export const addItemsToInbox = async (items: InboxItem[], userId: string) => {
  let result = <QueryResult>{};
  try {
    const batch = db.batch();

    items.forEach((item) => {
      const docRef = db.collection(INBOX_COLLECTION).doc();
      batch.set(docRef, { ...item, userId: userId });
    });

    await batch.commit();
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while adding items to the inbox", items);
    result.errorMessage = INTERNAL_SERVER_ERROR;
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

export const removeItemsFromInbox = async (itemIds: string[]) => {
  let result = <QueryResult>{};
  try {
    const batch = db.batch();

    itemIds.forEach((id) => {
      const docRef = db.collection(INBOX_COLLECTION).doc(id);
      batch.delete(docRef);
    });

    await batch.commit();
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while deleting inbox object from the inbox",
      itemIds
    );
    result.errorMessage = INTERNAL_SERVER_ERROR;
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

export const deleteItems = async (
  items: Array<{ id: string; type: ItemType }>
) => {
  let result = <QueryResult>{};
  try {
    const batch = db.batch();

    items.forEach((item) => {
      const collection =
        item.type == LINK ? LINK_COLLECTION : SESSION_COLLECTION;
      const docRef = db.collection(collection).doc(item.id);
      batch.delete(docRef);
    });

    addRelatedBatchItemsForDelete(batch, INBOX_COLLECTION, items);
    addRelatedBatchItemsForDelete(batch, PIN_COLLECTION, items);

    batch.commit();
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while deleting items", items);
    result.errorMessage = INTERNAL_SERVER_ERROR;
    result.errorCode = 500;
  }
  return result;
};

const addRelatedBatchItemsForDelete = (
  batch: FirebaseFirestore.WriteBatch,
  collection: string,
  items: Array<{ id: string; type: ItemType }>
) => {
  const snapshots = items.map((item) =>
    db.collection(collection).where("itemId", "==", item.id).get()
  );

  Promise.all(snapshots).then((snapshots) => {
    snapshots.forEach((snapshot) => {
      if (!snapshot.empty) {
        batch.delete(snapshot.docs[0].ref);
      }
    });
  });
};

export const emailExistsInWaitlist = async (email: string) => {
  const result = <QueryResult>{};

  const document = await db.collection(WAITLIST_COLLECTION).doc(email).get();
  if (!document.exists) {
    result.errorCode = 404;
    result.errorMessage = "User does not exist in the waitlist";
    return result;
  }

  const userData = document.data() as any;
  if (!userData.enabled) {
    result.errorCode = 403;
    result.errorMessage = "User is not enabled to access the app";
  }

  result.successCode = 200;
  return result;
};

export const addEmailToWaitlist = async (email: string) => {
  const result = <QueryResult>{};

  try {
    await db.collection(WAITLIST_COLLECTION).doc(email).set({ enabled: false });
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 404;
    result.errorMessage = "Failed to add the email to the waitlist";
  }

  return result;
};

export const getTelegramUser = async (userId: string) => {
  console.log(userId);
  let result = <QueryResult>{};
  try {
    const doc = await db
      .collection(TELEGRAM_USERS_COLLECTION)
      .doc(userId)
      .get();
    console.log(doc.data());
    if (!doc.exists) {
      result.errorCode = 404;
    } else {
      result.data = { id: doc.id, ...doc.data() };
      result.successCode = 200;
    }
  } catch (err) {
    logger.error(err, "Error occurred while fetching telegram user");
    result.errorCode = 500;
  }
  return result;
};

export const addTelegramUser = async (payload: any) => {
  let result = <QueryResult>{};
  try {
    await db
      .collection(TELEGRAM_USERS_COLLECTION)
      .doc(payload.userId)
      .set(payload);
    result.successCode = 200;
  } catch (err) {
    logger.error(err, "Error occurred while saving telgram user");
    result.errorCode = 500;
  }
  return result;
};

export const deleteTelegramUser = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    await db.collection(TELEGRAM_USERS_COLLECTION).doc(userId).delete();
    result.successCode = 200;
  } catch (err) {
    logger.error(err, "Error occurred while saving telgram user");
    result.errorCode = 500;
  }
  return result;
};

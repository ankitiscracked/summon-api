import dayjs from "dayjs";
import { QueryDocumentSnapshot, Timestamp } from "firebase-admin/firestore";
import { access } from "fs";
import { ItemAction, ItemActionsQuery, QueryResult } from "../../types";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { getTotalSecondsSaved } from "../utils/appUtils";
import {
  ITEM_ACTION_COLLECTION,
  LINK,
  LINK_COLLECTION,
  SESSION_COLLECTION,
} from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";

export const recordItemAction = async (action: ItemAction) => {
  const result = <QueryResult>{};
  try {
    const userRef = db.collection(ITEM_ACTION_COLLECTION).doc(action.userId);

    if (!(await userRef.get()).exists) {
      userRef.set({ createdOn: Timestamp.now().toMillis() });
    }

    const collection =
      action.itemType == LINK ? LINK_COLLECTION : SESSION_COLLECTION;
    userRef.collection(collection).add(action);

    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while adding item action", action);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getItemActions = async (
  itemActionQuery: ItemActionsQuery,
  userId: string
) => {
  const result = <QueryResult>{};

  try {
    const collection =
      itemActionQuery.itemType === LINK ? LINK_COLLECTION : SESSION_COLLECTION;
    const query = db
      .collection(ITEM_ACTION_COLLECTION)
      .doc(userId)
      .collection(collection)
      .where("actionType", "==", itemActionQuery.actionType);

    if (itemActionQuery.appComponent) {
      query.where("appComponent", "==", itemActionQuery.appComponent);
    }

    const snapshot = await query.get();

    result.data = snapshot.empty ? [] : snapshot.docs.map((doc) => doc.data());
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while fetching item actions",
      itemActionQuery
    );
    result.errorMessage = INTERNAL_SERVER_ERROR;
    result.errorCode = 500;
  }

  return result;
};

export const getTimeGroupedItemActions = async (
  itemActionQuery: ItemActionsQuery,
  userId: string
) => {
  const result = <QueryResult>{};

  try {
    const collection =
      itemActionQuery.itemType === LINK ? LINK_COLLECTION : SESSION_COLLECTION;
    const query = db
      .collection(ITEM_ACTION_COLLECTION)
      .doc(userId)
      .collection(collection)
      .where("actionType", "==", itemActionQuery.actionType);

    if (itemActionQuery.appComponent) {
      query.where("appComponent", "==", itemActionQuery.appComponent);
    }

    const rangeSnapshotPromises = itemActionQuery.timeRanges!.map((range) => {
      if (range === "WEEK") {
        const afterTime = dayjs().subtract(1, "week").valueOf();
        query.where("createdOn", ">", afterTime);
      }

      if (range === "MONTH") {
        const afterTime = dayjs().subtract(1, "month").valueOf();
        query.where("createdOn", ">", afterTime);
      }

      return query.get();
    });

    const snapshots = await Promise.all(rangeSnapshotPromises);
    const timeSaveByRanges = snapshots.map((snapshot, i) => {
      const key = itemActionQuery.timeRanges![i];

      return {
        [key]: getTotalSecondsSaved(
          snapshot.docs as Array<QueryDocumentSnapshot<ItemAction>>,
          itemActionQuery.itemType
        ),
      };
    });

    result.data = Object.assign({}, ...timeSaveByRanges);
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while fetching item actions",
      itemActionQuery
    );
    result.errorMessage = INTERNAL_SERVER_ERROR;
    result.errorCode = 500;
  }

  return result;
};

import { ItemAction, ItemActionsQuery, QueryResult } from "../../types";
import { db } from "../database/firebase";
import { logger } from "../logger";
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
    } else {
      const collection =
        action.itemType == LINK ? LINK_COLLECTION : SESSION_COLLECTION;
      userRef.collection(collection).add(action);
    }
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while adding item action", action);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getItemActions = async (itemActionQuery: ItemActionsQuery) => {
  const result = <QueryResult>{};

  try {
    const collection =
      itemActionQuery.itemType === LINK ? LINK_COLLECTION : SESSION_COLLECTION;
    const query = db
      .collection(ITEM_ACTION_COLLECTION)
      .doc(itemActionQuery.userId)
      .collection(collection)
      .where("actionType", "==", itemActionQuery.actionType);

    if (itemActionQuery.appComponent) {
      query.where("appComponent", "==", itemActionQuery.appComponent);
    }
  } catch (error) {}

  return result;
};

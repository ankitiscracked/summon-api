import { QueryDocumentSnapshot } from "firebase-admin/firestore";
import { ItemAction, ItemType } from "../types/commonTypes";

export const getTotalSecondsSaved = (
  itemActions: Array<QueryDocumentSnapshot<ItemAction>>,
  itemType: ItemType
) => {
  let totalSeconds = 0;
  let result = "0 seconds";

  if (itemType === "LINK") {
    itemActions.forEach((doc) => {
      const action = doc.data() as ItemAction;
      if (action.appComponent === "COMMAD_BAR") {
        totalSeconds += 30;
      }

      if (
        action.appComponent === "RECENTS_TAB" ||
        action.appComponent === "LINKS_TAB" ||
        action.appComponent === "INBOX_TAB"
      ) {
        totalSeconds += 20;
      }

      if (action.appComponent === "ADVANCED_SEARCH") {
        totalSeconds += 10;
      }
    });
  }

  if (itemType === "SESSION") {
    totalSeconds = 60 * itemActions.length;
  }

  result = `${totalSeconds} seconds`;
  if (totalSeconds > 60) result = `${Math.floor(totalSeconds / 60)} Minutes`;
  if (totalSeconds > 3600) result = `${Math.floor(totalSeconds / 3600)} Hours`;
  return result;
};

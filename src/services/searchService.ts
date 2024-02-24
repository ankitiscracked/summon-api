import dayjs from "dayjs";
import { Timestamp, WhereFilterOp } from "firebase-admin/firestore";
import { Session } from "inspector";
import { db } from "../database/firebase";
import { SearchParams } from "../types/commonTypes";
import { Link } from "../types/linkTypes";
import { SummonError } from "../utils/appUtils";
import {
  CREATED_ON,
  LINK_COLLECTION,
  SESSION_COLLECTION,
  USER_ID,
} from "../utils/constants";

export const getSearchResults = async (
  searchParams: SearchParams,
  userId: string
) => {
  let result = <{ items: Array<Link | Session>; nextPage: number | null }>{};

  if (searchParams.type === "TOPIC") {
    if (searchParams.itemType && searchParams.itemType !== "LINK") {
      throw new SummonError(
        `Item type ${searchParams.itemType} doesn't support topics`
      );
    }

    result = await getPageSearchResults<Link>(
      searchParams.pageNumber,
      LINK_COLLECTION,
      "topic",
      searchParams.value,
      "==",
      userId
    );
  } else {
    if (searchParams.itemType) {
      result = await getPageSearchResults<Session>(
        searchParams.pageNumber,
        searchParams.itemType === "LINK" ? LINK_COLLECTION : SESSION_COLLECTION,
        "tags",
        searchParams.value,
        "array-contains",
        userId
      );
    } else {
      const linkResults = await getPageSearchResults<Link>(
        searchParams.pageNumber,
        LINK_COLLECTION,
        "tags",
        searchParams.value,
        "array-contains",
        userId
      );

      console.log("link results", linkResults);

      const sessionResults = await getPageSearchResults<Session>(
        searchParams.pageNumber,
        SESSION_COLLECTION,
        "tags",
        searchParams.value,
        "array-contains",
        userId
      );

      result = {
        items: [...linkResults.items, ...sessionResults.items],
        nextPage: linkResults.nextPage ?? sessionResults.nextPage,
      };
    }
  }

  return result;
};

async function getPageSearchResults<T>(
  pageNumber: number,
  collection: string,
  queryKey: string,
  queryValue: any,
  operator: WhereFilterOp,
  userId: string
) {
  const offset = (pageNumber - 1) * 20;
  const totalItems = (await db.collection(collection).count().get()).data()
    .count;

  const snapshot = await db
    .collection(collection)
    .where(USER_ID, "==", userId)
    .where(queryKey, operator, queryValue)
    .limit(20)
    .offset(offset)
    .orderBy(CREATED_ON, "desc")
    .get();

  const items = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as T[];

  let nextPage: number | null;

  if (snapshot.size < 20) nextPage = null;
  else if (offset + snapshot.size === totalItems) nextPage = null;
  else nextPage = pageNumber + 1;

  return { items, nextPage };
}

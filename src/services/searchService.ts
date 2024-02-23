import dayjs from "dayjs";
import { Timestamp } from "firebase-admin/firestore";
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
    if (searchParams.itemType !== "LINK") {
      throw new SummonError(
        `Item type ${searchParams.itemType} doesn't support topics`
      );
    }

    result = await getPageSearchResults<Link>(
      searchParams.pageNumber,
      LINK_COLLECTION,
      "topic",
      searchParams.value,
      userId
    );
  } else {
    if (searchParams.itemType && searchParams.itemType === "SESSION") {
      result = await getPageSearchResults<Session>(
        searchParams.pageNumber,
        SESSION_COLLECTION,
        "tag",
        searchParams.value,
        userId
      );
    } else {
      const linkResults = await getPageSearchResults<Link>(
        searchParams.pageNumber,
        LINK_COLLECTION,
        "topic",
        searchParams.value,
        userId
      );

      const sessionResults = await getPageSearchResults<Session>(
        searchParams.pageNumber,
        SESSION_COLLECTION,
        "tag",
        searchParams.value,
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
  queryValue: string,
  userId: string
) {
  const before =
    pageNumber === 1
      ? Timestamp.now().toMillis()
      : dayjs()
          .subtract(pageNumber - 1, "m")
          .valueOf();
  const after = dayjs().subtract(pageNumber, "m").valueOf();

  const snapshot = await db
    .collection(collection)
    .where(USER_ID, "==", userId)
    .where(queryKey, "==", queryValue)
    .where("createdOn", "<=", before)
    .where("createdOn", ">=", after)
    .get();

  const nextPageExists =
    (
      await db
        .collection(collection)
        .where(CREATED_ON, "<", before)
        .count()
        .get()
    ).data().count > 0;

  const items = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as T[];

  const nextPage = nextPageExists ? pageNumber + 1 : null;

  return { items, nextPage };
}

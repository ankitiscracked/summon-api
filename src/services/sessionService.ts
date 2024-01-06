import dayjs from "dayjs";
import { DocumentReference, Timestamp } from "firebase-admin/firestore";

import { getObjects, saveSession } from "../database/database";
import { db } from "../database/firebase";
import { sessionsEmitter } from "../events/events";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import {
  INTERNAL_SERVER_ERROR,
  LINK_BUNDLE_COLLECTION,
  MISC_LINKS_COLLECTION,
  SESSION,
  SESSION_COLLECTION,
  SESSION_SAVED_EVENT,
  STREAMS_COLLECTION,
  TAB_GROUPS_COLLECTION,
  getTagColors,
} from "../utils/constants";
import {
  Session,
  SessionPaylaod,
  UpdateSessionPayload,
} from "../types/sessionTypes";
import { NestedSummonCollections } from "../types/commonTypes";
import { deleteNestedCollection } from "../utils/appUtils";

export const getSessions = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    const snapshots = await db
      .collection(SESSION_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.successCode = 200;
    if (!snapshots.empty) {
      result.data = snapshots.docs.map((doc) => doc.data());
    } else {
      result.data = [];
    }
  } catch (err) {
    logger.error(err, "Error occurred while fetching sessions");
    result.errorCode = 500;
    result.errorMessage = "Error occurred while fetching sessions";
  }
  return result;
};

const getSession = (payload: SessionPaylaod) => {
  const sessionColors = getTagColors();
  const session: Session = {
    title: payload.title,
    createdOn: Timestamp.now().toMillis(),
    lastOpenedOn: Timestamp.now().toMillis(),
    openCount: 0,
    itemType: SESSION,
    userId: payload.userId,
    bgColor: sessionColors.bg,
    fgColor: sessionColors.fg,
  };
  if (payload.tags) {
    session.tagTitles = payload.tags;
    session.tags = payload.tags.map((tag) => {
      const colors = getTagColors();
      return {
        name: tag,
        bgColor: colors.bg,
        fgColor: colors.fg,
      };
    });
  }
  if (payload.tabGroups) {
    session.tabGroups = payload.tabGroups;
  }
  if (payload.linkBundles) {
    session.linkBundles = payload.linkBundles;
  }
  if (payload.miscLinks) {
    session.miscLinks = payload.miscLinks;
  }
  return session;
};

export const getRecentSessions = async (count: number, userId: string) => {
  const result = await getObjects({
    count: count,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "sessions",
    userId: userId,
  });
  return result;
};

export const getTimeGroupedSessions = async (
  count: number,
  offset: number,
  userId: string
) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection("sessions")
      .where("userId", "==", userId)
      .limit(count)
      .offset(offset)
      .orderBy("createdOn", "desc")
      .get();

    const yesterdayMillis = dayjs().subtract(1, "d").valueOf();
    const dayBeforeYesterdayMillis = dayjs().subtract(2, "d").valueOf();
    const weekBeforeMillis = dayjs().subtract(7, "d").valueOf();
    const monthBeforeMillis = dayjs().subtract(30, "d").valueOf();

    const today = snapshot.docs
      .filter((doc) => doc.data().createdOn > yesterdayMillis)
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    const yesterday = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < yesterdayMillis &&
          doc.data().createdOn > dayBeforeYesterdayMillis
      )
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    const earlierThisWeek = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < dayBeforeYesterdayMillis &&
          doc.data().createdOn > weekBeforeMillis
      )
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    const earlierThisMonth = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < weekBeforeMillis &&
          doc.data().createdOn > monthBeforeMillis
      )
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    result.data = {
      today: today,
      yesterday: yesterday,
      earlierThisWeek: earlierThisWeek,
      earlierThisMonth: earlierThisMonth,
    };
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const createSession = async (payload: SessionPaylaod) => {
  const session = getSession(payload);
  const result: QueryResult = await saveSession(session);

  if (!result.errorCode) {
    sessionsEmitter.emit(SESSION_SAVED_EVENT, result.data);
  }

  return result;
};

export const updateSession = async (payload: UpdateSessionPayload) => {
  const result = <QueryResult>{};
  try {
    const session: Partial<Session> = {
      title: payload.title,
    };
    if (payload.tags) {
      session.tags = payload.tags.map((tag) => {
        const colors = getTagColors();

        return {
          name: tag,
          bgColor: colors.bg,
          fgColor: colors.fg,
        };
      });
    }
    await db.collection(SESSION_COLLECTION).doc(payload.id).update(session);
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while updating session", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getPagedSessions = async (pageNumber: number, userId: number) => {
  const result = <QueryResult>{};
  try {
    const offset = pageNumber * 20;
    const totalLinks = (await db.collection("sessions").count().get()).data()
      .count;
    const snapshot = await db
      .collection("sessions")
      .where("userId", "==", userId)
      .limit(20)
      .offset(offset)
      .orderBy("createdOn", "desc")
      .get();

    result.data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    if (snapshot.size < 20) result.nextPage = null;
    else if (offset + snapshot.size === totalLinks) result.nextPage = null;
    else result.nextPage = pageNumber + 1;

    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const deleteSession = async (sessionId: string) => {
  const result = <QueryResult>{};
  try {
    const sessionRef = db.collection(SESSION_COLLECTION).doc(sessionId);
    await deleteAllSessionItems(sessionRef);
    await sessionRef.delete();
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
};

const deleteAllSessionItems = async (sessionRef: any) => {
  const batch = db.batch();

  await deleteNestedCollection(sessionRef, batch, TAB_GROUPS_COLLECTION);
  await deleteNestedCollection(sessionRef, batch, LINK_BUNDLE_COLLECTION);
  await deleteNestedCollection(sessionRef, batch, MISC_LINKS_COLLECTION);

  await batch.commit();
};

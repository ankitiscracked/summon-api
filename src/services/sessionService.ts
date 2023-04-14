import dayjs from "dayjs";
import { Timestamp } from "firebase-admin/firestore";
import { QueryResult, Session, SessionPaylaod } from "../../types";
import { getObjects, saveSession } from "../database/database";
import { db } from "../database/firebase";
import { sessionsEmitter } from "../events/events";
import { getTagColors, SESSION, SESSION_SAVED_EVENT } from "../utils/constants";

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

import dayjs from "dayjs";
import { Timestamp } from "firebase-admin/firestore";
import { QueryResult, Session, SessionPaylaod } from "../../types";
import { getObjects, saveSession } from "../database/database";
import { db } from "../database/firebase";
import { sessionsEmitter } from "../events/events";

const getSession = (sessionPayload: SessionPaylaod) => {
  const session: Session = {
    title: sessionPayload.title,
    createdOn: Timestamp.now().toMillis(),
    lastOpenedOn: Timestamp.now().toMillis(),
    openCount: 0,
    itemType: "SESSION",
  };
  if (sessionPayload.tag) session.tag = sessionPayload.tag;
  if (sessionPayload.tabGroups) {
    session.tabGroups = sessionPayload.tabGroups;
  }
  if (sessionPayload.linkBundles) {
    session.linkBundles = sessionPayload.linkBundles;
  }
  if (sessionPayload.miscLinks) {
    session.miscLinks = sessionPayload.miscLinks;
  }
  return session;
};

export const getRecentSessions = async (count: number) => {
  const result = await getObjects({
    count: count,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "sessions",
  });
  return result;
};

export const getTimeGroupedSessions = async (count: number, offset: number) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection("sessions")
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
      .map((doc) => doc.data());

    const yesterday = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < yesterdayMillis &&
          doc.data().createdOn > dayBeforeYesterdayMillis
      )
      .map((doc) => doc.data());

    const earlierThisWeek = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < dayBeforeYesterdayMillis &&
          doc.data().createdOn > weekBeforeMillis
      )
      .map((doc) => doc.data());

    const earlierThisMonth = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < weekBeforeMillis &&
          doc.data().createdOn > monthBeforeMillis
      )
      .map((doc) => doc.data());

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

export const createSession = async (
  sessionPayload: SessionPaylaod
): Promise<QueryResult> => {
  const session = getSession(sessionPayload);
  const result: QueryResult = await saveSession(session);

  if (!result.errorMessage) {
    sessionsEmitter.emit("sessionSaved", result.data);
  }

  return result;
};

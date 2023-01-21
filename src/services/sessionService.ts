import { QueryResult, Session, SessionPaylaod } from "../../types";
import { getObjects, saveSession } from "../database/database";
import { sessionsEmitter } from "../events/events";

const getSession = (sessionPayload: SessionPaylaod) => {
  const session: Session = {
    title: sessionPayload.title,
    tag: sessionPayload.tag,
    createdOn: Date.now(),
    lastOpenedOn: Date.now(),
    openCount: 0,
  };
  if (sessionPayload.tabGroupLinks) {
    session.tabGroupLinks = sessionPayload.tabGroupLinks;
  }
  if (sessionPayload.linkBundleLinks) {
    session.linkBundleLinks = sessionPayload.linkBundleLinks;
  }
  return session;
};

export const getRecentSessions = async (count: number) => {
  const result = await getObjects({
    count: 10,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "sessions",
  });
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

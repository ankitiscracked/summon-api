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

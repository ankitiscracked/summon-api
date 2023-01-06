import { Session, SessionPaylaod } from "../../types";
import { saveSession } from "../database/database";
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

export const createSession = async (sessionPayload: SessionPaylaod) => {
  const session = getSession(sessionPayload);
  const result = await saveSession(session);

  if (!result.errorMessage) {
    console.log("emitting session event...");
    sessionsEmitter.emit("sessionSaved", result.data);
  }

  return result;
};

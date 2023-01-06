import { Link, Project, Session } from "../../types";
import { db } from "./firebase";
import { logger } from "../logger";

export const getLink = (linkId: string) => {};

export const saveLink = async (link: Link) => {
  let result: any = {};
  try {
    await db.collection("links").add(link);
    result.success = true;
  } catch (err) {
    logger.info("Error occurred while saving link to firebase");
    result.errorMessage =
      "Link could not be saved due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const saveLinks = (links: Link[]) => {};

export const deleteLink = (linkId: string) => {};

export const getSession = (sessionId: string) => {};

export const saveSession = async (session: Session) => {
  let result: any = {};
  try {
    const docRef = await db.collection("sessions").add(session);
    const docSnap = await docRef.get();
    result.success = true;
    result.data = docSnap.data();
    console.log("saved session: ", JSON.stringify(docSnap.data()));
  } catch (err) {
    logger.info("Error occurred while saving session\n", err);
    result.errorMessage =
      "Session could not be saved due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const updateSession = (sessionId: string, session: Session) => {};

export const deleteSession = (sessionId: string) => {};

export const getLinksInSession = (sessionId: string) => {};

export const addLinkToSession = (sessionId: string, link: Link) => {};

export const addLinksToSession = (sessionId: string, links: Link[]) => {};

export const deleteLinkInSession = (sessionId: string, linkId: string) => {};

export const deleteLinksInSession = (
  sessionId: string,
  linkIds: string[]
) => {};

export const getProject = (projectId: string) => {};

export const saveProject = async (project: Project) => {
  let result: any = {};
  try {
    await db.collection("projects").add(project);
    result.success = true;
  } catch (err) {
    logger.info("Error occurred while saving project");
    result.errorMessage =
      "Project could not be saved due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const getLinksInProject = (projectId: string) => {};

export const addLinkToProject = (projectId: string, link: Link) => {};

export const addLinksToProject = (projectId: string, links: Link[]) => {};

export const deleteLinkInProject = (projectId: string, linkId: string) => {};

export const deleteLinksInProject = (
  projectId: string,
  linkIds: string[]
) => {};

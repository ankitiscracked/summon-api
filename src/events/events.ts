import EventEmitter from "events";
import { Link, Project, Session } from "../../types";
import { getTypesenseClient } from "../search/typesense";

export const linksEmitter = new EventEmitter();
export const sessionsEmitter = new EventEmitter();
export const projectsEmitter = new EventEmitter();

linksEmitter.on("linkSaved", async (link: Link) => {
  try {
    await getTypesenseClient().collections("links").documents().create(link);
    console.log("Link indexed successfully");
  } catch (err) {
    console.log("Error occured while indexing link\n", err);
  }
});

sessionsEmitter.on("sessionSaved", async (session: Session) => {
  try {
    await getTypesenseClient()
      .collections("sessions")
      .documents()
      .create(session);
    console.log("Session indexed successfully");
  } catch (err) {
    console.log("Error occured while indexing session\n", err);
  }
});

projectsEmitter.on("projectSaved", async (project: Project) => {
  await getTypesenseClient().collections("project").documents().create(project);
});

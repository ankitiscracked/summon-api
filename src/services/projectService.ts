import { Project, ProjectPayload } from "../../types";
import { saveProject } from "../database/database";
import { projectsEmitter } from "../events/events";
import { Timestamp } from "firebase-admin/firestore";

const getProject = (projectPayload: ProjectPayload) => {
  const project: Project = {
    title: "",
    projectId: "",
    taskType: "",
    createdOn: Timestamp.now().toMillis(),
    lastOpenedOn: Timestamp.now().toMillis(),
  };
  return project;
};

export const createProject = async (projectPayload: ProjectPayload) => {
  const project = getProject(projectPayload);
  const result = await saveProject(project);

  if (!result.errorMessage) {
    projectsEmitter.emit("projectSaved", project);
  }
};

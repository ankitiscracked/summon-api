import { Project, ProjectPayload } from "../../types";
import { saveProject } from "../database/database";
import { projectsEmitter } from "../events/events";

const getProject = (projectPayload: ProjectPayload) => {
  const project: Project = {
    title: "",
    projectId: "",
    taskType: "",
    createdOn: Date.now(),
    lastOpenedOn: Date.now(),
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

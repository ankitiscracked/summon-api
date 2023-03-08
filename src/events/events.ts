import EventEmitter from "events";
import { logger } from "../logger";
import { resourceEventListeners } from "./listeners";

export const linksEmitter = new EventEmitter({ captureRejections: true });
export const sessionsEmitter = new EventEmitter({ captureRejections: true });

const resourceEmitters = {
  linkSaved: linksEmitter,
  sessionSaved: sessionsEmitter,
};

Object.keys(resourceEmitters).forEach((event) => {
  resourceEventListeners[event].forEach((callBack) =>
    resourceEmitters[event].on(event, callBack)
  );
});

linksEmitter.on("error", (error) => {
  logger.error(error, "Error occured on a Link operation");
});

sessionsEmitter.on("error", (error) => {
  logger.error(error, "Error occured on a Session operation");
});

import EventEmitter from "events";
import { logger } from "../logger";
import {
  LINKMIX_LINK_SAVED_EVENT,
  LINK_SAVED_EVENT,
  SESSION_LINK_SAVED_EVENT,
  SESSION_SAVED_EVENT,
  STREAM_LINK_SAVED_EVENT,
} from "../utils/constants";
import {
  nestedResourceEventListeners,
  resourceEventListeners,
} from "./listeners";

export const linksEmitter = new EventEmitter({ captureRejections: true });
export const sessionsEmitter = new EventEmitter({ captureRejections: true });
export const linkMixEmitter = new EventEmitter({ captureRejections: true });
export const streamEmitter = new EventEmitter({ captureRejections: true });

const resourceEmitters = {
  [LINK_SAVED_EVENT]: linksEmitter,
  [SESSION_SAVED_EVENT]: sessionsEmitter,
};

const nestedResourceEmitters = {
  [LINKMIX_LINK_SAVED_EVENT]: linkMixEmitter,
  [STREAM_LINK_SAVED_EVENT]: streamEmitter,
  [SESSION_LINK_SAVED_EVENT]: sessionsEmitter,
};

export const registerEventListeners = () => {
  Object.keys(resourceEmitters).map((event) => {
    resourceEventListeners[event].forEach((callBack) =>
      resourceEmitters[event].on(event, callBack)
    );
  });

  Object.keys(nestedResourceEmitters).map((event) => {
    nestedResourceEventListeners[event].forEach((callBack) =>
      nestedResourceEmitters[event].on(event, callBack)
    );
  });
};

linksEmitter.on("error", (error) => {
  logger.error(error, "Error occured on a Link operation");
});

sessionsEmitter.on("error", (error) => {
  logger.error(error, "Error occured on a Session operation");
});

linkMixEmitter.on("error", (error) => {
  logger.error(error, "Error occured on a Link mix operation");
});

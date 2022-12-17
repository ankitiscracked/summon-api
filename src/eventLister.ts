import { EventEmitter } from "stream";

export const registerListeners = (eventEmitter: EventEmitter) => {
  eventEmitter.on("linkSaved", () => {});
  eventEmitter.on("sessionSaved", () => {});
  eventEmitter.on("projectSaved", () => {});
  eventEmitter.on("importTwitterBookmarks", () => {});
};

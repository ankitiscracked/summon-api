import { set } from "lodash";
import {
  Link,
  Note,
  QueryResult,
  SaveStreamPayload,
  Stream,
  StreamResult,
  UpdateStream,
  UpdateStreamPayload,
} from "../../types";
import { db } from "../database/firebase";
import { logger } from "../logger";
import {
  LINK_COLLECTION,
  NOTES_COLLECTION,
  STREAMS_COLLECTION,
} from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import { addNote } from "./notesService";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { saveStandaloneLink } from "./linkService";

export const saveStream = async (payload: SaveStreamPayload) => {
  const result = <QueryResult>{};
  let noteId: string | undefined;
  try {
    if (payload.note) {
      const doc = await addNote(payload.note);
      noteId = doc.data.id;
    }

    let stream: Stream = {
      title: payload.title,
      userId: payload.userId,
      createdOn: Timestamp.now().toMillis(),
      updatedOn: Timestamp.now().toMillis(),
    };
    if (payload.linkIds) stream.linkIds = payload.linkIds;

    if (noteId) {
      stream.noteIds = Array.of(noteId);
    }

    await db.collection(STREAMS_COLLECTION).add(stream);
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while saving a stream.", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const updateStream = async (payload: UpdateStreamPayload) => {
  const result = <QueryResult>{};
  let noteId: string | undefined;
  let linkId: string | undefined;

  try {
    const stream = db.collection(STREAMS_COLLECTION).doc(payload.id);
    if (payload.note) {
      const doc = await addNote(payload.note);
      noteId = doc.data.id;
    }

    if (payload.link) {
      const link = { ...payload.link, userId: payload.userId };
      const doc = await saveStandaloneLink(link);
      linkId = doc.data.id;
    }

    const updateStream = {} as any;
    if (noteId) updateStream.noteIds = FieldValue.arrayUnion(noteId);
    if (linkId) updateStream.linkIds = FieldValue.arrayUnion(linkId);
    if (payload.linkIds)
      updateStream.linkIds = FieldValue.arrayUnion(payload.linkIds);
    updateStream.updatedOn = Timestamp.now().toMillis();

    await stream.update(updateStream);
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while saving a stream.", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getStream = async (streamId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .get();
    const stream = snapshot.data() as Stream;

    let streamResult = <StreamResult>{ title: stream.title };
    if (stream.linkIds) {
      const linkPromises = stream.linkIds.map((linkId) =>
        db.collection(LINK_COLLECTION).doc(linkId).get()
      );
      const snapshots = await Promise.all(linkPromises);
      streamResult.links = snapshots.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Link[];
    }

    if (stream.noteIds) {
      const notePromises = stream.noteIds.map((noteId) =>
        db.collection(NOTES_COLLECTION).doc(noteId).get()
      );
      const snapshots = await Promise.all(notePromises);
      streamResult.notes = snapshots.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as unknown as Note[];
    }

    result.data = streamResult;
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while getting a note.", streamId);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getAllStreams = async (userId: string, query?: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .where("title", ">=", query)
      .where("title", "<=", query + "\uf8ff")
      .get();
    result.data = snapshot.docs
      ?.map((doc) => ({ id: doc.id, ...doc.data() } as Stream))
      .map((stream) => ({
        id: stream.id,
        label: stream.title,
        value: stream.title,
      }));
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }
  return result;
};

export const getStreams = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while getting all streams for user id: ",
      userId
    );
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";

import { z } from "zod";
import {
  deleteSteamItems,
  deleteStream,
  getPagedStreamItems,
  getStreamOptions,
  getStreams,
  getTopStreams,
  publishStream,
  saveStream,
  saveStreamFromExistingItems,
  unpublishStream,
  updateNote,
  updateStream,
  updateStreamFromExistingItems,
} from "../services/streamsService";
import {
  SaveStreamFromExistingItemsPaylaod,
  SaveStreamPayload,
  UpdateStreamFromExistingItemsPaylaod,
  UpdateStreamPayload,
} from "../types/streamTypes";
import { sendResponse } from "../utils/apiUtils";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import {
  DeleteStreamItemsSchema,
  SaveStreamFromExistingItemsSchema,
  StreamNoteSchema,
  UpdateNoteSchema,
  UpdateStreamFromExistingItemsSchema,
} from "../validation/streamSchema";
import { StringLengthSchema } from "../validation/commonSchema";
import { logAndRethrowError } from "../utils/appUtils";

const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const result = await getStreams(req.body.userId);
    res.json(result);
  })
);

router.get(
  "/options",
  asyncHandler(async (req, res) => {
    const query = req.query.query as any;
    const result = await getStreamOptions(req.body.userId, query);
    res.json(result);
  })
);

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const result = await Promise.all([
        getTopStreams(req.body.userId),
        getStreams(req.body.userId),
      ]);
      const homePageStreams = {
        top: result[0],
        recent: result[1],
      };
      res.json(homePageStreams);
    } catch (error) {
      logAndRethrowError(error, "Failed to fetch homepages streams");
    }
  })
);

router.get(
  "/:streamId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const pageNumber = req.query.pageNumber as string;
    const userId = req.body.userId;
    const result = await getPagedStreamItems(
      streamId,
      parseInt(pageNumber),
      userId
    );
    res.json(result);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const stream = req.body as SaveStreamPayload;
    await saveStream(stream);
    res.sendStatus(200);
  })
);

router.post(
  "/migrate_items",
  asyncHandler(async (req, res) => {
    const payload = SaveStreamFromExistingItemsSchema.parse(req.body);
    await saveStreamFromExistingItems(payload);
    res.sendStatus(200);
  })
);

router.put(
  "/:streamId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const stream = req.body as UpdateStreamPayload;
    await updateStream(streamId, stream);
    res.sendStatus(200);
  })
);

router.put(
  "/:streamId/migrate_items",
  asyncHandler(async (req, res) => {
    const payload = UpdateStreamFromExistingItemsSchema.parse(req.body);
    const streamId = req.params.streamId;
    await updateStreamFromExistingItems(streamId, payload);
    res.sendStatus(200);
  })
);

router.delete(
  "/:streamId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    await deleteStream(streamId, req.body.userId);
    res.sendStatus(200);
  })
);

router.delete(
  "/:streamId/items",
  asyncHandler(async (req, res) => {
    const streamId = StringLengthSchema(25).parse(req.params.streamId);
    const payload = DeleteStreamItemsSchema.parse(req.body);

    await deleteSteamItems(streamId, payload.items, req.body.userId);
    res.sendStatus(200);
  })
);

router.put(
  "/:streamId/publish",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const result = await publishStream(streamId, req.body.userId);
    res.json(result);
  })
);

router.put(
  "/:streamId/unpublish",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    await unpublishStream(streamId, req.body.userId);
    res.sendStatus(200);
  })
);

router.patch(
  "/:streamId/note/:itemId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const itemId = req.params.itemId;

    const paylaod = UpdateNoteSchema.parse(req.body);
    await updateNote(streamId, itemId, paylaod, req.body.userId);
    res.sendStatus(200);
  })
);

export default router;

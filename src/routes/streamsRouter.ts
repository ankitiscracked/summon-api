import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";

import {
  deleteSteamItems,
  deleteStream,
  getPagedStreamItems,
  getStream,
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
import { QueryResult } from "../types/apiTypes";
import {
  SaveStreamFromExistingItemsPaylaod,
  SaveStreamPayload,
  UpdateStreamFromExistingItemsPaylaod,
  UpdateStreamPayload,
} from "../types/streamTypes";
import { sendResponse } from "../utils/apiUtils";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import {
  StreamNoteSchema,
  validateRequest,
  UpdateStreamFromExistingItemsSchema,
} from "../validation/apiSchema";
import { z } from "zod";

const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    let result: QueryResult;
    const query = req.query.query as any;
    if (!query) {
      result = await getStreams(req.body.userId);
    } else {
      result = await getStreamOptions(req.body.userId, query);
    }
    sendResponse(result, res);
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
      const homePageLinks = {
        top: result[0].data,
        recent: result[1].data,
      };
      res.status(200).json(homePageLinks);
    } catch (error) {
      res.status(500).send(INTERNAL_SERVER_ERROR);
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
    const result = await saveStream(stream);
    sendResponse(result, res);
  })
);

router.post(
  "/migrate_items",
  asyncHandler(async (req, res) => {
    validateRequest(UpdateStreamFromExistingItemsSchema, req.body, req, res);
    const payload = req.body as SaveStreamFromExistingItemsPaylaod;
    const result = await saveStreamFromExistingItems(payload);
    sendResponse(result, res);
  })
);

router.put(
  "/:streamId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const stream = req.body as UpdateStreamPayload;
    const result = await updateStream(streamId, stream);
    sendResponse(result, res);
  })
);

router.put(
  "/:streamId/migrate_items",
  asyncHandler(async (req, res) => {
    validateRequest(UpdateStreamFromExistingItemsSchema, req.body, req, res);
    const payload = req.body as UpdateStreamFromExistingItemsPaylaod;
    const streamId = req.params.streamId;
    const result = await updateStreamFromExistingItems(streamId, payload);
    sendResponse(result, res);
  })
);

router.put(
  "/:streamId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const result = await deleteStream(streamId);
    sendResponse(result, res);
  })
);

router.delete(
  "/:streamId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const result = await deleteStream(streamId);
    sendResponse(result, res);
  })
);

router.delete(
  "/:streamId/items",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const result = await deleteSteamItems(streamId, req.body.items);
    sendResponse(result, res);
  })
);

router.put(
  "/:streamId/publish",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const result = await publishStream(streamId, req.body.userId);
    sendResponse(result, res);
  })
);

router.put(
  "/:streamId/unpublish",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const result = await unpublishStream(streamId, req.body.userId);
    sendResponse(result, res);
  })
);

router.patch(
  "/:streamId/note/:itemId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const itemId = req.params.itemId;
    validateRequest(
      z.object({
        itemType: z.enum(["LINK", "IMAGE", "SNIPPET"]),
        note: StreamNoteSchema,
      }),
      req.body,
      req,
      res
    );
    const result = await updateNote(streamId, itemId, req.body);
    sendResponse(result, res);
  })
);

export default router;

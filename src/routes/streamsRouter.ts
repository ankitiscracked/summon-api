import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";

import {
  deleteStream,
  getStreamOptions,
  getStream,
  getStreams,
  getTopStreams,
  saveStream,
  updateStream,
} from "../services/streamsService";
import { sendResponse } from "../utils/apiUtils";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import { QueryResult } from "../types/apiTypes";
import { SaveStreamPayload, UpdateStreamPayload } from "../types/streamTypes";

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
    const result = await getStream(streamId);
    sendResponse(result, res);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const stream = req.body as SaveStreamPayload;
    console.log("stream payload: ", stream);
    const result = await saveStream(stream);
    sendResponse(result, res);
  })
);

router.put(
  "/:streamId",
  asyncHandler(async (req, res) => {
    const streamId = req.params.streamId;
    const stream = req.body as UpdateStreamPayload;
    console.log("stream paylaod: ", stream);
    const result = await updateStream(streamId, stream);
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

export default router;

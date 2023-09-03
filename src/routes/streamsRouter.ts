import express, { Router } from "express";
import asyncHandler from "express-async-handler";
import { sendResponse } from "../utils/routerUtils";
import {
  getAllStreams,
  getStream,
  getStreams,
  saveStream,
  updateStream,
} from "../services/streamsService";
import { QueryResult, UpdateStreamPayload } from "../../types";
import { update } from "lodash";
import { updateSession } from "../database/database";

const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    let result: QueryResult;
    const query = req.query.query as any;
    if (!query) {
      result = await getStreams(req.body.userId);
    } else {
      result = await getAllStreams(req.body.userId, query);
    }
    sendResponse(result, res);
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
    const stream = req.body;
    const result = await saveStream(stream);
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

export default router;

import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";

import {
  addTelegramUser,
  deleteTelegramUser,
  getTelegramUser,
} from "../services/appService";
import {
  getAllTagsByAlphabets,
  getTagOptions,
  getTags,
  getTopTags,
} from "../services/tagService";
import {
  getAllTopicsByAlphabets,
  getTopTopics,
  getTopicOptions,
  getTopics,
} from "../services/topicService";
import { QueryResult } from "../types/apiTypes";
import { sendResponse } from "../utils/apiUtils";

const router: Router = express.Router();

router.get(
  "/tags/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTagsByAlphabets(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/topics/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTopicsByAlphabets(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/topics",
  asyncHandler(async (req: Request, res: Response) => {
    const query = req.query.query as any;
    let result: QueryResult;
    if (!query) {
      result = await getTopics(req.body.userId);
    } else {
      result = await getTopicOptions(req.body.userId, query);
    }
    sendResponse(result, res);
  })
);

router.get(
  "/tags",
  asyncHandler(async (req: Request, res: Response) => {
    const query = req.query.query as any;
    let result: QueryResult;
    if (!query) {
      result = await getTags(req.body.userId);
    } else {
      result = await getTagOptions(req.body.userId, query);
    }
    sendResponse(result, res);
  })
);

router.get(
  "/topics/top",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTopTopics(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/tags/top",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTopTags(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/telegram_users",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTelegramUser(req.body.userId);
    sendResponse(result, res);
  })
);

router.post(
  "/telegram_users",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await addTelegramUser(req.body);
    sendResponse(result, res);
  })
);

router.delete(
  "/telegram_users",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await deleteTelegramUser(req.body.userId);
    sendResponse(result, res);
  })
);

export default router;

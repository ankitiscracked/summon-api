import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getRecentLinks } from "../services/linkService";
import { getRecentSessions } from "../services/sessionService";
import { getRecentTags } from "../services/tagService";
import { getRecentTopics } from "../services/topicService";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import { sendResponse } from "../utils/routerUtils";

const router: Router = express.Router();

router.get(
  "/objects",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const userId = req.body.userId;
      Promise.all([
        await getRecentLinks(10, userId),
        await getRecentSessions(10, userId),
        await getRecentTopics(10, userId),
        await getRecentTags(10, userId),
      ]).then((result) => {
        const recentObjects = {
          recentLinks: result[0],
          recentSessions: result[1],
          recentTopics: result[2],
          recentTags: result[3],
        };
        res.status(200).json(recentObjects);
      });
    } catch (error) {
      res.status(500).send(INTERNAL_SERVER_ERROR);
    }
  })
);

router.get(
  "/links",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentLinks(10, req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/sessions",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentSessions(10, req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/topics",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentTopics(10, req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/tags",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentTags(10, req.body.userId);
    sendResponse(result, res);
  })
);

export default router;

import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getRecentLinks } from "../services/linkService";
import { getRecentSessions } from "../services/sessionService";
import { getRecentTags } from "../services/tagService";
import { getRecentTopics } from "../services/topicService";

const router: Router = express.Router();

router.get(
  "/objects",
  asyncHandler(async (req: Request, res: Response) => {
    console.log("running in recent objects...");
    Promise.all([
      await getRecentLinks(10),
      await getRecentSessions(10),
      await getRecentTopics(10),
      await getRecentTags(10),
    ]).then((result) => {
      console.log("result: \n", result);
      const recentObjects = {
        recentLinks: result[0],
        recentSessions: result[1],
        recentTopics: result[2],
        recentTags: result[3],
      };
      res.status(200).json(recentObjects);
    });
  })
);

router.get(
  "/links",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentLinks(10);
    if (result.success) {
      res.status(200).send(result.data);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/sessions",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentSessions(10);
    if (result.success) {
      res.status(200).send(result.data);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/topics",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentTopics(10);
    if (result.success) {
      res.status(200).send(result.data);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/tags",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getRecentTags(10);
    if (result.success) {
      res.status(200).send(result.data);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

export default router;

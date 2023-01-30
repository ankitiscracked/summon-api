import express, { Request, Response, Router } from "express";
const router: Router = express.Router();
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import {
  createSession,
  getTimeGroupedSessions,
} from "../services/sessionService";

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      console.log("request received...");
      const result = await Promise.all([
        getPins("SESSION", 10),
        getTimeGroupedSessions(100),
      ]);
      const homePageLinks = {
        pinned: result[0].data,
        timeGroupedSessions: result[1].data,
      };
      res.status(200).send(homePageLinks);
    } catch (error) {
      console.log(error);
    }
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    // todo: validate request
    const payload = req.body;
    const result = await createSession(payload);
    if (result.success) {
      res.status(200).send("Session has been saved.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

export default router;

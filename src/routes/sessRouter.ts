import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import {
  createSession,
  getTimeGroupedSessions,
} from "../services/sessionService";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import {
  getHomepageSessionsSchema,
  validateRequest,
} from "../validation/validation";

const router: Router = express.Router();

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(getHomepageSessionsSchema, req, res);
    try {
      const result = await Promise.all([
        getPins("SESSION", 10),
        getTimeGroupedSessions(
          parseInt(req.query.count as any),
          parseInt(req.query.offset as any)
        ),
      ]);
      const homePageLinks = {
        pinned: result[0].data,
        timeGroupedSessions: result[1].data,
      };
      res.status(200).send(homePageLinks);
    } catch (error) {
      res.status(500).send(INTERNAL_SERVER_ERROR);
    }
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    // todo: validate request
    const payload = req.body;
    const result = await createSession(payload);

    result.errorCode
      ? res.status(result.errorCode).send(result.errorMessage)
      : res.status(201).send("Session has been saved.");
  })
);

export default router;

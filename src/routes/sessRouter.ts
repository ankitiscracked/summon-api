import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { z } from "zod";
import {
  deleteSession,
  getPagedSessions,
  getSessions,
  saveSession,
  updateSession,
} from "../services/sessionService";
import {
  SessionSchema,
  UpdateSessionSchema,
} from "../validation/sessionSchema";

const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getSessions(req.body.userId);
    res.json(result);
  })
);

router.get(
  "/paged",
  asyncHandler(async (req: Request, res: Response) => {
    const pageNumber = z
      .string()
      .transform((val) => parseInt(val))
      .parse(req.query.pageNumber);

    const result = await getPagedSessions(pageNumber, req.body.userId);
    res.json(result);
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = SessionSchema.parse(req.body);
    await saveSession(payload);
    res.sendStatus(200);
  })
);

router.put(
  "/:sessionId",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = UpdateSessionSchema.parse(req.body);
    await updateSession(payload, req.params.sessionId, req.body.userId);
    res.sendStatus(200);
  })
);

router.delete(
  "/:sessionId",
  asyncHandler(async (req: Request, res: Response) => {
    const sessionId = req.params.sessionId;
    await deleteSession(sessionId, req.body.userId);
    res.sendStatus(200);
  })
);

export default router;

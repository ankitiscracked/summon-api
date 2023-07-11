import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { sendResponse } from "../utils/routerUtils";
import {
  getLinkMix,
  getLinkMixes,
  getLinkMixesBySections,
  saveLinkMix,
} from "../services/linkMixService";

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinkMixes(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/sections",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinkMixesBySections(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinkMix(req.params.id);
    sendResponse(result, res);
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await saveLinkMix(req.body);
    sendResponse(result, res);
  })
);

export default router;

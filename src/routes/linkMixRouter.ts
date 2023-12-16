import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { sendResponse } from "../utils/apiUtils";
import {
  getAllLinkMixes,
  getLinkMix,
  getLinkMixes,
  getLinkMixesBySections,
  saveLinkMix,
  updateLinkMix,
} from "../services/linkMixService";
import { QueryResult } from "../types/apiTypes";

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    let result: QueryResult;
    const query = req.query.query as any;
    if (!query) {
      result = await getLinkMixes(req.body.userId);
    } else {
      result = await getAllLinkMixes(req.body.userId, query);
    }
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

router.put(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await updateLinkMix({
      linkMixId: req.params.id,
      ...req.body,
    });
    sendResponse(result, res);
  })
);

export default router;

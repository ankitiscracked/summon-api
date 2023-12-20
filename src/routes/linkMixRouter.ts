import express, { Request, Response, response } from "express";
import asyncHandler from "express-async-handler";
import {
  deleteLinkMixLink,
  getAllLinkMixeOptions,
  getLinkMix,
  getLinkMixes,
  getTopLinkMixes,
  saveLinkMix,
  updateLinkMix,
} from "../services/linkMixService";
import { QueryResult } from "../types/apiTypes";
import { sendResponse } from "../utils/apiUtils";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import {
  SaveLinkMixSchema,
  UpdateLinkMixSchema,
  validateRequest,
} from "../validation/apiSchema";
import { ItemType } from "../types/commonTypes";

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    let result: QueryResult;
    const query = req.query.query as any;
    if (!query) {
      result = await getLinkMixes(req.body.userId);
    } else {
      result = await getAllLinkMixeOptions(req.body.userId, query);
    }
    sendResponse(result, res);
  })
);

router.get(
  "/sections",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const result = await Promise.all([
        getTopLinkMixes(req.body.userId),
        getLinkMixes(req.body.userId),
      ]);

      const linkMixesBySections = {
        top: result[0].data,
        recent: result[1].data,
      };
      res.status(200).json(linkMixesBySections);
    } catch (error) {
      res.status(500).send(INTERNAL_SERVER_ERROR);
    }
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
    validateRequest(SaveLinkMixSchema, req.body, req, res);
    const result = await saveLinkMix(req.body);
    sendResponse(result, res);
  })
);

router.put(
  "/:linkMixId",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(UpdateLinkMixSchema, req.body, req, res);
    const result = await updateLinkMix(req.params.linkMixId, req.body);
    sendResponse(result, res);
  })
);

router.delete(
  "/:linkMixId/links/:linkId",
  asyncHandler(async (req: Request, res: Response) => {
    const itemType = req.query.itemType as ItemType;
    const result = await deleteLinkMixLink(
      req.params.linkMixId,
      req.params.linkId,
      itemType
    );
    sendResponse(result, res);
  })
);

export default router;

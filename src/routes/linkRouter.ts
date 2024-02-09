import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import {
  deleteLink,
  getLinks,
  getPagedLinks,
  getPinnedLinks,
  pinLink,
  saveLink,
  unpinLink,
  updateLink,
} from "../services/linkService";
import { sendResponse } from "../utils/apiUtils";
import { INTERNAL_SERVER_ERROR, LINK } from "../utils/constants";
import { LinkSchema, UpdateLinkSchema } from "../validation/linkSchema";

const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinks(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    // GetSchema, req.query, req, res);

    try {
      const result = await Promise.all([
        getPins(LINK, 10, req.body.userId),
        getPagedLinks(parseInt(req.query.pageNumber as any), req.body.userId),
      ]);
      const homePageLinks = {
        pinned: result[0].data,
        timed: result[1].data,
        nextPage: result[1].nextPage,
      };
      res.status(200).json(homePageLinks);
    } catch (error) {
      res.status(500).send(INTERNAL_SERVER_ERROR);
    }
  })
);

router.get(
  "/pinned",
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.body.userId;
    const result = await getPinnedLinks(userId);
    res.status(200).json(result);
  })
);

router.post(
  "/pinned",
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.body.userId;
    const linkId = req.body.linkId;
    await pinLink(linkId, userId);
  })
);

router.delete(
  "/pinned/:pinnedLinkId",
  asyncHandler(async (req: Request, res: Response) => {
    const pinnedLinkId = req.body.pinnedLinkId;
    await unpinLink(pinnedLinkId);
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    await LinkSchema.parseAsync(req.body);
    const payload = req.body;
    const result = await saveLink(payload);
    sendResponse(result, res);
  })
);

router.put(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    await UpdateLinkSchema.parseAsync(req.body);
    const payload = req.body;
    const result = await updateLink(payload);
    sendResponse(result, res);
  })
);

router.delete(
  "/:linkId",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await deleteLink(req.params.linkId);
    sendResponse(result, res);
  })
);

export default router;

import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { z } from "zod";
import {
  bulkDeleteLinks,
  deleteLink,
  getLinks,
  getPagedLinks,
  getPinnedLinks,
  pinLink,
  saveLink,
  unpinLink,
} from "../services/linkService";
import { StringLengthSchema } from "../validation/commonSchema";
import { LinkSchema } from "../validation/linkSchema";

const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinks(req.body.userId);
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
    const result = await getPagedLinks(pageNumber, req.body.userId);
    res.json(result);
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = LinkSchema.parse(req.body);
    await saveLink(payload);
    res.sendStatus(200);
  })
);

router.delete(
  "/bulk",
  asyncHandler(async (req: Request, res: Response) => {
    const linkIds = z
      .object({
        linkIds: z
          .string()
          .array()
          .refine((val) => val.length > 0),
      })
      .parse(req.body).linkIds;

    await bulkDeleteLinks(linkIds);
    res.sendStatus(200);
  })
);

router.delete(
  "/:linkId",
  asyncHandler(async (req: Request, res: Response) => {
    const linkId = StringLengthSchema(25).parse(req.params.linkId);
    await deleteLink(linkId, req.body.userId);
    res.sendStatus(200);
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
    res.sendStatus(200);
  })
);

router.delete(
  "/pinned/:pinnedLinkId",
  asyncHandler(async (req: Request, res: Response) => {
    const pinnedLinkId = req.body.pinnedLinkId;
    await unpinLink(pinnedLinkId);
    res.sendStatus(200);
  })
);

export default router;

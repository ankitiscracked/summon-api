import express, { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import { z } from "zod";
import {
  delelteLinkmixLinks,
  deleteLinkMix,
  getAllLinkMixOptions,
  getCoverImageUrl,
  getLinkMixes,
  getPagedMixLinks,
  getTopLinkMixes,
  publishLinkmix,
  saveLinkMix,
  saveLinkMixFromExistingLinks,
  unpublishLinkmix,
  updateLinkMix,
  updateLinkMixFromExistingLinks,
  updateNote,
} from "../services/linkMixService";
import { QueryResult } from "../types/apiTypes";
import { sendResponse } from "../utils/apiUtils";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import { NoteSchema } from "../validation/commonSchema";
import {
  SaveLinkMixSchema,
  UpdateLinkMixSchema,
} from "../validation/linkmixSchema";

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    let result: QueryResult;
    const query = req.query.query as any;
    if (!query) {
      result = await getLinkMixes(req.body.userId);
    } else {
      result = await getAllLinkMixOptions(req.body.userId, query);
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
  "/:mixId",
  asyncHandler(async (req: Request, res: Response) => {
    const mixId = req.params.mixId;
    const pageNumber = req.query.pageNumber as string;
    const userId = req.body.userId;
    const result = await getPagedMixLinks(mixId, parseInt(pageNumber), userId);
    res.json(result);
  })
);

router.get(
  "/:id/cover_image",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getCoverImageUrl(req.params.id);
    sendResponse(result, res);
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    await SaveLinkMixSchema.parseAsync(req.body);
    const result = await saveLinkMix(req.body);
    sendResponse(result, res);
  })
);

router.post(
  "/migrate_links",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await saveLinkMixFromExistingLinks(req.body);
    sendResponse(result, res);
  })
);

router.put(
  "/:linkMixId",
  asyncHandler(async (req: Request, res: Response) => {
    UpdateLinkMixSchema.parseAsync(req.body);
    const result = await updateLinkMix(req.params.linkMixId, req.body);
    sendResponse(result, res);
  })
);

router.put(
  "/:linkMixId/migrate_links",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await updateLinkMixFromExistingLinks(
      req.params.linkMixId,
      req.body
    );
    sendResponse(result, res);
  })
);

router.delete(
  "/:linkMixId",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await deleteLinkMix(req.params.linkMixId);
    sendResponse(result, res);
  })
);

router.delete(
  "/:linkMixId/links",
  asyncHandler(async (req: Request, res: Response) => {
    const linkIds = req.body.linkIds;
    const result = await delelteLinkmixLinks(req.params.linkMixId, linkIds);
    sendResponse(result, res);
  })
);

router.put(
  "/:mixId/publish",
  asyncHandler(async (req, res) => {
    const mixId = req.params.mixId;
    const result = await publishLinkmix(mixId, req.body.userId);
    sendResponse(result, res);
  })
);

router.put(
  "/:mixId/unpublish",
  asyncHandler(async (req, res) => {
    const mixid = req.params.mixId;
    const result = await unpublishLinkmix(mixid, req.body.userId);
    sendResponse(result, res);
  })
);

router.patch(
  "/:mixId/note/:linkId",
  asyncHandler(async (req, res) => {
    const mixId = req.params.mixId;
    const linkId = req.params.linkId;

    await z
      .object({
        note: NoteSchema,
      })
      .parseAsync(req.body);

    await updateNote(mixId, linkId, req.body);
    res.status(200).send();
  })
);

export default router;

import express, { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import {
  delelteLinkmixLinks,
  deleteLinkMix,
  getCoverImageUrl,
  getLinkMixOptions,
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
import { sendResponse } from "../utils/apiUtils";
import { NoteSchema } from "../validation/commonSchema";
import {
  MigrateLinksSchema,
  SaveLinkMixSchema,
  UpdateLinkMixSchema,
} from "../validation/linkmixSchema";

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinkMixes(req.body.userId);
    res.json(result);
  })
);

router.get(
  "/options",
  asyncHandler(async (req: Request, res: Response) => {
    const query = req.query.query as any;
    const result = await getLinkMixOptions(req.body.userId, query);
    res.json(result);
  })
);

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await Promise.all([
      getTopLinkMixes(req.body.userId),
      getLinkMixes(req.body.userId),
    ]);

    const homepageLinkMixes = {
      top: result[0],
      recent: result[1],
    };
    res.json(homepageLinkMixes);
  })
);

router.get(
  "/:mixId",
  asyncHandler(async (req: Request, res: Response) => {
    const mixId = req.params.mixId;
    const pageNumber = req.query.pageNumber as string;
    const userId = req.body.userId as string;
    const result = await getPagedMixLinks(mixId, parseInt(pageNumber), {
      userId: userId,
    });
    res.json(result);
  })
);

router.get(
  "/:id/cover_image",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getCoverImageUrl(req.params.id);
    res.json(result);
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const paylaod = SaveLinkMixSchema.parse(req.body);
    await saveLinkMix(paylaod);
    res.sendStatus(200);
  })
);

router.post(
  "/migrate_links",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = MigrateLinksSchema.parse(req.body);
    await saveLinkMixFromExistingLinks(payload);
    res.sendStatus(200);
  })
);

router.put(
  "/:mixId",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = UpdateLinkMixSchema.parse(req.body);
    await updateLinkMix(req.params.mixId, payload, req.body.userId);
    res.sendStatus(200);
  })
);

router.put(
  "/:linkMixId/migrate_links",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = MigrateLinksSchema.parse(req.body);
    await updateLinkMixFromExistingLinks(req.params.linkMixId, payload);
    res.sendStatus(200);
  })
);

router.delete(
  "/:linkMixId",
  asyncHandler(async (req: Request, res: Response) => {
    await deleteLinkMix(req.params.linkMixId, req.body.userId);
    res.sendStatus(200);
  })
);

router.delete(
  "/:linkMixId/links",
  asyncHandler(async (req: Request, res: Response) => {
    const linkIds = req.body.linkIds;
    await delelteLinkmixLinks(req.params.linkMixId, linkIds, req.body.userId);
    res.sendStatus(200);
  })
);

router.put(
  "/:mixId/publish",
  asyncHandler(async (req, res) => {
    const mixId = req.params.mixId;
    await publishLinkmix(mixId, req.body.userId);
    res.sendStatus(200);
  })
);

router.put(
  "/:mixId/unpublish",
  asyncHandler(async (req, res) => {
    const mixid = req.params.mixId;
    await unpublishLinkmix(mixid, req.body.userId);
    res.sendStatus(200);
  })
);

router.patch(
  "/:mixId/note/:linkId",
  asyncHandler(async (req, res) => {
    const mixId = req.params.mixId;
    const linkId = req.params.linkId;
    const paylaod = NoteSchema.parse(req.body);
    await updateNote(mixId, linkId, paylaod, req.body.userId);
    res.sendStatus(200);
  })
);

export default router;

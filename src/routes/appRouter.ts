import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { Link, LinkBundle } from "../../types";
import { addToInbox } from "../services/appService";
import {
  createLinkBundle,
  getLinkBundle,
  getLinkBundles,
} from "../services/linkService";
import { getAllTagsByAlphabets } from "../services/tagService";
import { getAllTopicsByAlphabets } from "../services/topicService";
const router: Router = express.Router();

router.post(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    const inboxObject = req.body;
    const result = await addToInbox(inboxObject);

    if (result.success) {
      res.status(200).send("Object has been saved.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/link_bundles",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinkBundles();

    if (result.success) {
      res.status(200).send(result);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/link_bundles/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const linkBundleId = req.params.id;
    const result = await getLinkBundle(linkBundleId);

    if (result.success) {
      res.status(200).send(result);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.post(
  "/link_bundles",
  asyncHandler(async (req: Request, res: Response) => {
    const linkBundle = req.body as LinkBundle;
    const result = await createLinkBundle(linkBundle);

    if (result.success) {
      res.status(200).send("Link bundle has been created.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/tags/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTagsByAlphabets();

    if (result.success) {
      res.status(200).send(result);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/topics/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTopicsByAlphabets();

    if (result.success) {
      res.status(200).send("Link bundle has been created.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

export default router;

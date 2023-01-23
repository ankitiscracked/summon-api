import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { Link } from "../../types";
import { addToInbox } from "../services/appService";
import { createLinkBundle } from "../services/linkService";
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

router.post(
  "/link_bundle",
  asyncHandler(async (req: Request, res: Response) => {
    const linkIds = req.body as string[];
    const result = await createLinkBundle(linkIds);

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
      res.status(200).send("Link bundle has been created.");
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

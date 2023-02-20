import express, { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import {
  getFuzzySearchResults,
  getSearchResults,
} from "../services/searchService";
import { sendResponse } from "../utils/routerUtils";
const router = express.Router();

router.get("/", async (req: Request, res: Response) => {
  const tag = req.query.tag as string;
  const result = await getSearchResults(tag);
  sendResponse(result, res);
});

router.post(
  "/commandbar",
  asyncHandler(async (req: Request, res: Response) => {
    // todo: add request payload validation
    const searchString = req.body.query;
    const searchResult = await getFuzzySearchResults(searchString);

    console.log("searching...");

    if (searchResult.errorMessage) {
      res.status(500).send(searchResult.errorMessage);
    }

    res.status(200).send(searchResult);
  })
);

export default router;

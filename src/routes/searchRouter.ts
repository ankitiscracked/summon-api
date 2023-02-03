import express, { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import { getFuzzySearchResults } from "../services/searchService";
const router = express.Router();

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

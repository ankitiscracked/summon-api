import express, { Request, Response } from "express";
import { getFuzzySearchResults } from "../services/searchService";
import { typesenseClient } from "./search/typesense";
import asyncHandler from "express-async-handler";
const router = express.Router();

router.post(
  "/command/fuzzy",
  asyncHandler(async (req: Request, res: Response) => {
    // todo: add request payload validation
    const searchString = req.body.searchString;
    const searchResult = await getFuzzySearchResults(searchString);

    if (searchResult.error) {
      res.status(500).send(error.message);
    }

    res.status(200).send(searchResult);
  })
);

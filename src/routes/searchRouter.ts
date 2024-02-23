import express, { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import { SearchParamsSchema } from "../validation/commonSchema";
import { getSearchResults } from "../services/searchService";

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    console.log(req.query);
    const payload = SearchParamsSchema.parse(req.query);
    const result = await getSearchResults(payload, req.body.userId);
    res.json(result);
  })
);

export default router;

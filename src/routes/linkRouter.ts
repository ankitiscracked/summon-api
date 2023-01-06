import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { saveStandaloneLink } from "../services/linkService";
const router: Router = express.Router();

router.get("/", (req: Request, res: Response) => {});

router.get("/:linkId", (req: Request, res: Response) => {});

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    // todo: validate request
    const payload = req.body;
    const result = await saveStandaloneLink(payload);
    if (result.success) {
      res.status(200).send("Link has been saved.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.post("/:linkId", (req: Request, res: Response) => {});

export default router;

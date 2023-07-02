import express, { Router } from "express";
import asyncHandler from "express-async-handler";
import { addNote, getNote } from "../services/notesService";
import { sendResponse } from "../utils/routerUtils";

const router: Router = express.Router();

router.get(
  "/:linkId",
  asyncHandler(async (req, res) => {
    const linkId = req.params.linkId;
    const result = await getNote(linkId);
    sendResponse(result, res);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const note = req.body;
    const result = await addNote(note);
    sendResponse(result, res);
  })
);

export default router;

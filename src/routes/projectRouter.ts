import express, { Express, Request, Response, Router } from "express";

const router: Router = express.Router();

router.get("/", (req: Request, res: Response) => {});

router.get("/:linkId", (req: Request, res: Response) => {});

router.post("/", (req: Request, res: Response) => {});

router.post("/:linkId", (req: Request, res: Response) => {});

export default router;

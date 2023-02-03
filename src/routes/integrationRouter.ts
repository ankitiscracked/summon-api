import express, { Request, Response, Router } from "express";
import ash from "express-async-handler";
import { DataSourcePayload } from "../../types";
import {
  getDataSource,
  registerDataSource,
} from "../services/integrationService";

const router = express.Router();

router.post(
  "/",
  ash(async (req: Request, res: Response) => {
    const payload = req.body as DataSourcePayload;
    const result = await registerDataSource(payload);

    if (result.success) {
      res.status(200).send("Data source has been registered.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/",
  ash(async (req: Request, res: Response) => {
    const serviceName = req.query.serviceName as any;
    const result = await getDataSource(serviceName);

    if (result.success) {
      res.status(200).send(result.data);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

export default router;

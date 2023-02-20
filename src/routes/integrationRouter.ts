import express, { Request, Response } from "express";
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

    result.errorCode
      ? res.status(result.errorCode).send(result.errorMessage)
      : res.status(201).send("Datasource has been registered");
  })
);

router.get(
  "/",
  ash(async (req: Request, res: Response) => {
    const serviceName = req.query.serviceName as any;
    const result = await getDataSource(serviceName);

    result.errorCode
      ? res.status(result.errorCode).send(result.errorMessage)
      : res.status(201).send(result.data);
  })
);

export default router;

import { NextFunction, Request, Response } from "express";
import { logger } from "../logger";

export const requestUrlLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.info(`${req.method}: ${req.url} `);
  next();
  logger.info("Request completed");
};

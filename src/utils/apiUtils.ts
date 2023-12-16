import { Response } from "express";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";

export const populateError = (incoming: QueryResult, outgoing: QueryResult) => {
  outgoing.errorCode = incoming.errorCode;
  outgoing.errorMessage = incoming.errorMessage;
};

export const setCreateParams = (
  result: QueryResult,
  resource: string,
  data: any
) => {
  result.successCode = 201;
  result.data = data;
  result.confirmationMessage = `${
    resource.charAt(0) + resource.slice(1).toLowerCase()
  } has been saved.`;
};

export const setErrorParams = (result: QueryResult, resource: string) => {
  result.errorCode = 500;
  result.errorMessage = `${
    resource.charAt(0) + resource.slice(1).toLowerCase()
  } couldn't be saved due to an internal error`;
};

export const sendResponse = (
  result: QueryResult,
  res: Response,
  confirmationMessage?: string
) => {
  result.errorCode
    ? res.status(result.errorCode).send(result.errorMessage)
    : result.data
    ? res.status(200).json(result.data)
    : res
        .status(result.successCode)
        .send(
          confirmationMessage ? confirmationMessage : result.confirmationMessage
        );
};

export const logCreateError = (error: any, resource: string, data: any) => {
  const resourceName = resource.charAt(0) + resource.slice(1).toLowerCase();
  logger.error(error, `Error occured while saving ${resourceName}`, data);
};

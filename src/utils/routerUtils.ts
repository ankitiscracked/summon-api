import { Response } from "express";
import { QueryResult } from "../../types";

export const populateError = (incoming: QueryResult, outgoing: QueryResult) => {
  outgoing.errorCode = incoming.errorCode;
  outgoing.errorMessage = incoming.errorMessage;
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

import { Request, Response } from "express";
import { AnyZodObject, z, ZodError } from "zod";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";

export const getInboxSchema = z.object({
  count: z.string().refine(
    async (val) => parseInt(val) <= 50,
    (val) => ({ message: `count can't be more than 50 😔. provided: ${val}` })
  ),
  offset: z.string().refine(
    async (val) => parseInt(val) >= 0,
    (val) => ({ message: `offset can't be less than 0 😅. provided: ${val}` })
  ),
});

export const getHomepageLinksSchema = getInboxSchema;
export const getHomepageSessionsSchema = getInboxSchema;

export const validateRequest = async (
  schema: AnyZodObject,
  req: Request,
  res: Response
) => {
  try {
    await schema.parseAsync(req.query);
  } catch (err) {
    if (err instanceof ZodError) {
      res.status(400).send(err.errors.map((e) => e.message).join("\n"));
    }

    res.status(500).send(INTERNAL_SERVER_ERROR);
  }
};

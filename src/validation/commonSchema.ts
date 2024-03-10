import { z } from "zod";
import {
  LINK,
  LINKMIX,
  LINKMIX_LINK,
  SESSION,
  STREAM_LINK,
  TAG,
  TOPIC,
} from "../utils/constants";

const OffsetSchema = (offset: number) =>
  z.string().refine(
    async (val) => parseInt(val) >= offset,
    (val) => ({ message: `offset can't be less than 0 😅. provided: ${val}` })
  );

export const StringLengthSchema = (length: number) =>
  z.string().refine((val) => val && val.length <= length);

export const StringArrayLengthSchema = (length: number) =>
  z
    .string()
    .array()
    .refine(
      (val) => val && val.length <= length,
      (val) => ({})
    );

export const ItemTypeSchema = z.enum([
  LINK,
  SESSION,
  TAG,
  TOPIC,
  LINKMIX,
  LINKMIX_LINK,
  STREAM_LINK,
]);

export const CountSchema = (count: number) =>
  z.string().refine(
    async (val) => parseInt(val) <= count,
    (val) => ({ message: `count can't be more than 50 😔. provided: ${val}` })
  );

export const NoteSchema = z.object({
  chunks: z.string().array(),
});

export const GetSchema = z.object({
  count: CountSchema(50),
  offset: OffsetSchema(0),
});

export const UrlSchema = z.object({
  url: z.string().url({ message: "Provided string is not a valid URL" }),
});

export const SearchParamsSchema = z.object({
  type: z.enum(["TAG", "TOPIC"]),
  itemType: ItemTypeSchema.optional(),
  value: z.string(),
  pageNumber: z.string().transform((val) => parseInt(val)),
});

export const IntegrationTypeSchema = z.enum(["GDRIVE"]);

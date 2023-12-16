import { z } from "zod";
import { UserPreferenceSchema } from "../validation/apiSchema";

export type UserPreferencePayload = z.infer<typeof UserPreferenceSchema>;

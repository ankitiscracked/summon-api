import { z } from "zod";
import { UserPreferenceSchema } from "../validation/userSchema";

export type UserPreferencePayload = z.infer<typeof UserPreferenceSchema>;

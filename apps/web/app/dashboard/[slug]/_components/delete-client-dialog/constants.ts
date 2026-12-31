import { z } from "zod";

export const DELETE_CLIENT_SCHEMA = z.object({ confirmation: z.string() });

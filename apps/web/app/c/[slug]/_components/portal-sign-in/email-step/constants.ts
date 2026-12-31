import { accessEmailSchema } from "@thera/contracts/access";
import { z } from "zod";

export const EMAIL_SCHEMA = z.object({ email: accessEmailSchema });

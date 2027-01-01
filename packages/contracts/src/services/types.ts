import type { SERVICE_KEYS } from "./constants.ts";

export type ServiceKey = (typeof SERVICE_KEYS)[number];

export interface Service {
  key: ServiceKey;
  name: string;
  body: string;
}

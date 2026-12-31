import { createContext } from "react";
import { DEFAULT_GET_ERROR_MESSAGE } from "./constants";
import type { FormContextValue } from "./types";

export const FormContext = createContext<FormContextValue>({
  getErrorMessage: DEFAULT_GET_ERROR_MESSAGE,
  liveErrors: false,
});

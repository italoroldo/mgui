import { createContext } from "react";
import type { Assignments, MGUIConfig, MGUIEvent, Strata } from "@mgui/core";

export interface MGUIRuntime {
  config: MGUIConfig;
  assignments: Assignments;
  visitorId: string;
  sessionId: string;
  strata: Strata;
  enabled: boolean;
  isBot: boolean;
  track: (event: Omit<MGUIEvent, "ts" | "sessionId" | "visitorId" | "strata">) => void;
}

export const MGUIContext = createContext<MGUIRuntime | null>(null);

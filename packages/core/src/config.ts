import type { MGUIConfig, ElementDefinition } from "./types";

export function defineMGUIConfig<T extends Record<string, ElementDefinition>>(
  cfg: Omit<MGUIConfig, "elements"> & { elements: T },
): MGUIConfig & { elements: T } {
  return cfg;
}

export type ElementKeys<C extends MGUIConfig> = keyof C["elements"] & string;

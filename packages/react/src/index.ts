export { MGUIProvider } from "./provider";
export { Morph, MorphSection } from "./Morph";
export { useMorph, useMorphAction, useMorphList, useMGUI } from "./hooks";
export { useSectionTracker } from "./useSectionTracker";
// Re-export core for convenience so consumers don't need two imports
export {
  defineMGUIConfig,
  type MGUIConfig,
  type ElementDefinition,
  type ElementType,
  type ElementConstraints,
  type Variant,
  type VariantStatus,
  type Assignments,
  type MGUIEvent,
  type EventType,
  type Strata,
} from "@mgui/core";

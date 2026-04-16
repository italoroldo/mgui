export type ElementType = "text" | "cta" | "list_order" | "image_swap";

export type VariantStatus =
  | "draft"
  | "pending_review"
  | "active"
  | "paused"
  | "archived";

export interface ElementConstraints {
  maxLength?: number;
  minLength?: number;
  allowHtml?: boolean;
}

export interface ElementDefinition<T = unknown> {
  key: string;
  type: ElementType;
  description?: string;
  constraints?: ElementConstraints;
  fallback: T;
}

export interface Variant<T = unknown> {
  id: string;
  elementKey: string;
  content: T;
  status: VariantStatus;
  author?: "human" | "llm";
  modelVersion?: string;
  banditWeight?: number;
}

export type Assignments = Record<string, Variant | undefined>;

export interface Strata {
  device: "mobile" | "desktop";
  source: "google" | "direct" | "referral" | "social" | "other";
  visit: "new" | "returning";
}

export interface MGUIConfig {
  siteId: string;
  endpoint?: string;
  elements: Record<string, ElementDefinition>;
  debug?: boolean;
  consent?: () => boolean;
}

export type EventType =
  | "section_view"
  | "section_dwell"
  | "cta_click"
  | "conversion"
  | "scroll_depth"
  | "exit_intent"
  | "session_end"
  | "variant_impression";

export interface MGUIEvent {
  type: EventType;
  elementKey?: string;
  variantId?: string;
  sectionId?: string;
  value?: number | string;
  props?: Record<string, unknown>;
  ts: number;
  sessionId: string;
  visitorId: string;
  strata: Strata;
}

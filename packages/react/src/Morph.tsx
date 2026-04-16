import type { ReactNode } from "react";
import { useMorph } from "./hooks";

interface MorphProps {
  id: string;
  fallback: ReactNode;
}

export function Morph({ id, fallback }: MorphProps) {
  const content = useMorph<ReactNode>(id, fallback);
  return <>{content}</>;
}

interface MorphSectionProps {
  id: string;
  children: ReactNode;
}

export function MorphSection({ id, children }: MorphSectionProps) {
  return <div data-mgui-section={id}>{children}</div>;
}

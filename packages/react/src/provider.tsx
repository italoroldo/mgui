import { useEffect, useMemo, useRef, useState } from "react";
import {
  EventBuffer,
  loadAssignments,
  detectStrata,
  getOrCreateSessionId,
  getOrCreateVisitorId,
  isBot,
  isDisabled,
  type Assignments,
  type MGUIConfig,
  type MGUIEvent,
} from "@mgui/core";
import { MGUIContext, type MGUIRuntime } from "./context";
import { installGlobalTrackers } from "./tracker";

interface Props {
  config: MGUIConfig;
  children: React.ReactNode;
}

export function MGUIProvider({ config, children }: Props) {
  const [assignments, setAssignments] = useState<Assignments>({});
  const bufferRef = useRef<EventBuffer | null>(null);
  const rtRef = useRef<MGUIRuntime | null>(null);

  const staticState = useMemo(() => {
    const disabled = isDisabled();
    const bot = isBot();
    const enabled = !disabled && !bot;
    return {
      enabled,
      isBot: bot,
      visitorId: enabled ? getOrCreateVisitorId() : "anon",
      sessionId: enabled ? getOrCreateSessionId() : "anon",
      strata: detectStrata(),
    };
  }, []);

  useEffect(() => {
    if (!staticState.enabled) return;
    bufferRef.current = new EventBuffer({
      endpoint: config.endpoint ? `${config.endpoint.replace(/\/$/, "")}/v1/events` : undefined,
      debug: config.debug,
    });
    bufferRef.current.start();
    return () => {
      bufferRef.current?.stop();
      bufferRef.current = null;
    };
  }, [config.endpoint, config.debug, staticState.enabled]);

  useEffect(() => {
    let cancelled = false;
    if (!staticState.enabled) return;
    loadAssignments(config).then((a) => {
      if (!cancelled) setAssignments(a);
    });
    return () => {
      cancelled = true;
    };
  }, [config, staticState.enabled]);

  const runtime = useMemo<MGUIRuntime>(() => {
    const rt: MGUIRuntime = {
      config,
      assignments,
      enabled: staticState.enabled,
      isBot: staticState.isBot,
      visitorId: staticState.visitorId,
      sessionId: staticState.sessionId,
      strata: staticState.strata,
      track: (event) => {
        if (!staticState.enabled) return;
        const full: MGUIEvent = {
          ...event,
          ts: Date.now(),
          sessionId: staticState.sessionId,
          visitorId: staticState.visitorId,
          strata: staticState.strata,
        };
        bufferRef.current?.push(full);
      },
    };
    rtRef.current = rt;
    return rt;
  }, [config, assignments, staticState]);

  useEffect(() => {
    if (!runtime.enabled) return;
    return installGlobalTrackers(runtime);
  }, [runtime]);

  return <MGUIContext.Provider value={runtime}>{children}</MGUIContext.Provider>;
}

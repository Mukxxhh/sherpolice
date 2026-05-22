"use client";

import { useEffect, useRef, useState } from "react";

export type WsMessage = { type: string; [key: string]: unknown };

export function useWebSocket(stationId: string | null, token: string | null) {
  const [lastMessage, setLastMessage] = useState<WsMessage | null>(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!stationId || !token) return;
    const base = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
    const url = `${base.replace(/\/$/, "")}/ws/dashboard/${stationId}?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (ev) => {
      try {
        setLastMessage(JSON.parse(ev.data) as WsMessage);
      } catch {
        setLastMessage({ type: "raw", data: ev.data });
      }
    };
    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [stationId, token]);

  return { lastMessage, connected };
}

import { useEffect, useRef, useCallback, useState } from "react";

export function useWebSocket(url: string, token?: string) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let ws: WebSocket;
    try {
      const fullUrl = token ? `${url}?token=${token}` : url;
      ws = new WebSocket(fullUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        console.log("WebSocket connected");
      };

      ws.onclose = () => {
        setConnected(false);
        console.log("WebSocket closed");
      };

      ws.onerror = (err) => {
        console.warn("WebSocket error", err);
      };
    } catch (e) {
      console.error("useWebSocket init error", e);
    }

    return () => {
      try {
        wsRef.current?.close();
      } catch (e) {
        /* ignore */
      }
      wsRef.current = null;
    };
  }, [url, token]);

  const send = useCallback((data: any) => {
    try {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(typeof data === "string" ? data : JSON.stringify(data));
      } else {
        console.warn("WebSocket not open: cannot send");
      }
    } catch (e) {
      console.error("WebSocket send error", e);
    }
  }, []);

  return { send, connected, wsRef } as const;
}

// src/hooks/useWebSocket.js
import { useCallback, useEffect, useRef, useState } from "react";

const WS_BASE = import.meta.env.VITE_WS_URL || "ws://localhost:8000";

export const ConnectionState = {
  CONNECTING: "connecting",
  CONNECTED: "connected",
  DISCONNECTED: "disconnected",
  ERROR: "error",
};

export function useWebSocket({
  cooldownSeconds = 30,
  saveToDb = true,
  onDetection,
  onError,
}) {
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const [connectionState, setConnectionState] = useState(
    ConnectionState.DISCONNECTED
  );
  const [clientId, setClientId] = useState(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setConnectionState(ConnectionState.CONNECTING);

    const params = new URLSearchParams({
      cooldown: cooldownSeconds,
      save_to_db: saveToDb,
    });

    const ws = new WebSocket(`${WS_BASE}/ws/stream?${params}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case "connected":
            setConnectionState(ConnectionState.CONNECTED);
            setClientId(data.client_id);
            break;

          case "detection":
            onDetection?.(data);
            break;

          case "error":
            onError?.(data.message);
            break;

          case "pong":
            // Heartbeat response
            break;

          case "cooldown_cleared":
            console.log("Cooldown cleared");
            break;

          default:
            console.log("Unknown message type:", data.type);
        }
      } catch (e) {
        console.error("Failed to parse WebSocket message:", e);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setConnectionState(ConnectionState.ERROR);
      onError?.("WebSocket connection error");
    };

    ws.onclose = (event) => {
      console.log("WebSocket closed:", event.code, event.reason);
      setConnectionState(ConnectionState.DISCONNECTED);
      setClientId(null);

      // Auto-reconnect after 3 seconds if not intentionally closed
      if (event.code !== 1000) {
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log("Attempting to reconnect...");
          connect();
        }, 3000);
      }
    };
  }, [cooldownSeconds, saveToDb, onDetection, onError]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close(1000, "Client disconnected");
      wsRef.current = null;
    }
    setConnectionState(ConnectionState.DISCONNECTED);
    setClientId(null);
  }, []);

  const sendFrame = useCallback((base64Data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "frame",
          data: base64Data,
        })
      );
    }
  }, []);

  const sendPing = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "ping" }));
    }
  }, []);

  const clearCooldown = useCallback((plate = null) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "clear_cooldown",
          plate: plate,
        })
      );
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connect,
    disconnect,
    sendFrame,
    sendPing,
    clearCooldown,
    connectionState,
    clientId,
    isConnected: connectionState === ConnectionState.CONNECTED,
  };
}

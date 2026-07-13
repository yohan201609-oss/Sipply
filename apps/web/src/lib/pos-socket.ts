"use client";

import { io, type Socket } from "socket.io-client";
import { getApiBaseUrl } from "@/lib/auth-api";

let socket: Socket | null = null;

export function getPosSocket(): Socket {
  if (!socket) {
    socket = io(`${getApiBaseUrl()}/realtime`, {
      transports: ["websocket", "polling"],
      autoConnect: true,
    });
  }
  return socket;
}

export function joinTenantRoom(tenantId: string) {
  const s = getPosSocket();
  if (!s.connected) {
    s.connect();
  }
  s.emit("join", { tenantId });
}

export function disconnectPosSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

import { io } from "socket.io-client";
import { API_BASE_URL } from "../../../../config/api";

let socketInstance = null;

// Realtime channel; authenticated by the httpOnly session cookie.
export const InitializeSocket = () => {
  if (socketInstance) return socketInstance;

  socketInstance = io(API_BASE_URL || undefined, {
    withCredentials: true,
    reconnectionAttempts: 5,
  });

  socketInstance.on("connect_error", (error) => {
    if (import.meta.env.DEV) console.warn("Socket connection error:", error.message);
  });

  return socketInstance;
};

export const GetSocket = () => socketInstance;

export const DisconnectSocket = () => {
  if (!socketInstance) return;
  socketInstance.removeAllListeners();
  socketInstance.disconnect();
  socketInstance = null;
};

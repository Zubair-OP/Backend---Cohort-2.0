import { Server } from "socket.io";
import jwt from "jsonwebtoken";

function readCookie(header, name) {
  const match = header
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

let io;

export async function initSocket(httpserver) {
  const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map((url) => url.trim())
    : ["http://localhost:5173", "http://localhost:5174"];

  io = new Server(httpserver, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Authenticate WebSocket connections via JWT
  io.use((socket, next) => {
    // The auth cookie is httpOnly, so browsers send it in the handshake headers
    const token =
      readCookie(socket.handshake.headers?.cookie, "token") ||
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace("Bearer ", "");

    if (!token) {
      return next(new Error("Authentication required"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.user?.id || socket.id}`);

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });

  console.log("Socket.io server running");
}

export function getIO() {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
}

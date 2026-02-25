const express = require("express");
const next = require("next");
const http = require("http"); // 1. Import http
const { Server } = require("socket.io"); // 2. Import Socket.io

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = express();
  const httpServer = http.createServer(server); // 3. Create HTTP server
  const io = new Server(httpServer); // 4. Attach Socket.io to HTTP server

  // Socket.io Logic
  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("join_ticket", (ticketId) => {
      socket.join(ticketId);
      console.log(`Socket ${socket.id} joined room: ${ticketId}`);
    });

    socket.on("send_message", (data) => {
      // data: { ticketId, sender, message }
      io.to(data.ticketId).emit("receive_message", data);
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");
    });
  });

  server.get("/api/test", (req, res) => {
    res.json({ message: "Hello from Express!" });
  });

  server.all("*", (req, res) => {
    return handle(req, res);
  });

  // 5. IMPORTANT: Listen gamit ang httpServer, hindi 'server'
  const PORT = 3000;
  httpServer.listen(PORT, () => {
    console.log(`> Ready on http://localhost:${PORT}`);
  });
});


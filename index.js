const makeWASocket = require("@whiskeysockets/baileys").default;
const { DisconnectReason, useMultiFileAuthState } = require("@whiskeysockets/baileys");
const qrcode = require("qrcode");
const pino = require("pino");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");

// Express & Socket.io Setup
const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

let sock;

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth_info");

  sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["Anil's Chatbot", "Chrome", "1.0.0"]
  });

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log("⚡ QR Code generated! Delivering to browser dashboard...");
      io.emit("qr", qr);
    }

    if (connection === "open") {
      console.log("✅ WhatsApp LOGIN SUCCESS");
      io.emit("connection.update", "open");
    }

    if (connection === "connecting") {
      io.emit("connection.update", "connecting");
    }

    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode;
      console.log("❌ Connection closed. Reason:", reason);
      io.emit("connection.update", "close");

      if (reason !== DisconnectReason.loggedOut) {
        setTimeout(startBot, 5000);
      } else {
        console.log("🧹 Logged out. Clearing auth_info and restarting...");
        if (fs.existsSync("auth_info")) {
          fs.rmSync("auth_info", { recursive: true, force: true });
        }
        setTimeout(startBot, 2000);
      }
    }
  });

  sock.ev.on("messages.upsert", async (m) => {
    const msg = m.messages[0];
    if (!msg.message) return;

    const from = msg.key.remoteJid;
    const fromMe = msg.key.fromMe;
    if (fromMe) return; // Don't show own messages as incoming

    const text = msg.message.conversation || msg.message.extendedTextMessage?.text;

    // Filter out notifications for media/other if they don't have text
    if (!text) return;

    console.log(`📩 New Message from ${from}: ${text}`);
    io.emit("new_message", { from, text });
  });

  sock.ev.on("creds.update", saveCreds);
}

// Socket.io Connection Logic
io.on("connection", (socket) => {
  console.log("UI Client Connected");

  // Handle Send Message from UI
  socket.on("send_message", async (data) => {
    const { number, text } = data;
    if (!sock) return;

    let target = number.replace(/[^0-9]/g, ""); // Clean content
    if (target.length === 10) target = "91" + target; // Indian Hack

    const jid = target + "@s.whatsapp.net";

    try {
      await sock.sendMessage(jid, { text });
      console.log(`✅ Sent to ${target}: ${text}`);
    } catch (err) {
      console.error("❌ Failed to send:", err);
      socket.emit("log", `Failed to send to ${target}`);
    }
  });
});

// Start Server & Bot
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  startBot();
});

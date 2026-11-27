/**
 * ConvoSphere Real-Time Chat Server (Zero external dependencies, SSE + JSON Store)
 * Run with: npm start  (or node server.js)
 */

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const WEB_DIR = path.join(__dirname, "web");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function hashPassword(password, salt) {
  const usedSalt = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, usedSalt, 64).toString("hex");
  return `${usedSalt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, hash] = String(storedHash || "").split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(candidate, "hex"));
}

function createInitialState() {
  const demoPass = hashPassword("demo1234");
  const now = Date.now();
  return {
    users: [
      {
        id: "bot-ai",
        name: "ConvoBot AI",
        email: "bot@convosphere.app",
        status: "Always online · Type @ai anywhere or DM me",
        color: "#10b981",
        online: true,
        passwordHash: demoPass,
      },
      {
        id: "u-aditya",
        name: "Aditya Kumar",
        email: "aditya@convosphere.app",
        status: "Building AI & real-time systems",
        color: "#6366f1",
        online: true,
        passwordHash: demoPass,
      },
      {
        id: "u-priya",
        name: "Priya Patel",
        email: "priya@convosphere.app",
        status: "Product Designer · Available",
        color: "#ec4899",
        online: true,
        passwordHash: demoPass,
      },
      {
        id: "u-aarav",
        name: "Aarav Sharma",
        email: "aarav@convosphere.app",
        status: "In a design review",
        color: "#f59e0b",
        online: false,
        passwordHash: demoPass,
      },
    ],
    rooms: [
      { id: "room-general", name: "#general", type: "channel", topic: "Team announcements & real-time updates" },
      { id: "room-tech", name: "#engineering", type: "channel", topic: "Architecture, Android, Firebase & AI" },
      { id: "room-design", name: "#design-lab", type: "channel", topic: "UI polish, motion & micro-interactions" },
    ],
    messages: [
      {
        id: "m-1",
        roomId: "room-general",
        senderId: "u-priya",
        senderName: "Priya Patel",
        senderColor: "#ec4899",
        text: "Welcome to ConvoSphere v2! Try switching Dark/Light themes, reacting to messages, or asking @ai a question.",
        replyTo: null,
        reactions: { "🚀": ["u-aditya"], "❤️": ["u-aarav"] },
        timestamp: now - 1800000,
      },
      {
        id: "m-2",
        roomId: "room-general",
        senderId: "bot-ai",
        senderName: "ConvoBot AI",
        senderColor: "#10b981",
        text: "Hey team! Mention `@ai` in any channel or open a direct chat with me for instant summaries, reply drafts, or tech help.",
        replyTo: null,
        reactions: { "🔥": ["u-priya"] },
        timestamp: now - 900000,
      },
      {
        id: "m-3",
        roomId: "room-tech",
        senderId: "u-aarav",
        senderName: "Aarav Sharma",
        senderColor: "#f59e0b",
        text: "Just pushed the upgraded Android Firebase activities with live typing indicators and search filtering!",
        replyTo: null,
        reactions: { "👍": ["u-aditya"] },
        timestamp: now - 600000,
      },
    ],
  };
}

function generateBotReply(prompt, roomMessages) {
  const clean = String(prompt || "").replace(/@ai/gi, "").trim();
  const lower = clean.toLowerCase();
  if (!clean || lower.includes("help")) {
    return (
      "I'm **ConvoBot AI**! Try asking me:\n" +
      "• `summarize` — get a quick recap of recent messages in this chat\n" +
      "• `draft reply` — get a polished response suggestion\n" +
      "• Any question about ConvoSphere's real-time features!"
    );
  }
  if (lower.includes("summarize") || lower.includes("recap")) {
    const recent = roomMessages.slice(-4).map((m) => `• ${m.senderName}: ${m.text}`);
    return recent.length
      ? `**Quick Chat Recap (${recent.length} recent messages):**\n${recent.join("\n")}`
      : "No messages to summarize in this conversation yet.";
  }
  if (lower.includes("draft") || lower.includes("reply")) {
    return "Suggested reply: *\"Thanks for the update! Looks great on my end — let's ship this after running the final checks.\"*";
  }
  return `Got it! Regarding **"${clean.slice(0, 80)}"** — ConvoSphere syncs messages instantly via Server-Sent Events on web and Firebase Realtime Database on Android.`;
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    status: u.status,
    color: u.color,
    online: Boolean(u.online),
  };
}

function dmRoomId(uidA, uidB) {
  return ["dm", ...[uidA, uidB].sort()].join("--");
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 200_000) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function createConvoServer(options = {}) {
  const webDir = options.webDir || WEB_DIR;
  const dbPath = options.dbPath || path.join(__dirname, "data", "convosphere.json");
  const sessions = new Map();
  const sseClients = new Set();

  function loadState() {
    try {
      if (fs.existsSync(dbPath)) {
        const parsed = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.messages)) {
          return parsed;
        }
      }
    } catch {
      // Recreate fresh state on corrupt store
    }
    const init = createInitialState();
    saveState(init);
    return init;
  }

  function saveState(nextState) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify(nextState, null, 2), "utf-8");
  }

  const state = loadState();

  function broadcast(eventName, payload) {
    const packet = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const clientRes of sseClients) {
      try {
        clientRes.write(packet);
      } catch {
        sseClients.delete(clientRes);
      }
    }
  }

  function getAuthUser(req) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const uid = sessions.get(token);
    if (!uid) return null;
    return state.users.find((u) => u.id === uid) || null;
  }

  return http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || "/", "http://localhost");
    const pathname = decodeURIComponent(urlObj.pathname);

    if (req.method === "GET" && pathname === "/health") {
      return sendJson(res, 200, {
        status: "healthy",
        app: "ConvoSphere",
        users: state.users.length,
        messages: state.messages.length,
      });
    }

    // ── SSE Real-Time Event Stream ─────────────────────────────────────────
    if (req.method === "GET" && pathname === "/api/stream") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write("event: connected\ndata: {\"ok\":true}\n\n");
      sseClients.add(res);
      req.on("close", () => sseClients.delete(res));
      return;
    }

    // ── Auth Endpoints ─────────────────────────────────────────────────────
    if (req.method === "POST" && pathname === "/api/auth/demo") {
      const demo = state.users.find((u) => u.id === "u-aditya") || state.users[1];
      demo.online = true;
      const token = crypto.randomBytes(24).toString("hex");
      sessions.set(token, demo.id);
      saveState(state);
      broadcast("presence", sanitizeUser(demo));
      return sendJson(res, 200, { token, user: sanitizeUser(demo) });
    }

    if (req.method === "POST" && pathname === "/api/auth/register") {
      try {
        const body = await readJsonBody(req);
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const status = String(body.status || "Hey, I'm using ConvoSphere!").trim();

        if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || password.length < 6) {
          return sendJson(res, 400, {
            error: "Provide valid name (2+ chars), email, and password (6+ chars).",
          });
        }
        if (state.users.some((u) => u.email === email)) {
          return sendJson(res, 409, { error: "An account with this email already exists." });
        }
        const palette = ["#6366f1", "#10b981", "#ec4899", "#f59e0b", "#06b6d4", "#8b5cf6"];
        const newUser = {
          id: `u-${crypto.randomUUID().slice(0, 8)}`,
          name,
          email,
          status,
          color: palette[state.users.length % palette.length],
          online: true,
          passwordHash: hashPassword(password),
        };
        state.users.push(newUser);
        const token = crypto.randomBytes(24).toString("hex");
        sessions.set(token, newUser.id);
        saveState(state);
        broadcast("presence", sanitizeUser(newUser));
        return sendJson(res, 201, { token, user: sanitizeUser(newUser) });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (req.method === "POST" && pathname === "/api/auth/login") {
      try {
        const body = await readJsonBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const user = state.users.find((u) => u.email === email);
        if (!user || !verifyPassword(password, user.passwordHash)) {
          return sendJson(res, 401, { error: "Invalid email or password." });
        }
        user.online = true;
        const token = crypto.randomBytes(24).toString("hex");
        sessions.set(token, user.id);
        saveState(state);
        broadcast("presence", sanitizeUser(user));
        return sendJson(res, 200, { token, user: sanitizeUser(user) });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (req.method === "POST" && pathname === "/api/auth/reset-password") {
      try {
        const body = await readJsonBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          return sendJson(res, 400, { error: "Valid email is required." });
        }
        return sendJson(res, 200, {
          success: true,
          message: `If ${email} is registered, password reset instructions have been queued.`,
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    // ── Protected Workspace Endpoints ──────────────────────────────────────
    if (pathname.startsWith("/api/")) {
      const me = getAuthUser(req);
      if (!me) return sendJson(res, 401, { error: "Authentication required." });

      if (req.method === "PATCH" && pathname === "/api/users/me") {
        try {
          const body = await readJsonBody(req);
          if (typeof body.name === "string" && body.name.trim().length >= 2) {
            me.name = body.name.trim();
          }
          if (typeof body.status === "string") {
            me.status = body.status.trim() || me.status;
          }
          if (typeof body.color === "string" && /^#[0-9a-fA-F]{6}$/.test(body.color)) {
            me.color = body.color;
          }
          saveState(state);
          broadcast("presence", sanitizeUser(me));
          return sendJson(res, 200, { user: sanitizeUser(me) });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }

      if (req.method === "GET" && pathname === "/api/bootstrap") {
        return sendJson(res, 200, {
          user: sanitizeUser(me),
          contacts: state.users.filter((u) => u.id !== me.id).map(sanitizeUser),
          rooms: state.rooms,
        });
      }

      if (req.method === "POST" && pathname === "/api/rooms") {
        try {
          const body = await readJsonBody(req);
          const rawName = String(body.name || "").trim().replace(/^#/, "");
          if (rawName.length < 2) {
            return sendJson(res, 400, { error: "Channel name must be at least 2 characters." });
          }
          const slug = `#${rawName.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
          const room = {
            id: `room-${crypto.randomUUID().slice(0, 8)}`,
            name: slug,
            type: "channel",
            topic: String(body.topic || "Custom channel").trim(),
          };
          state.rooms.push(room);
          saveState(state);
          broadcast("room", room);
          return sendJson(res, 201, { room });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }

      if (req.method === "GET" && pathname === "/api/messages") {
        const roomId = urlObj.searchParams.get("roomId") || "room-general";
        const peerId = urlObj.searchParams.get("peerId");
        const targetRoom = peerId ? dmRoomId(me.id, peerId) : roomId;
        const msgs = state.messages.filter((m) => m.roomId === targetRoom);
        return sendJson(res, 200, { roomId: targetRoom, messages: msgs });
      }

      if (req.method === "POST" && pathname === "/api/messages") {
        try {
          const body = await readJsonBody(req);
          const text = String(body.text || "").trim();
          const peerId = body.peerId ? String(body.peerId) : null;
          const targetRoom = peerId ? dmRoomId(me.id, peerId) : String(body.roomId || "room-general");
          if (!text) return sendJson(res, 400, { error: "Message text cannot be empty." });

          const msg = {
            id: `m-${crypto.randomUUID().slice(0, 8)}`,
            roomId: targetRoom,
            senderId: me.id,
            senderName: me.name,
            senderColor: me.color,
            text,
            replyTo: body.replyTo || null,
            reactions: {},
            timestamp: Date.now(),
          };
          state.messages.push(msg);
          broadcast("message", msg);

          // Trigger ConvoBot AI automatically in ConvoBot DM or when @ai is mentioned
          let botMessage = null;
          if (peerId === "bot-ai" || /@ai\b/i.test(text)) {
            const bot = state.users.find((u) => u.id === "bot-ai");
            if (bot) {
              const roomMsgs = state.messages.filter((m) => m.roomId === targetRoom);
              botMessage = {
                id: `m-${crypto.randomUUID().slice(0, 8)}`,
                roomId: targetRoom,
                senderId: bot.id,
                senderName: bot.name,
                senderColor: bot.color,
                text: generateBotReply(text, roomMsgs),
                replyTo: { id: msg.id, senderName: me.name, text: msg.text.slice(0, 80) },
                reactions: {},
                timestamp: Date.now() + 1,
              };
              state.messages.push(botMessage);
              broadcast("message", botMessage);
            }
          }

          saveState(state);
          return sendJson(res, 201, { message: msg, botMessage });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }

      if (req.method === "POST" && pathname.startsWith("/api/messages/") && pathname.endsWith("/react")) {
        try {
          const parts = pathname.split("/");
          const msgId = parts[3];
          const body = await readJsonBody(req);
          const emoji = String(body.emoji || "").trim();
          const msg = state.messages.find((m) => m.id === msgId);
          if (!msg || !emoji) return sendJson(res, 404, { error: "Message not found." });

          msg.reactions = msg.reactions || {};
          const users = new Set(msg.reactions[emoji] || []);
          if (users.has(me.id)) users.delete(me.id);
          else users.add(me.id);
          if (users.size === 0) delete msg.reactions[emoji];
          else msg.reactions[emoji] = Array.from(users);

          saveState(state);
          broadcast("reaction", { id: msg.id, roomId: msg.roomId, reactions: msg.reactions });
          return sendJson(res, 200, { message: msg });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }

      if (req.method === "DELETE" && pathname.startsWith("/api/messages/")) {
        const msgId = pathname.split("/")[3];
        const idx = state.messages.findIndex((m) => m.id === msgId);
        if (idx === -1) return sendJson(res, 404, { error: "Message not found." });
        if (state.messages[idx].senderId !== me.id) {
          return sendJson(res, 403, { error: "You can only delete your own messages." });
        }
        const [removed] = state.messages.splice(idx, 1);
        saveState(state);
        broadcast("delete", { id: removed.id, roomId: removed.roomId });
        return sendJson(res, 200, { deleted: removed.id });
      }

      if (req.method === "POST" && pathname === "/api/typing") {
        try {
          const body = await readJsonBody(req);
          const targetRoom = body.peerId ? dmRoomId(me.id, body.peerId) : String(body.roomId || "room-general");
          broadcast("typing", {
            roomId: targetRoom,
            userId: me.id,
            userName: me.name,
            isTyping: Boolean(body.isTyping),
          });
          return sendJson(res, 200, { ok: true });
        } catch {
          return sendJson(res, 400, { error: "Invalid typing payload." });
        }
      }

      return sendJson(res, 404, { error: "Endpoint not found." });
    }

    // ── Static Web Files ───────────────────────────────────────────────────
    const cleanRel = (pathname === "/" ? "/index.html" : pathname).replace(/^\/+/, "");
    const resolved = path.resolve(webDir, cleanRel);
    if (!resolved.startsWith(path.resolve(webDir))) {
      res.writeHead(403);
      return res.end("Forbidden");
    }

    fs.stat(resolved, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("Not Found");
      }
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(resolved).pipe(res);
    });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createConvoServer();
  server.listen(port, () => {
    console.log(`ConvoSphere Web & API running at http://localhost:${port}`);
  });
}

module.exports = { createConvoServer, dmRoomId, generateBotReply };

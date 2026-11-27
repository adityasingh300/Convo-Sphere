/**
 * End-to-end automated Node test suite for ConvoSphere Server, Auth, Messaging, AI Bot & Web Assets.
 * Run with: npm test  (or node --test tests/convosphere.test.js)
 */

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { createConvoServer, dmRoomId, generateBotReply } = require("../server.js");

const ROOT_DIR = __dirname ? path.resolve(__dirname, "..") : process.cwd();

describe("Helper Utilities", () => {
  it("generates deterministic DM room keys regardless of user order", () => {
    assert.equal(dmRoomId("u-b", "u-a"), dmRoomId("u-a", "u-b"));
  });

  it("produces useful ConvoBot summaries and reply suggestions", () => {
    const recap = generateBotReply("@ai summarize", [
      { senderName: "Priya", text: "UI redesign ready" },
    ]);
    assert.ok(recap.includes("Quick Chat Recap"));
    assert.ok(recap.includes("Priya"));
  });
});

describe("ConvoSphere Live Server End-to-End", () => {
  it("handles static UI routes, auth, rooms, messaging, ConvoBot @ai, reactions, and deletion", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "convo-test-"));
    const dbPath = path.join(tmpDir, "convosphere.json");
    const server = createConvoServer({
      webDir: path.join(ROOT_DIR, "web"),
      dbPath,
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      // 1. Static web UI & health
      for (const route of ["/", "/css/convosphere.css", "/js/app.js", "/health"]) {
        const r = await fetch(`${base}${route}`);
        assert.equal(r.status, 200, `Expected 200 on ${route}`);
      }

      // 2. Register new account + duplicate check + login
      const regRes = await fetch(`${base}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test User",
          email: "tester@convosphere.app",
          password: "password123",
        }),
      });
      assert.equal(regRes.status, 201);
      const regData = await regRes.json();
      assert.ok(regData.token);
      assert.equal(regData.user.name, "Test User");

      const dupRes = await fetch(`${base}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test User",
          email: "tester@convosphere.app",
          password: "password123",
        }),
      });
      assert.equal(dupRes.status, 409);

      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${regData.token}`,
      };

      // 3. Bootstrap returns contacts & channels
      const boot = await (await fetch(`${base}/api/bootstrap`, { headers })).json();
      assert.ok(boot.rooms.length >= 3);
      assert.ok(boot.contacts.some((c) => c.id === "bot-ai"));

      // 4. Create channel & post message mentioning @ai
      const roomRes = await fetch(`${base}/api/rooms`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "release-prep", topic: "Shipping v2" }),
      });
      assert.equal(roomRes.status, 201);
      const { room } = await roomRes.json();
      assert.equal(room.name, "#release-prep");

      const msgRes = await fetch(`${base}/api/messages`, {
        method: "POST",
        headers,
        body: JSON.stringify({ roomId: room.id, text: "Hello @ai summarize status" }),
      });
      assert.equal(msgRes.status, 201);
      const msgData = await msgRes.json();
      assert.ok(msgData.message.id);
      assert.ok(msgData.botMessage, "ConvoBot should auto-reply on @ai mention");

      // 5. Emoji reaction toggle + message deletion
      const reactRes = await fetch(`${base}/api/messages/${msgData.message.id}/react`, {
        method: "POST",
        headers,
        body: JSON.stringify({ emoji: "🚀" }),
      });
      assert.equal(reactRes.status, 200);
      const reacted = await reactRes.json();
      assert.deepEqual(reacted.message.reactions["🚀"], [regData.user.id]);

      const delRes = await fetch(`${base}/api/messages/${msgData.message.id}`, {
        method: "DELETE",
        headers,
      });
      assert.equal(delRes.status, 200);

      // 6. Profile settings update persists without exposing passwords
      const patchRes = await fetch(`${base}/api/users/me`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ name: "Tester Updated", status: "Active!" }),
      });
      assert.equal(patchRes.status, 200);
      const updated = await patchRes.json();
      assert.equal(updated.user.name, "Tester Updated");
      assert.equal(updated.user.passwordHash, undefined);
    } finally {
      server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

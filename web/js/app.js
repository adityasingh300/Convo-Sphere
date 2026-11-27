/**
 * ConvoSphere Web Client — SSE Real-Time Sync, Auth, Emoji Reactions, Replies & ConvoBot AI
 */
(function () {
  "use strict";

  let token = localStorage.getItem("convo_token") || "";
  let currentUser = null;
  let contacts = [];
  let rooms = [];
  let messages = [];
  let activeTarget = { kind: "channel", id: "room-general", name: "#general", topic: "" };
  let replyTo = null;
  let eventSource = null;
  let typingTimeout = null;
  let authMode = "login";

  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInline(text) {
    return escapeHtml(text)
      .replace(/`([^`]+)`/g, "<code style='background:rgba(0,0,0,0.22);padding:1px 5px;border-radius:4px;'>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  function formatTime(ts) {
    if (!ts) return "";
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function dmKey(uidA, uidB) {
    return ["dm", ...[uidA, uidB].sort()].join("--");
  }

  async function api(url, opts = {}) {
    const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(url, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  // ── Theme ────────────────────────────────────────────────────────────────
  function initTheme() {
    const theme = localStorage.getItem("convo_theme") || "dark";
    document.documentElement.setAttribute("data-theme", theme);
    if ($("theme-toggle")) $("theme-toggle").textContent = theme === "dark" ? "☀️" : "🌙";
    $("theme-toggle")?.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("convo_theme", next);
      $("theme-toggle").textContent = next === "dark" ? "☀️" : "🌙";
    });
  }

  // ── Auth Handling ────────────────────────────────────────────────────────
  function showAuthAlert(msg, isOk = false) {
    $("auth-alert").innerHTML = `<div class="alert-msg ${isOk ? "alert-ok" : "alert-err"}">${escapeHtml(msg)}</div>`;
  }

  function initAuthUI() {
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-auth-tab]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        authMode = btn.getAttribute("data-auth-tab");
        $("auth-alert").innerHTML = "";
        $("register-fields").style.display = authMode === "register" ? "block" : "none";
        $("password-field-wrap").style.display = authMode === "reset" ? "none" : "block";
        $("auth-submit-btn").textContent =
          authMode === "register"
            ? "Create Account"
            : authMode === "reset"
            ? "Send Reset Link"
            : "Sign In";
      });
    });

    $("auth-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("auth-alert").innerHTML = "";
      const name = $("auth-name").value.trim();
      const email = $("auth-email").value.trim();
      const password = $("auth-password").value;

      try {
        if (authMode === "reset") {
          const out = await api("/api/auth/reset-password", {
            method: "POST",
            body: JSON.stringify({ email }),
          });
          showAuthAlert(out.message, true);
          return;
        }
        const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
        const payload = authMode === "register" ? { name, email, password } : { email, password };
        const data = await api(endpoint, { method: "POST", body: JSON.stringify(payload) });
        enterWorkspace(data.token, data.user);
      } catch (err) {
        showAuthAlert(err.message);
      }
    });

    $("demo-login-btn").addEventListener("click", async () => {
      try {
        const data = await api("/api/auth/demo", { method: "POST" });
        enterWorkspace(data.token, data.user);
      } catch (err) {
        showAuthAlert(err.message);
      }
    });
  }

  async function enterWorkspace(nextToken, user) {
    token = nextToken;
    localStorage.setItem("convo_token", token);
    currentUser = user;
    $("auth-screen").style.display = "none";
    $("app-shell").style.display = "grid";
    await loadBootstrap();
    connectStream();
  }

  async function loadBootstrap() {
    try {
      const data = await api("/api/bootstrap");
      currentUser = data.user;
      contacts = data.contacts || [];
      rooms = data.rooms || [];
      renderProfileFooter();
      renderSidebar();
      await selectConversation(activeTarget);
    } catch {
      logout();
    }
  }

  function logout() {
    token = "";
    currentUser = null;
    localStorage.removeItem("convo_token");
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    $("app-shell").style.display = "none";
    $("auth-screen").style.display = "flex";
  }

  // ── Sidebar & Presence ───────────────────────────────────────────────────
  function renderProfileFooter() {
    if (!currentUser) return;
    $("me-name").textContent = currentUser.name;
    $("me-status").textContent = currentUser.status || "Online";
    $("me-avatar").textContent = currentUser.name.charAt(0).toUpperCase();
    $("me-avatar").style.background = currentUser.color || "var(--accent-grad)";
  }

  function renderSidebar() {
    const filter = ($("contact-search").value || "").trim().toLowerCase();

    const filteredRooms = rooms.filter(
      (r) => !filter || r.name.toLowerCase().includes(filter) || (r.topic || "").toLowerCase().includes(filter)
    );
    $("room-list").innerHTML = filteredRooms
      .map(
        (r) => `
      <li class="conv-item ${activeTarget.kind === "channel" && activeTarget.id === r.id ? "active" : ""}" data-kind="channel" data-id="${r.id}">
        <div class="avatar-circle" style="background:var(--bg-elevated);color:var(--text-main);">#</div>
        <div class="conv-meta">
          <div class="conv-name">${escapeHtml(r.name)}</div>
          <div class="conv-sub">${escapeHtml(r.topic || "Channel")}</div>
        </div>
      </li>`
      )
      .join("");

    const filteredContacts = contacts.filter(
      (c) => !filter || c.name.toLowerCase().includes(filter) || (c.status || "").toLowerCase().includes(filter)
    );
    $("contact-list").innerHTML = filteredContacts
      .map(
        (c) => `
      <li class="conv-item ${activeTarget.kind === "dm" && activeTarget.id === c.id ? "active" : ""}" data-kind="dm" data-id="${c.id}">
        <div class="avatar-wrap">
          <div class="avatar-circle" style="background:${escapeHtml(c.color || "#6366f1")};">${escapeHtml(c.name.charAt(0).toUpperCase())}</div>
          <span class="status-dot ${c.online ? "online" : "offline"}"></span>
        </div>
        <div class="conv-meta">
          <div class="conv-name">${escapeHtml(c.name)}</div>
          <div class="conv-sub">${escapeHtml(c.status || (c.online ? "Online" : "Offline"))}</div>
        </div>
      </li>`
      )
      .join("");

    document.querySelectorAll(".conv-item").forEach((el) => {
      el.addEventListener("click", () => {
        const kind = el.getAttribute("data-kind");
        const id = el.getAttribute("data-id");
        if (kind === "channel") {
          const room = rooms.find((r) => r.id === id);
          if (room) selectConversation({ kind: "channel", id: room.id, name: room.name, topic: room.topic });
        } else {
          const peer = contacts.find((c) => c.id === id);
          if (peer) selectConversation({ kind: "dm", id: peer.id, name: peer.name, topic: peer.status, color: peer.color });
        }
        $("sidebar").classList.remove("open");
      });
    });
  }

  async function selectConversation(target) {
    activeTarget = target;
    replyTo = null;
    $("reply-banner").style.display = "none";
    $("typing-bar").style.display = "none";
    renderSidebar();

    $("active-title").textContent = target.name;
    $("active-subtitle").textContent = target.topic || (target.kind === "dm" ? "Direct Message" : "Channel");
    $("active-avatar").textContent = target.kind === "channel" ? "#" : target.name.charAt(0).toUpperCase();
    $("active-avatar").style.background = target.color || "var(--accent-grad)";
    $("message-input").placeholder = `Message ${target.name} — mention @ai for ConvoBot AI…`;

    const query = target.kind === "dm" ? `peerId=${encodeURIComponent(target.id)}` : `roomId=${encodeURIComponent(target.id)}`;
    const data = await api(`/api/messages?${query}`);
    messages = data.messages || [];
    renderMessages();
  }

  function currentRoomKey() {
    if (!currentUser) return activeTarget.id;
    return activeTarget.kind === "dm" ? dmKey(currentUser.id, activeTarget.id) : activeTarget.id;
  }

  // ── Messages Rendering & Interactions ───────────────────────────────────
  function renderMessages() {
    const search = ($("msg-search").value || "").trim().toLowerCase();
    const visible = search ? messages.filter((m) => m.text.toLowerCase().includes(search)) : messages;
    const feed = $("messages-feed");

    if (!visible.length) {
      feed.innerHTML = `<div style="margin:auto;color:var(--text-muted);font-size:0.92rem;">No messages yet — say hello!</div>`;
      return;
    }

    feed.innerHTML = visible
      .map((m) => {
        const mine = currentUser && m.senderId === currentUser.id;
        const quoteHtml = m.replyTo
          ? `<div class="reply-quote"><strong>${escapeHtml(m.replyTo.senderName)}</strong>: ${escapeHtml(m.replyTo.text)}</div>`
          : "";
        const reactions = Object.entries(m.reactions || {})
          .map(
            ([emoji, uids]) =>
              `<button type="button" class="react-pill" data-react-id="${m.id}" data-emoji="${emoji}">${emoji} ${uids.length}</button>`
          )
          .join("");

        return `
        <div class="msg-row ${mine ? "mine" : ""}">
          <div class="avatar-circle" style="width:32px;height:32px;font-size:0.78rem;background:${escapeHtml(m.senderColor || "#6366f1")};">
            ${escapeHtml((m.senderName || "?").charAt(0).toUpperCase())}
          </div>
          <div class="msg-bubble">
            ${!mine ? `<div class="msg-sender">${escapeHtml(m.senderName)}</div>` : ""}
            ${quoteHtml}
            <div class="msg-text">${formatInline(m.text)}</div>
            ${reactions ? `<div class="reactions-row">${reactions}</div>` : ""}
            <div class="msg-footer">
              <span>${formatTime(m.timestamp)} ${mine ? "✓✓" : ""}</span>
              <span class="msg-tools">
                <button type="button" class="tool-btn" data-quick-react="${m.id}" data-emoji="👍">👍</button>
                <button type="button" class="tool-btn" data-quick-react="${m.id}" data-emoji="🔥">🔥</button>
                <button type="button" class="tool-btn" data-reply-id="${m.id}">Reply</button>
                ${mine ? `<button type="button" class="tool-btn" data-delete-id="${m.id}">Delete</button>` : ""}
              </span>
            </div>
          </div>
        </div>`;
      })
      .join("");

    feed.scrollTop = feed.scrollHeight;

    feed.querySelectorAll("[data-reply-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = messages.find((m) => m.id === btn.getAttribute("data-reply-id"));
        if (!found) return;
        replyTo = { id: found.id, senderName: found.senderName, text: found.text.slice(0, 90) };
        $("reply-author").textContent = replyTo.senderName;
        $("reply-snippet").textContent = replyTo.text;
        $("reply-banner").style.display = "flex";
        $("message-input").focus();
      });
    });

    feed.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-delete-id");
        await api(`/api/messages/${encodeURIComponent(id)}`, { method: "DELETE" });
      });
    });

    feed.querySelectorAll("[data-react-id], [data-quick-react]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-react-id") || btn.getAttribute("data-quick-react");
        const emoji = btn.getAttribute("data-emoji");
        await api(`/api/messages/${encodeURIComponent(id)}/react`, {
          method: "POST",
          body: JSON.stringify({ emoji }),
        });
      });
    });
  }

  // ── Real-Time SSE Stream ─────────────────────────────────────────────────
  function connectStream() {
    if (eventSource) eventSource.close();
    eventSource = new EventSource("/api/stream");

    eventSource.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.roomId === currentRoomKey() && !messages.some((m) => m.id === msg.id)) {
        messages.push(msg);
        renderMessages();
      }
    });

    eventSource.addEventListener("reaction", (ev) => {
      const data = JSON.parse(ev.data);
      const target = messages.find((m) => m.id === data.id);
      if (target) {
        target.reactions = data.reactions;
        renderMessages();
      }
    });

    eventSource.addEventListener("delete", (ev) => {
      const data = JSON.parse(ev.data);
      messages = messages.filter((m) => m.id !== data.id);
      renderMessages();
    });

    eventSource.addEventListener("typing", (ev) => {
      const data = JSON.parse(ev.data);
      if (data.roomId === currentRoomKey() && currentUser && data.userId !== currentUser.id) {
        if (data.isTyping) {
          $("typing-bar").textContent = `${data.userName} is typing…`;
          $("typing-bar").style.display = "block";
        } else {
          $("typing-bar").style.display = "none";
        }
      }
    });

    eventSource.addEventListener("room", (ev) => {
      const room = JSON.parse(ev.data);
      if (!rooms.some((r) => r.id === room.id)) {
        rooms.push(room);
        renderSidebar();
      }
    });

    eventSource.addEventListener("presence", (ev) => {
      const u = JSON.parse(ev.data);
      if (currentUser && u.id === currentUser.id) {
        currentUser = u;
        renderProfileFooter();
      } else {
        const idx = contacts.findIndex((c) => c.id === u.id);
        if (idx !== -1) contacts[idx] = u;
        else contacts.push(u);
        renderSidebar();
      }
    });
  }

  // ── Composer, Modals & Tools ─────────────────────────────────────────────
  function initWorkspaceListeners() {
    $("composer-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = $("message-input");
      const text = input.value.trim();
      if (!text) return;
      input.value = "";

      const payload = {
        text,
        replyTo,
        ...(activeTarget.kind === "dm" ? { peerId: activeTarget.id } : { roomId: activeTarget.id }),
      };
      replyTo = null;
      $("reply-banner").style.display = "none";

      const data = await api("/api/messages", { method: "POST", body: JSON.stringify(payload) });
      if (data.message && !messages.some((m) => m.id === data.message.id)) {
        messages.push(data.message);
      }
      if (data.botMessage && !messages.some((m) => m.id === data.botMessage.id)) {
        messages.push(data.botMessage);
      }
      renderMessages();
    });

    $("message-input").addEventListener("input", () => {
      if (!token) return;
      clearTimeout(typingTimeout);
      const body = activeTarget.kind === "dm" ? { peerId: activeTarget.id, isTyping: true } : { roomId: activeTarget.id, isTyping: true };
      api("/api/typing", { method: "POST", body: JSON.stringify(body) }).catch(() => {});
      typingTimeout = setTimeout(() => {
        const stopBody = activeTarget.kind === "dm" ? { peerId: activeTarget.id, isTyping: false } : { roomId: activeTarget.id, isTyping: false };
        api("/api/typing", { method: "POST", body: JSON.stringify(stopBody) }).catch(() => {});
      }, 1500);
    });

    $("cancel-reply-btn").addEventListener("click", () => {
      replyTo = null;
      $("reply-banner").style.display = "none";
    });

    $("emoji-toggle-btn").addEventListener("click", () => {
      const pop = $("emoji-popover");
      pop.style.display = pop.style.display === "none" ? "grid" : "none";
    });

    $("emoji-popover").querySelectorAll("[data-emoji]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("message-input").value += btn.getAttribute("data-emoji");
        $("emoji-popover").style.display = "none";
        $("message-input").focus();
      });
    });

    $("contact-search").addEventListener("input", renderSidebar);
    $("msg-search").addEventListener("input", renderMessages);
    $("mobile-sidebar-btn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
    $("logout-btn").addEventListener("click", logout);

    $("export-chat-btn").addEventListener("click", () => {
      const lines = messages.map((m) => `[${formatTime(m.timestamp)}] ${m.senderName}: ${m.text}`);
      const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `convosphere-${activeTarget.name.replace(/[^a-z0-9]/gi, "_")}.txt`;
      a.click();
    });

    // Settings Modal
    $("open-settings-btn").addEventListener("click", () => {
      if (!currentUser) return;
      $("set-name").value = currentUser.name;
      $("set-status").value = currentUser.status || "";
      $("set-color").value = currentUser.color || "#6366f1";
      $("settings-modal").style.display = "flex";
    });
    $("close-settings-btn").addEventListener("click", () => ($("settings-modal").style.display = "none"));
    $("settings-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const out = await api("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: $("set-name").value.trim(),
          status: $("set-status").value.trim(),
          color: $("set-color").value,
        }),
      });
      currentUser = out.user;
      renderProfileFooter();
      $("settings-modal").style.display = "none";
    });

    // New Room Modal
    $("new-room-btn").addEventListener("click", () => ($("room-modal").style.display = "flex"));
    $("close-room-btn").addEventListener("click", () => ($("room-modal").style.display = "none"));
    $("room-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("room-name-input").value.trim();
      const topic = $("room-topic-input").value.trim();
      const data = await api("/api/rooms", { method: "POST", body: JSON.stringify({ name, topic }) });
      if (data.room && !rooms.some((r) => r.id === data.room.id)) {
        rooms.push(data.room);
      }
      $("room-name-input").value = "";
      $("room-topic-input").value = "";
      $("room-modal").style.display = "none";
      selectConversation({ kind: "channel", id: data.room.id, name: data.room.name, topic: data.room.topic });
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    initTheme();
    initAuthUI();
    initWorkspaceListeners();
    if (token) {
      $("auth-screen").style.display = "none";
      $("app-shell").style.display = "grid";
      await loadBootstrap();
      connectStream();
    }
  });
})();

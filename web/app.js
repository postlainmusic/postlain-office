(() => {
  "use strict";

  // ── Real Office Rooms (reflecting canonical architecture, no fake metrics) ──
  const ROOMS = [
    {
      id: "owner",
      name: "Executive Suite",
      short: "Owner",
      x: -2.2, y: -1.8, w: 2.2, d: 2.0, h: 0.75,
      color: "#38bdf8",
      accent: "#7dd3fc",
      badge: "Authority · Final Approval",
      desc: "Human Owner (studionopu@gmail.com). Giữ quyền tối cao về định hướng, chi phí, dữ liệu mật và nghiệm thu.",
      desks: [{ dx: 1.1, dy: 1.0, role: "CEO" }],
    },
    {
      id: "director",
      name: "Director Hub",
      short: "Director",
      x: 0.4, y: -1.8, w: 2.2, d: 2.0, h: 0.85,
      color: "#818cf8",
      accent: "#c4b5fd",
      badge: "Coordinator · Zero-Spend",
      desc: "AI Director điều phối dự án, ưu tiên nguồn lực và phân công trong phạm vi chính sách được ủy quyền.",
      desks: [{ dx: 0.7, dy: 1.0, role: "DIR" }, { dx: 1.5, dy: 1.0, role: "PM" }],
    },
    {
      id: "engineering",
      name: "Engineering Bay",
      short: "Dev Bay",
      x: -2.2, y: 0.6, w: 2.6, d: 2.0, h: 0.7,
      color: "#34d399",
      accent: "#6ee7b7",
      badge: "Phase 1 · Local Verified",
      desc: "Khu thực thi code, test và kiểm chứng cục bộ. Mọi thay đổi đi qua branch main và evidence thực tế.",
      desks: [{ dx: 0.7, dy: 1.0, role: "ENG" }, { dx: 1.35, dy: 1.0, role: "QA" }, { dx: 2.0, dy: 1.0, role: "OPS" }],
    },
    {
      id: "cao",
      name: "CAO Assurance",
      short: "CAO",
      x: 0.8, y: 0.6, w: 1.8, d: 2.0, h: 0.9,
      color: "#fbbf24",
      accent: "#fde68a",
      badge: "Independent Audit",
      desc: "Control & Assurance Office độc lập. Kiểm tra bằng chứng, chất lượng và giữ quyền emergency hold.",
      desks: [{ dx: 0.9, dy: 1.0, role: "CAO" }],
    },
    {
      id: "gateway",
      name: "Provider Gateway",
      short: "AI Gate",
      x: -0.9, y: -3.2, w: 2.4, d: 1.1, h: 0.55,
      color: "#f472b6",
      accent: "#fbcfe8",
      badge: "0/3 Connected · Phase 3",
      desc: "Cổng kết nối adapter chính thức (ChatGPT Plugin, Gemini MCP mcp.postlain.com, Antigravity). Không API trả phí.",
      desks: [{ dx: 0.6, dy: 0.55, role: "GPT" }, { dx: 1.2, dy: 0.55, role: "GEM" }, { dx: 1.8, dy: 0.55, role: "AGY" }],
    },
  ];

  const LINKS = [
    ["owner", "director"],
    ["director", "engineering"],
    ["director", "cao"],
    ["director", "gateway"],
    ["cao", "engineering"],
  ];

  // ── Runtime State (strictly real backend status) ──
  const state = {
    online: false,
    policyVersion: "—",
    selectedRoomId: null,
    camX: 0,
    camY: 20,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    dragDist: 0,
    pinchDist: null,
    roomPolygons: [],
  };

  // ── Single-Owner PIN Gate (SHA-256 hash from runtime config; zero hardcoded PIN) ──
  const MAX_PIN_ATTEMPTS = 5;
  const LOCKOUT_MS = 30_000;
  let pinBuffer = "";
  let pinAttempts = 0;
  let lockUntil = 0;

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function initPinGate() {
    const expectedHash = (window.__OFFICE_CONFIG__ && window.__OFFICE_CONFIG__.ownerPinHash) || "";
    const overlay = document.getElementById("pin-overlay");
    if (!expectedHash) {
      // No PIN hash configured in this runtime: keep unlocked for local inspection.
      overlay.classList.add("hidden");
      return;
    }
    if (sessionStorage.getItem("office_pin_ok") === expectedHash) {
      overlay.classList.add("hidden");
      return;
    }
    overlay.classList.remove("hidden");

    const dots = document.querySelectorAll("#pin-dots span");
    const errEl = document.getElementById("pin-error");
    const renderDots = () => dots.forEach((d, i) => d.classList.toggle("filled", i < pinBuffer.length));

    document.getElementById("pin-pad").addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (Date.now() < lockUntil) {
        const secs = Math.ceil((lockUntil - Date.now()) / 1000);
        errEl.textContent = `Đang khóa tạm ${secs}s do nhập sai nhiều lần.`;
        return;
      }
      errEl.textContent = "";
      const digit = btn.dataset.digit;
      const action = btn.dataset.action;
      if (action === "clear") pinBuffer = "";
      else if (action === "back") pinBuffer = pinBuffer.slice(0, -1);
      else if (digit && pinBuffer.length < 4) pinBuffer += digit;
      renderDots();

      if (pinBuffer.length === 4) {
        const enteredHash = await sha256Hex(pinBuffer);
        if (enteredHash.toLowerCase() === expectedHash.toLowerCase()) {
          sessionStorage.setItem("office_pin_ok", expectedHash);
          pinBuffer = "";
          pinAttempts = 0;
          overlay.classList.add("hidden");
        } else {
          pinAttempts += 1;
          pinBuffer = "";
          renderDots();
          if (pinAttempts >= MAX_PIN_ATTEMPTS) {
            lockUntil = Date.now() + LOCKOUT_MS;
            pinAttempts = 0;
            errEl.textContent = "Sai 5 lần. Khóa tạm 30 giây.";
          } else {
            errEl.textContent = `PIN không đúng (${pinAttempts}/${MAX_PIN_ATTEMPTS}).`;
          }
        }
      }
    });
  }

  // ── Real Backend Health Check ──
  function getApiBase() {
    const params = new URLSearchParams(window.location.search);
    return (params.get("api") || (window.__OFFICE_CONFIG__ && window.__OFFICE_CONFIG__.apiBase) || "").replace(/\/+$/, "");
  }

  async function refreshHealth() {
    const dot = document.getElementById("runtime-dot");
    const sub = document.getElementById("runtime-sub");
    const pillPolicy = document.getElementById("pill-policy");
    const caoPolicy = document.getElementById("cao-policy");
    const base = getApiBase();
    const url = `${base}/health`;
    try {
      const res = await fetch(url, { headers: { accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.online = data.status === "ok";
      state.policyVersion = data.policy_version || "—";
      dot.className = `status-dot ${state.online ? "online" : "offline"}`;
      sub.textContent = state.online ? `Runtime online · ${data.component || "postlain-office"}` : "Runtime chưa sẵn sàng";
      pillPolicy.textContent = state.policyVersion;
      caoPolicy.textContent = state.policyVersion;
    } catch {
      state.online = false;
      state.policyVersion = "local";
      dot.className = "status-dot offline";
      sub.textContent = "Local UI · Chưa nối Worker runtime";
      pillPolicy.textContent = "—";
      caoPolicy.textContent = "Chưa kết nối";
    }
  }

  // ── Isometric 3D Canvas Engine (ultra-light, 60fps mobile) ──
  const canvas = document.getElementById("office-canvas");
  const ctx = canvas.getContext("2d");

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function iso(x, y, z = 0) {
    const w = canvas.getBoundingClientRect().width;
    const h = canvas.getBoundingClientRect().height;
    const baseScale = Math.min(w, h) * 0.095 * state.zoom;
    const sx = w * 0.5 + state.camX + (x - y) * baseScale * 0.92;
    const sy = h * 0.54 + state.camY + (x + y) * baseScale * 0.48 - z * baseScale * 0.85;
    return [sx, sy];
  }

  function shade(hex, factor) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function drawPoly(pts, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }

  function drawBox(x, y, w, d, h, topColor, leftColor, rightColor, stroke) {
    const p00 = iso(x, y, 0);
    const p10 = iso(x + w, y, 0);
    const p11 = iso(x + w, y + d, 0);
    const p01 = iso(x, y + d, 0);
    const t00 = iso(x, y, h);
    const t10 = iso(x + w, y, h);
    const t11 = iso(x + w, y + d, h);
    const t01 = iso(x, y + d, h);

    drawPoly([p01, p11, t11, t01], leftColor, stroke, 0.8);
    drawPoly([p10, p11, t11, t10], rightColor, stroke, 0.8);
    drawPoly([t00, t10, t11, t01], topColor, stroke, 0.9);
    return [t00, t10, t11, t01];
  }

  function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function render(timeMs) {
    const t = timeMs * 0.001;
    const w = canvas.getBoundingClientRect().width;
    const h = canvas.getBoundingClientRect().height;
    ctx.clearRect(0, 0, w, h);

    // Subtle floating HQ platform
    drawBox(-3.0, -3.7, 6.4, 7.0, 0.22, "rgba(18, 28, 48, 0.95)", "rgba(10, 16, 30, 0.98)", "rgba(14, 22, 40, 0.98)", "rgba(56, 189, 248, 0.22)");

    // Subtle isometric grid lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
    ctx.lineWidth = 1;
    for (let gx = -2.5; gx <= 3.0; gx += 0.5) {
      const a = iso(gx, -3.6, 0.23);
      const b = iso(gx, 3.2, 0.23);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    for (let gy = -3.5; gy <= 3.0; gy += 0.5) {
      const a = iso(-2.9, gy, 0.23);
      const b = iso(3.3, gy, 0.23);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }

    // Connection pathways between rooms (structural topology only)
    const roomById = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
    LINKS.forEach(([aId, bId], idx) => {
      const a = roomById[aId];
      const b = roomById[bId];
      const p1 = iso(a.x + a.w / 2, a.y + a.d / 2, 0.26);
      const p2 = iso(b.x + b.w / 2, b.y + b.d / 2, 0.26);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();

      // Gentle ambient pulse only when runtime online
      if (state.online) {
        const u = (t * 0.22 + idx * 0.19) % 1;
        const qx = p1[0] + (p2[0] - p1[0]) * u;
        const qy = p1[1] + (p2[1] - p1[1]) * u;
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(qx, qy, 2.8, 0, Math.PI * 2); ctx.fill();
      }
    });

    // Sort rooms back-to-front for proper isometric occlusion
    const sorted = [...ROOMS].sort((a, b) => (a.x + a.y) - (b.x + b.y));
    state.roomPolygons = [];

    for (const room of sorted) {
      const selected = room.id === state.selectedRoomId;
      const pulse = 0.04 * Math.sin(t * 2 + room.x);
      const zBase = 0.23;
      const rTop = selected ? shade(room.color, 0.62) : "rgba(22, 34, 58, 0.92)";
      const rLeft = selected ? shade(room.color, 0.36) : "rgba(15, 23, 42, 0.96)";
      const rRight = selected ? shade(room.color, 0.45) : "rgba(18, 28, 48, 0.96)";
      const rStroke = selected ? room.accent : `${room.color}66`;

      const topPoly = drawBox(room.x, room.y, room.w, room.d, zBase + room.h * 0.36 + (selected ? 0.08 : 0), rTop, rLeft, rRight, rStroke);
      state.roomPolygons.push({ id: room.id, poly: topPoly });

      // Glowing room perimeter accent strip
      const glow = selected ? 0.95 : 0.45 + pulse;
      ctx.strokeStyle = room.accent;
      ctx.globalAlpha = glow;
      ctx.lineWidth = selected ? 2.2 : 1.2;
      ctx.beginPath();
      topPoly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Stylized 3D desks & agent silhouettes inside each room
      const deskZ = zBase + room.h * 0.36 + (selected ? 0.08 : 0);
      room.desks.forEach((desk, i) => {
        const ax = room.x + desk.dx;
        const ay = room.y + desk.dy;
        drawBox(ax - 0.16, ay - 0.1, 0.32, 0.2, 0.12, "#1e293b", "#0f172a", "#162033", `${room.color}55`);
        const head = iso(ax, ay, deskZ + 0.36 + 0.025 * Math.sin(t * 2.4 + i));
        // Subtle glowing avatar dot
        ctx.fillStyle = room.accent;
        ctx.beginPath(); ctx.arc(head[0], head[1], selected ? 5.5 : 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.font = "600 8px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(desk.role, head[0], head[1] - 8);
      });

      // Room label
      const labelPos = iso(room.x + room.w / 2, room.y + room.d + 0.12, zBase + 0.12);
      ctx.fillStyle = selected ? "#ffffff" : "#cbd5e1";
      ctx.font = `${selected ? "700" : "600"} 10px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(room.short.toUpperCase(), labelPos[0], labelPos[1]);
    }

    requestAnimationFrame(render);
  }

  // ── Room Selection & UI Wiring ──
  function selectRoom(id) {
    state.selectedRoomId = id;
    const room = ROOMS.find((r) => r.id === id);
    const tt = document.getElementById("room-tooltip");
    document.querySelectorAll(".room-chip").forEach((c) => c.classList.toggle("active", c.dataset.room === id));
    if (!room) {
      tt.classList.add("hidden");
      return;
    }
    document.getElementById("tt-name").textContent = room.name;
    document.getElementById("tt-desc").textContent = room.desc;
    document.getElementById("tt-badge").textContent = room.badge;
    tt.classList.remove("hidden");
  }

  function initChips() {
    const container = document.getElementById("room-chips");
    ROOMS.forEach((r) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "room-chip";
      btn.dataset.room = r.id;
      btn.textContent = r.short;
      btn.addEventListener("click", () => selectRoom(r.id));
      container.appendChild(btn);
    });
  }

  // Pointer & touch interactions
  canvas.addEventListener("pointerdown", (e) => {
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.dragDist = 0;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.camX += dx;
    state.camY += dy;
    state.dragDist += Math.hypot(dx, dy);
    state.lastX = e.clientX;
    state.lastY = e.clientY;
  });
  window.addEventListener("pointerup", (e) => {
    if (state.dragging && state.dragDist < 8) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      let hit = null;
      for (let i = state.roomPolygons.length - 1; i >= 0; i--) {
        if (pointInPoly(px, py, state.roomPolygons[i].poly)) {
          hit = state.roomPolygons[i].id;
          break;
        }
      }
      selectRoom(hit);
    }
    state.dragging = false;
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    state.zoom = Math.min(2.1, Math.max(0.6, state.zoom - e.deltaY * 0.001));
  }, { passive: false });

  // Tabs & Drawer
  const drawer = document.getElementById("drawer");
  document.getElementById("drawer-handle").addEventListener("click", () => {
    if (drawer.classList.contains("expanded")) drawer.classList.remove("expanded");
    else if (drawer.classList.contains("collapsed")) drawer.classList.remove("collapsed");
    else drawer.classList.add("expanded");
  });
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${target}`));
      drawer.classList.remove("collapsed");
    });
  });

  document.getElementById("tt-close").addEventListener("click", () => selectRoom(null));
  document.getElementById("btn-reset-cam").addEventListener("click", () => {
    state.camX = 0; state.camY = 20; state.zoom = 1;
  });
  document.getElementById("btn-refresh").addEventListener("click", refreshHealth);

  // Boot
  initPinGate();
  initChips();
  resize();
  window.addEventListener("resize", resize);
  refreshHealth();
  requestAnimationFrame(render);
})();

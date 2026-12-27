/* The dock at the edge of the page: magnification, dragging, position, themes, and the light it throws. */
window.Dock = (() => {
  const $ = id => document.getElementById(id), root = document.documentElement, body = document.body;
  const place = $("dockplace"), dock = $("dock"), tiles = [...dock.querySelectorAll("a")], canvas = $("light");
  const kids = () => [...dock.querySelectorAll(":scope > a, :scope > hr")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(pointer: coarse)"), small = matchMedia("(max-width: 760px)");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

  /* Dock++'s themes: name, accent, background. */
  const THEMES = [["Mono", "FFFFFF", "000000"], ["Neon", "39FF88", "0F0F0F"], ["Ice", "5AC8FA", "0B1420"], ["Amber", "FFB000", "17120A"], ["Crimson", "FF453A", "180B0D"],
    ["Violet", "BF8CFF", "140E1F"], ["Graphite", "E5E5EA", "2C2C2E"], ["Mint", "7CF5C8", "0B1512"], ["Sunset", "FF7A59", "1A0F0C"], ["Ocean", "3DA9FC", "081521"]];
  const look = { name: "Mono", accent: "FFFFFF", background: "000000", radius: 22, size: 52, gap: 10, zoom: 1.5, near: true, names: true, hide: false, edge: "bottom" };
  /* A spring: v goes to a goal with some bounce. */
  const spring = (s, goal, dt, stiff = 240, damp = 21) => { s.v += ((goal - s.x) * stiff - s.v * damp) * dt; s.x += s.v * dt; if (Math.abs(goal - s.x) < 0.02 && Math.abs(s.v) < 0.4) { s.x = goal; s.v = 0; return false; } return true; };
  const still = () => ({ x: 0, v: 0 });

  // MARK: Themes
  const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const own = tiles.map(t => rgb(t.style.getPropertyValue("--c").replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3")));
  const state = tiles.map((_, i) => ({ colour: [...own[i]], paint: null, paintAt: 0, scale: 1, glow: 0.62, x: still(), y: still(), bow: still(), pulse: -1, struck: 0 }));
  const dark = hex => { const [r, g, b] = rgb(hex); return 0.299 * r + 0.587 * g + 0.114 * b < 0.55; };
  let source = null;      // where the last click was: a new colour spreads from there
  let cloth = null;       // the colours of a holiday, worn over the theme until it comes down or another theme is picked
  const wear = () => {
    const accent = cloth ? cloth.accent : look.accent;
    root.style.setProperty("--accent", "#" + accent);
    root.style.setProperty("--on-accent", dark(accent) ? "#fff" : "#000");
    root.style.setProperty("--dock", "#" + (cloth ? cloth.base : look.background));
    root.style.setProperty("--dock2", "#" + (cloth ? cloth.second : look.background));
    root.style.setProperty("--rim", cloth ? "#" + cloth.extra + "8c" : "rgb(255 255 255/.15)");
    root.style.setProperty("--radius", look.radius);
    const plain = look.name === "Mono" ? null : rgb(look.accent), pair = cloth && [rgb(cloth.accent), rgb(cloth.extra)], now = performance.now();
    state.forEach((s, i) => {
      const paint = pair ? pair[i % 2] : plain;
      if (String(s.goal) === String(paint)) return;
      const b = tiles[i].getBoundingClientRect(), far = source ? Math.abs((upright() ? source.y : source.x) - (upright() ? b.top + b.height / 2 : b.left + b.width / 2)) : 0;
      s.goal = paint; s.paintAt = now + far * 0.75;
      if (source && b.width) setTimeout(() => { s.pulse = 0; Sound.note(i, 0.1); wake(); }, far * 0.75);
    });
    $("openLook").href = "dockpp://theme/" + packed();
    wake();
  };
  const packed = () => {
    const theme = { name: look.name, accent: look.accent, background: look.background, radius: look.radius };
    return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(theme)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const unpack = text => {
    if (!/^[\w-]{16,}$/.test(text)) return null;
    try {
      const t = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
      const hex = v => /^[0-9A-F]{6}$/i.test(v);
      return t && typeof t.name === "string" && hex(t.accent) && hex(t.background) ? t : null;
    } catch { return null; }
  };

  const box = $("themes");
  THEMES.forEach(([name, accent, background], i) => {
    const label = document.createElement("label");
    label.className = "theme";
    label.style.cssText = `--a:#${accent};--b:#${background}`;
    label.innerHTML = `<input type="radio" name="theme" value="${name}"${i ? "" : " checked"}><span><i></i><i></i><i></i><i></i></span>${name}`;
    box.append(label);
  });

  // MARK: Settings
  const studio = $("studio"), field = studio.elements, outputs = new Map();
  studio.querySelectorAll("input[type=range]").forEach(r => { outputs.set(r.name, r.previousElementSibling); });
  const read = () => {
    studio.querySelectorAll("input[type=range]").forEach(r => {
      look[r.name] = +r.value;
      outputs.get(r.name).textContent = (r.step < 1 ? (+r.value).toFixed(2).replace(/0$/, "") : r.value) + r.dataset.unit;
      r.style.setProperty("--fill", (r.value - r.min) / (r.max - r.min) * 100 + "%");
    });
    for (const name of ["near", "names", "hide"]) look[name] = field[name].checked;
    look.edge = small.matches ? "bottom" : field.edge.value;
    const t = THEMES.find(t => t[0] === field.theme.value);
    if (t) [look.name, look.accent, look.background] = t;
    body.dataset.edge = look.edge;
    body.classList.toggle("nonames", !look.names);
    wear();
    document.dispatchEvent(new Event("dockchange"));
  };
  /* What you changed is still there on your next visit. */
  const keep = () => { try { localStorage.setItem("dock", JSON.stringify({ ...look, edge: field.edge.value, order: kids().map(c => c.hash || "-") })); } catch {} };
  const recall = () => {
    let k = null;
    try { k = JSON.parse(localStorage.getItem("dock")); } catch {}
    if (!k) return;
    for (const r of studio.querySelectorAll("input[type=range]")) if (Number.isFinite(k[r.name])) r.value = k[r.name];
    for (const name of ["near", "names", "hide"]) field[name].checked = !!k[name];
    if (["left", "right", "bottom"].includes(k.edge)) field.edge.value = k.edge;
    const known = THEMES.some(t => t[0] === k.name);
    if (!known && /^[0-9A-F]{6}$/.test(k.accent) && /^[0-9A-F]{6}$/.test(k.background)) { studio.querySelectorAll("[name=theme]").forEach(r => { r.checked = false; }); look.name = String(k.name).slice(0, 40); look.accent = k.accent; look.background = k.background; }
    else if (known) field.theme.value = k.name;
    if (Array.isArray(k.order)) {
      const lines = [...dock.querySelectorAll("hr")], left = [...tiles];
      const next = k.order.map(h => h === "-" ? lines.shift() : left.splice(left.findIndex(t => t.hash === h), left.some(t => t.hash === h) ? 1 : 0)[0]).filter(Boolean);
      dock.append(...next, ...lines, ...left);
    }
  };
  const first = kids();
  const reset = () => { cloth = null; try { localStorage.removeItem("dock"); } catch {} studio.reset(); dock.append(...first); read(); peek(false); };
  addEventListener("pointerdown", e => { source = { x: e.clientX, y: e.clientY }; }, true);
  studio.addEventListener("input", () => { read(); keep(); });
  /* A theme takes over from the holiday's colours, also the one that was chosen before. */
  studio.addEventListener("click", e => { if (cloth && e.target.name === "theme") { cloth = null; read(); } });
  studio.addEventListener("submit", e => e.preventDefault());
  small.addEventListener("change", read);
  $("copyLook").addEventListener("click", async () => {
    const link = location.href.split("#")[0] + "#" + packed(), note = $("lookNote");
    try { await navigator.clipboard.writeText(link); note.textContent = "Copied. Anyone who opens it sees this page in " + look.name + "."; }
    catch { note.textContent = link; }
  });
  const set = (name, value) => { const e = field[name]; if (e.type === "checkbox") e.checked = value; else e.value = value; read(); keep(); peek(false); };
  /* Any accent, with a dark background made from it. */
  const custom = (name, accent, background) => {
    studio.querySelectorAll("[name=theme]").forEach(r => { r.checked = false; });
    cloth = null;
    look.name = name; look.accent = accent.toUpperCase();
    look.background = (background || rgb(accent).map(v => Math.round(v * 24 + 4).toString(16).padStart(2, "0")).join("")).toUpperCase();
    wear();
  };

  /* A theme link made in Dock++ dresses the page and offers to open the app. */
  const gift = $("gift");
  const open = () => {
    if (location.hash.startsWith("#holiday-")) return;      // holidays.js opens those
    const text = location.hash.slice(1), t = text && !document.getElementById(text) ? unpack(text) : null;
    if (!t) return;
    if (Number.isFinite(t.radius)) { look.radius = clamp(t.radius, 0, 40); field.radius.value = look.radius; }
    outputs.get("radius").textContent = Math.round(look.radius) + " pt";
    const known = THEMES.find(k => k[0] === t.name && k[1] === t.accent.toUpperCase());
    cloth = null;
    if (known) { field.theme.value = t.name; read(); } else custom(t.name.slice(0, 40), t.accent, t.background);
    $("giftName").textContent = "“" + look.name + "”";
    $("giftOpen").href = "dockpp://theme/" + text;
    gift.hidden = false;
  };
  $("giftClose").addEventListener("click", () => { gift.hidden = true; });

  // MARK: Movement
  let pointer = null, hand = { x: 0, y: 0, on: 0, goal: 0 }, before = null, scrollAt = 0, size = 0, margin = 0, running = false, last = 0, drawn = 0, clock = 8, paused = false, level = 0;
  let held = null, carried = null;                    // an icon, or the whole dock
  const px = still(), py = still();
  function upright() { return look.edge !== "bottom"; }
  const shown = () => tiles.filter(t => t.offsetParent !== null);
  /* The biggest icon that still fits along the edge. */
  const room = () => {
    const long = upright() ? innerHeight - 24 : innerWidth - 24, count = shown().length, lines = small.matches ? 1 : 2, wide = small.matches || upright() ? 0 : 0.7;
    const gap = Math.min(look.gap, small.matches ? 7 : 12);
    return (long - 2 * lines - (count + lines - 1) * gap) / (count + wide + 0.42);
  };
  const wanted = () => {
    const p = clamp(scrollAt / (innerHeight * 0.6), 0, 1), ease = p * p * (3 - 2 * p), most = room();
    const big = Math.min(look.size * (small.matches || upright() ? 1 : 1.5), most, 104), rest = Math.min(look.size, most);
    return { size: mix(Math.max(big, rest), rest, ease), margin: mix(small.matches || upright() ? 14 : innerHeight * 0.075, 10, ease) };
  };
  const lamp = () => {
    // Bright in the hero, softer where looks are chosen and where you download.
    const seen = id => { const r = $(id).getBoundingClientRect(); return clamp(1 - Math.abs(r.top + r.height / 2 - innerHeight / 2) / (r.height / 2 + innerHeight * 0.4), 0, 1); };
    return Math.max(1 - clamp(scrollAt / (innerHeight * 0.85), 0, 1), Math.min(1, seen("looks") * 1.8) * 0.4, Math.min(1, seen("holidays") * 1.8) * 0.3, Math.min(1, seen("download") * 1.8) * 0.62);
  };
  const middle = b => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });

  const frame = now => {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016), quick = calm.matches ? 1 : 1 - Math.exp(-dt * 15), slow = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
    last = now;
    let moving = false;
    const goal = wanted(), to = (a, b, t) => { const v = a + (b - a) * t; if (Math.abs(b - v) > 0.004) { moving = true; return v; } return b; };
    size = size ? to(size, goal.size, quick) : goal.size;
    margin = size ? to(margin, goal.margin, quick) : goal.margin;
    place.style.setProperty("--s", size.toFixed(2));
    root.style.setProperty("--side", (upright() ? size * 1.38 + 34 : 0).toFixed(0) + "px");
    place.style.setProperty("--m", margin.toFixed(2));
    place.style.setProperty("--g", Math.min(look.gap, small.matches ? 7 : size < look.size - 1 ? 12 : 32) * clamp(size / look.size, 0.6, 1));

    // The whole dock, in your hand or on its way back to an edge.
    if (carried?.moved) {
      const c = middle(dock.getBoundingClientRect());
      px.v = py.v = 0; px.x = carried.x - (c.x - px.x); py.x = carried.y - (c.y - py.x);
      moving = true;
    } else { const a = spring(px, 0, dt, 190, 19), b = spring(py, 0, dt, 190, 19); if (a || b) moving = true; }
    place.style.setProperty("--dx", px.x.toFixed(1) + "px"); place.style.setProperty("--dy", py.x.toFixed(1) + "px");

    const boxes = tiles.map(t => t.getBoundingClientRect()), vertical = upright();
    tiles.forEach((t, i) => {
      const b = boxes[i], s = state[i], m = vertical ? b.top + b.height / 2 : b.left + b.width / 2;
      let k = 0;
      if (pointer && b.width && !carried?.moved) {
        const d = Math.abs((vertical ? pointer.y : pointer.x) - m) / size;
        k = look.near ? Math.exp(-d * d / 1.5) : d < 0.6 ? 1 : 0;
      }
      s.scale = to(s.scale, 1 + (look.zoom - 1) * k, quick);
      s.glow = to(s.glow, t.classList.contains("here") && scrollAt > innerHeight * 0.5 ? 1 : 0.62 + k * 0.75, slow);
      t.style.setProperty("--k", s.scale.toFixed(4));
      if (held?.moved && held.i === i) {
        s.x.v = s.y.v = 0; s.x.x = held.x - (b.left + b.width / 2 - s.x.x); s.y.x = held.y - (b.top + b.height / 2 - s.y.x);
        moving = true;
      } else { const p = spring(s.x, 0, dt), q = spring(s.y, 0, dt); if (p || q) moving = true; }
      t.style.transform = s.x.x || s.y.x ? `translate(${s.x.x.toFixed(1)}px,${s.y.x.toFixed(1)}px)` : "";
      if (now >= s.paintAt) s.paint = s.goal; else moving = true;
      for (let c = 0; c < 3; c++) s.colour[c] = to(s.colour[c], s.paint ? mix(own[i][c], s.paint[c], 0.86) : own[i][c], slow);
      if (spring(s.bow, 0, dt, 260, 3.4) && Math.abs(s.bow.x) + Math.abs(s.bow.v) > 0.01) moving = true; else if (Math.abs(s.bow.v) < 0.05) s.bow.x = s.bow.v = 0;
      if (s.pulse >= 0) { s.pulse += dt; if (s.pulse > 1.6) s.pulse = -1; else moving = true; }
    });
    hand.on = to(hand.on, hand.goal, slow);

    level = lamp();
    canvas.style.opacity = level > 0.004 ? 1 : 0;
    // When only the light itself moves, half the frames are enough.
    if (window.Light && level > 0.004 && !moving && now - drawn < 30) moving = true;
    else if (window.Light && level > 0.004) {
      if (!paused) clock += Math.min(0.05, (now - drawn) / 1000);
      drawn = now;
      const edge = { bottom: 0, left: 1, right: 2 }[look.edge], d = dock.getBoundingClientRect(), long = edge ? innerWidth : innerHeight;
      const base = edge === 0 ? innerHeight - d.top - d.height * 0.5 : edge === 1 ? d.right - d.width * 0.5 : innerWidth - d.left - d.width * 0.5;
      const list = tiles.map((t, i) => { const s = state[i]; return { at: vertical ? boxes[i].top + boxes[i].height / 2 : boxes[i].left + boxes[i].width / 2, r: s.colour[0], g: s.colour[1], b: s.colour[2], bow: s.bow.x, pulse: s.pulse, on: boxes[i].width ? s.glow * (t.classList.contains("clock") ? 0.45 : 1) : 0 }; });
      const high = (edge === 0 ? innerHeight - hand.y : edge === 1 ? hand.x : innerWidth - hand.x) - base;
      Light.draw({ list, base, wide: Math.max(size * 1.9, 74), edge, level, time: calm.matches ? 12 : clock, hand: { x: edge ? hand.y : hand.x, y: high / long, on: hand.on } });
      if (!calm.matches && !paused) moving = true;
    }
    if (moving && !document.hidden) requestAnimationFrame(frame); else running = false;
  };
  function wake() { if (!running && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  addEventListener("scroll", () => {
    const by = scrollY - scrollAt;
    scrollAt = scrollY;
    if (level > 0.05 && !calm.matches) state.forEach((s, i) => { s.bow.v += clamp(by, -60, 60) * 0.012 * (i % 2 ? 1 : -1); });
    wake();
  }, { passive: true });
  addEventListener("resize", wake);
  document.addEventListener("visibilitychange", wake);

  /* Brushing through the light plays it like strings. */
  addEventListener("pointermove", e => {
    if (level < 0.05 || calm.matches) { before = null; return; }
    const v = upright(), a = v ? e.clientY : e.clientX, over = dock.contains(e.target) || e.target.closest?.(".studio,.facts,.gift,.menu,.float");
    hand.x = e.clientX; hand.y = e.clientY; hand.goal = over ? 0 : 1;
    if (before !== null && !over && e.timeStamp - before.t < 120) {
      const now = performance.now(), speed = clamp((a - before.a) / Math.max(4, e.timeStamp - before.t), -4, 4);
      tiles.forEach((t, i) => {
        const b = t.getBoundingClientRect(), at = v ? b.top + b.height / 2 : b.left + b.width / 2, s = state[i];
        if (!b.width || (before.a - at) * (a - at) >= 0 || now - s.struck < 110) return;
        s.struck = now; s.bow.v += speed * 3.4 + Math.sign(speed) * 1.6; s.pulse = 0;
        Sound.note(i, 0.06 + Math.min(0.2, Math.abs(speed) * 0.09));
      });
    }
    before = { a, t: e.timeStamp };
    wake();
  }, { passive: true });
  root.addEventListener("pointerleave", () => { hand.goal = 0; before = null; wake(); });
  addEventListener("pointerup", e => { if (e.pointerType === "touch") { hand.goal = 0; before = null; wake(); } });

  let over = -1;
  dock.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    pointer = { x: e.clientX, y: e.clientY };
    const i = tiles.indexOf(e.target.closest("a"));
    if (i !== over) { over = i; if (i >= 0) Sound.tick(); }
    wake();
  });
  dock.addEventListener("pointerleave", () => { pointer = null; over = -1; wake(); });

  // MARK: Dragging: an icon to another place, or the dock itself to another edge
  let dragged = false;
  dock.addEventListener("dragstart", e => e.preventDefault());
  dock.addEventListener("pointerdown", e => {
    dragged = false;
    if (e.button || e.pointerType === "touch") return;
    const i = tiles.indexOf(e.target.closest("a")), from = { sx: e.clientX, sy: e.clientY, moved: false, id: e.pointerId };
    if (i >= 0) { const c = middle(tiles[i].getBoundingClientRect()); held = { ...from, i, gx: e.clientX - c.x, gy: e.clientY - c.y }; }
    else if (!small.matches) { const c = middle(dock.getBoundingClientRect()); carried = { ...from, gx: e.clientX - c.x, gy: e.clientY - c.y }; }
  });
  const reorder = () => {
    const v = upright(), me = tiles[held.i], others = kids().filter(c => c !== me && c.offsetParent !== null);
    const rest = c => { const b = c.getBoundingClientRect(), s = state[tiles.indexOf(c)]; return (v ? b.top + b.height / 2 : b.left + b.width / 2) - (s ? (v ? s.y.x : s.x.x) : 0); };
    const next = others.find(c => rest(c) > (v ? held.y : held.x)) || null;
    if (next === me.nextElementSibling || (next && me.nextElementSibling && kids().slice(kids().indexOf(me) + 1).find(c => c.offsetParent !== null) === next)) return;
    const was = tiles.map(t => middle(t.getBoundingClientRect()));
    dock.insertBefore(me, next);
    tiles.forEach((t, i) => { const c = middle(t.getBoundingClientRect()); state[i].x.x += was[i].x - c.x; state[i].y.x += was[i].y - c.y; });
    Sound.tick();
  };
  addEventListener("pointermove", e => {
    const d = held || carried;
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
      d.moved = dragged = true;
      body.classList.add("dragging");
      if (held) tiles[held.i].classList.add("held"); else dock.classList.add("held");
      close();
    }
    d.x = e.clientX - d.gx; d.y = e.clientY - d.gy;
    if (held) reorder();
    else {
      const x = e.clientX / innerWidth, edge = x < 0.17 ? "left" : x > 0.83 ? "right" : e.clientY > innerHeight * 0.55 ? "bottom" : look.edge;
      if (edge !== look.edge) { d.gx = d.gy = 0; field.edge.value = edge; read(); Sound.drop(); }
    }
    wake();
  });
  const letGo = () => {
    const d = held || carried;
    if (!d) return;
    if (d.moved) { Sound.drop(); keep(); if (carried) { state.forEach((s, i) => { s.pulse = 0; s.bow.v += (i % 2 ? 3 : -3); }); } setTimeout(() => { dragged = false; }, 0); }
    if (held) tiles[held.i].classList.remove("held");
    dock.classList.remove("held"); body.classList.remove("dragging");
    held = carried = null;
    wake();
  };
  addEventListener("pointerup", letGo);
  addEventListener("pointercancel", letGo);
  dock.addEventListener("click", e => {
    if (dragged) { e.preventDefault(); return; }
    const i = tiles.indexOf(e.target.closest("a"));
    if (i >= 0) { state[i].pulse = 0; Sound.note(i); wake(); }
  });

  /* Auto-hide, like the app: the dock leaves, and touching the edge brings it back. */
  let away = 0;
  function peek(near) { clearTimeout(away); if (!look.hide || touch.matches || near) { place.classList.remove("away"); } else away = setTimeout(() => place.classList.add("away"), 500); }
  addEventListener("pointermove", e => {
    if (!look.hide) return;
    const d = look.edge === "bottom" ? innerHeight - e.clientY : look.edge === "left" ? e.clientX : innerWidth - e.clientX;
    peek(d < (place.classList.contains("away") ? 12 : look.size * look.zoom + 34) || !!carried);
  }, { passive: true });
  dock.addEventListener("focusin", () => peek(true));
  dock.addEventListener("focusout", () => peek(false));

  // MARK: Where you are
  const targets = tiles.map(t => $(t.hash.slice(1)));
  const mark = () => {
    const line = innerHeight * 0.45;
    let now = 0;
    targets.forEach((s, i) => { if (s.getBoundingClientRect().top <= line && (targets[now].offsetTop <= s.offsetTop)) now = i; });
    if (scrollY + innerHeight > root.scrollHeight - 80) now = tiles.length - 1;
    tiles.forEach((t, i) => { t.classList.toggle("here", i === now); i === now ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current"); });
  };
  addEventListener("scroll", mark, { passive: true });

  // MARK: The clock and the calendar icon
  const tell = () => {
    const d = new Date(), put = (q, v) => document.querySelectorAll(q).forEach(e => { e.textContent = v; });
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    put("[data-time]", time.replace(/\s?[ap]\.?m\.?/i, "")); put("[data-clock]", time);
    put("[data-date]", d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }).replace(",", ""));
    put("[data-month]", d.toLocaleDateString([], { month: "short" })); put("[data-day]", d.getDate());
  };
  tell();
  setInterval(tell, 10000);

  // MARK: Right-click
  const menu = $("menu");
  function close() { menu.hidden = true; }
  dock.addEventListener("contextmenu", e => {
    e.preventDefault();
    const rows = [["Left", () => set("edge", "left"), look.edge === "left"], ["Bottom", () => set("edge", "bottom"), look.edge === "bottom"], ["Right", () => set("edge", "right"), look.edge === "right"], null,
      ["Magnify neighbours too", () => set("near", !look.near), look.near], ["Auto-hide", () => set("hide", !look.hide), look.hide], null, ...(cloth || body.dataset.holiday ? [["Take the holiday down", () => Holidays.down()]] : []), ["More settings", () => $("looks").scrollIntoView()], ["Start over", () => { Holidays.down(); reset(); }]];
    menu.replaceChildren(...rows.filter(r => !(small.matches && r && ["Left", "Right", "Bottom"].includes(r[0]))).map(r => {
      if (!r) return document.createElement("hr");
      const b = document.createElement("button"), check = r.length > 2;
      b.type = "button"; b.setAttribute("role", check ? "menuitemcheckbox" : "menuitem"); if (check) b.setAttribute("aria-checked", r[2]);
      b.textContent = r[0]; b.addEventListener("click", () => { close(); r[1](); });
      return b;
    }));
    menu.hidden = false;
    const m = menu.getBoundingClientRect();
    menu.style.left = clamp(e.clientX + 4, 8, innerWidth - m.width - 8) + "px";
    menu.style.top = clamp(e.clientY - (look.edge === "bottom" ? m.height + 6 : 0), 8, innerHeight - m.height - 8) + "px";
    menu.querySelector("button").focus({ preventScroll: true });
  });
  addEventListener("pointerdown", e => { if (!menu.contains(e.target)) close(); });
  addEventListener("keydown", e => {
    if (menu.hidden) return;
    const all = [...menu.querySelectorAll("button")], i = all.indexOf(document.activeElement);
    if (e.key === "Escape") { close(); dock.querySelector("a").focus({ preventScroll: true }); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length].focus(); }
  });

  scrollAt = scrollY;
  recall();
  read();
  open();
  addEventListener("hashchange", open);
  mark();
  return {
    themes: THEMES.map(t => t[0]), spring, still,
    theme: name => { cloth = null; field.theme.value = name; read(); keep(); }, colour: hex => { custom("My colour", hex); keep(); }, edge: e => set("edge", e), reset,
    freeze: () => { paused = !paused; wake(); return paused; },
    pulse: () => { tiles.forEach((t, i) => setTimeout(() => { state[i].pulse = 0; Sound.note(i, 0.12); wake(); }, i * 45)); },
    from: (x, y) => { source = { x, y }; },
    dress: colours => { cloth = colours; wear(); }, get side() { return look.edge; }, get size() { return look.size; }, get radius() { return look.radius; }, get first() { return tiles[0]; }
  };
})();

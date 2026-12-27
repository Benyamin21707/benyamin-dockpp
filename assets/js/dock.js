/* The dock at the edge of the page: magnification, position, themes, and the light it throws. */
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement, body = document.body;
  const place = $("dockplace"), dock = $("dock"), tiles = [...dock.querySelectorAll("a")], canvas = $("light");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(pointer: coarse)"), small = matchMedia("(max-width: 760px)");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

  /* Dock++'s themes: name, accent, background. */
  const THEMES = [["Mono", "FFFFFF", "000000"], ["Neon", "39FF88", "0F0F0F"], ["Ice", "5AC8FA", "0B1420"], ["Amber", "FFB000", "17120A"], ["Crimson", "FF453A", "180B0D"],
    ["Violet", "BF8CFF", "140E1F"], ["Graphite", "E5E5EA", "2C2C2E"], ["Mint", "7CF5C8", "0B1512"], ["Sunset", "FF7A59", "1A0F0C"], ["Ocean", "3DA9FC", "081521"]];
  const look = { name: "Mono", accent: "FFFFFF", background: "000000", radius: 22, size: 52, gap: 10, zoom: 1.5, near: true, names: true, hide: false, edge: "bottom" };

  // MARK: Themes
  const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const own = tiles.map(t => rgb(t.style.getPropertyValue("--c").replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3")));
  let tint = 0, tinted = rgb(look.accent);
  const colour = own.map(c => [...c]);
  const dark = hex => { const [r, g, b] = rgb(hex); return 0.299 * r + 0.587 * g + 0.114 * b < 0.55; };
  const wear = () => {
    root.style.setProperty("--accent", "#" + look.accent);
    root.style.setProperty("--on-accent", dark(look.accent) ? "#fff" : "#000");
    root.style.setProperty("--dock", "#" + look.background);
    root.style.setProperty("--radius", look.radius);
    tint = look.name === "Mono" ? 0 : 0.86;
    tinted = rgb(look.accent);
    const link = packed();
    $("openLook").href = "dockpp://theme/" + link;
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
  const studio = $("studio"), outputs = new Map();
  studio.querySelectorAll("input[type=range]").forEach(r => { outputs.set(r.name, r.previousElementSibling); });
  const read = () => {
    studio.querySelectorAll("input[type=range]").forEach(r => {
      look[r.name] = +r.value;
      outputs.get(r.name).textContent = (r.step < 1 ? (+r.value).toFixed(2).replace(/0$/, "") : r.value) + r.dataset.unit;
      r.style.setProperty("--fill", (r.value - r.min) / (r.max - r.min) * 100 + "%");
    });
    for (const name of ["near", "names", "hide"]) look[name] = studio.elements[name].checked;
    look.edge = small.matches ? "bottom" : studio.elements.edge.value;
    const t = THEMES.find(t => t[0] === studio.elements.theme.value);
    if (t) [look.name, look.accent, look.background] = t;
    body.dataset.edge = look.edge;
    body.classList.toggle("nonames", !look.names);
    wear();
  };
  studio.addEventListener("input", read);
  studio.addEventListener("submit", e => e.preventDefault());
  small.addEventListener("change", read);
  $("copyLook").addEventListener("click", async () => {
    const link = location.href.split("#")[0] + "#" + packed(), note = $("lookNote");
    try { await navigator.clipboard.writeText(link); note.textContent = "Copied. Anyone who opens it sees this page in " + look.name + "."; }
    catch { note.textContent = link; }
  });

  /* A theme link made in Dock++ dresses the page and offers to open the app. */
  const gift = $("gift");
  const open = () => {
    const text = location.hash.slice(1), t = text && !document.getElementById(text) ? unpack(text) : null;
    if (!t) return;
    look.name = t.name.slice(0, 40); look.accent = t.accent.toUpperCase(); look.background = t.background.toUpperCase();
    if (Number.isFinite(t.radius)) { look.radius = clamp(t.radius, 0, 40); studio.elements.radius.value = look.radius; }
    studio.querySelectorAll("[name=theme]").forEach(r => { r.checked = r.value === look.name; });
    outputs.get("radius").textContent = Math.round(look.radius) + " pt";
    wear();
    $("giftName").textContent = "“" + look.name + "”";
    $("giftOpen").href = "dockpp://theme/" + text;
    gift.hidden = false;
  };
  $("giftClose").addEventListener("click", () => { gift.hidden = true; });

  // MARK: Movement
  let pointer = null, scrollAt = 0, scale = tiles.map(() => 1), glow = tiles.map(() => 0.62), size = 0, margin = 0, bar = 0, running = false, last = 0, drawn = 0, start = performance.now();
  const upright = () => look.edge !== "bottom";
  const shown = () => tiles.filter(t => t.offsetParent !== null);
  /* The biggest icon that still fits along the edge. */
  const room = () => {
    const long = upright() ? innerHeight - 24 : innerWidth - 24, count = shown().length, lines = small.matches ? 1 : 2, clock = small.matches || upright() ? 0 : 0.7;
    const gap = Math.min(look.gap, small.matches ? 7 : 12);
    return (long - 2 * lines - (count + lines - 1) * gap) / (count + clock + 0.42);
  };
  const wanted = () => {
    const p = clamp(scrollAt / (innerHeight * 0.6), 0, 1), ease = p * p * (3 - 2 * p), most = room();
    const big = Math.min(look.size * (small.matches || upright() ? 1 : 1.5), most, 104), rest = Math.min(look.size, most);
    return { size: mix(Math.max(big, rest), rest, ease), margin: mix(small.matches || upright() ? 14 : innerHeight * 0.075, 10, ease), p: ease };
  };
  const lamp = () => {
    // Bright in the hero, softer where looks are chosen and where you download.
    const seen = id => { const r = $(id).getBoundingClientRect(); return clamp(1 - Math.abs(r.top + r.height / 2 - innerHeight / 2) / (r.height / 2 + innerHeight * 0.4), 0, 1); };
    return Math.max(1 - clamp(scrollAt / (innerHeight * 0.85), 0, 1), Math.min(1, seen("looks") * 1.8) * 0.4, Math.min(1, seen("download") * 1.8) * 0.62);
  };
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), quick = calm.matches ? 1 : 1 - Math.exp(-dt * 15), slow = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
    last = now;
    let moving = false;
    const goal = wanted(), to = (a, b, t) => { const v = a + (b - a) * t; if (Math.abs(b - v) > 0.004) { moving = true; return v; } return b; };
    size = size ? to(size, goal.size, quick) : goal.size;
    margin = size ? to(margin, goal.margin, quick) : goal.margin;
    place.style.setProperty("--s", size.toFixed(2));
    root.style.setProperty("--side", (upright() ? size * 1.38 + 34 : 0).toFixed(0) + "px");
    place.style.setProperty("--m", margin.toFixed(2));
    place.style.setProperty("--g", Math.min(look.gap, small.matches ? 7 : size < look.size - 1 ? 12 : 32) * clamp(size / look.size, 0.6, 1));

    const boxes = tiles.map(t => t.getBoundingClientRect()), vertical = upright();
    tiles.forEach((t, i) => {
      const b = boxes[i], middle = vertical ? b.top + b.height / 2 : b.left + b.width / 2;
      let k = 0;
      if (pointer && b.width) {
        const d = Math.abs((vertical ? pointer.y : pointer.x) - middle) / size;
        k = look.near ? Math.exp(-d * d / 1.5) : d < 0.6 ? 1 : 0;
      }
      scale[i] = to(scale[i], 1 + (look.zoom - 1) * k, quick);
      glow[i] = to(glow[i], t.classList.contains("here") && scrollAt > innerHeight * 0.5 ? 1 : 0.62 + k * 0.75, slow);
      t.style.setProperty("--k", scale[i].toFixed(4));
      for (let c = 0; c < 3; c++) colour[i][c] = to(colour[i][c], mix(own[i][c], tinted[c], tint), slow);
    });
    const level = lamp();
    canvas.style.opacity = level > 0.004 ? 1 : 0;
    // When only the light itself moves, half the frames are enough.
    if (window.Light && level > 0.004 && !moving && now - drawn < 30) moving = true;
    else if (window.Light && level > 0.004) {
      drawn = now;
      const edge = { bottom: 0, left: 1, right: 2 }[look.edge], d = dock.getBoundingClientRect();
      const base = edge === 0 ? innerHeight - d.top - d.height * 0.5 : edge === 1 ? d.right - d.width * 0.5 : innerWidth - d.left - d.width * 0.5;
      const list = tiles.map((t, i) => ({ at: vertical ? boxes[i].top + boxes[i].height / 2 : boxes[i].left + boxes[i].width / 2, r: colour[i][0], g: colour[i][1], b: colour[i][2], on: boxes[i].width ? glow[i] * (t.classList.contains("clock") ? 0.45 : 1) : 0 }));
      Light.draw(list, base, Math.max(size * 1.9, 74), edge, level, calm.matches ? 12 : (now - start) / 1000 + 8);
      if (!calm.matches) moving = true;
    }
    if (moving && !document.hidden) requestAnimationFrame(frame); else running = false;
  };
  function wake() { if (!running && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  addEventListener("scroll", () => { scrollAt = scrollY; wake(); }, { passive: true });
  addEventListener("resize", wake);
  document.addEventListener("visibilitychange", wake);
  dock.addEventListener("pointermove", e => { if (e.pointerType !== "touch") { pointer = { x: e.clientX, y: e.clientY }; wake(); } });
  dock.addEventListener("pointerleave", () => { pointer = null; wake(); });

  /* Auto-hide, like the app: the dock leaves, and touching the edge brings it back. */
  let away = 0;
  const peek = near => { clearTimeout(away); if (!look.hide || touch.matches || near) { place.classList.remove("away"); } else away = setTimeout(() => place.classList.add("away"), 500); };
  addEventListener("pointermove", e => {
    if (!look.hide) return;
    const d = look.edge === "bottom" ? innerHeight - e.clientY : look.edge === "left" ? e.clientX : innerWidth - e.clientX;
    peek(d < (place.classList.contains("away") ? 12 : look.size * look.zoom + 34));
  }, { passive: true });
  dock.addEventListener("focusin", () => peek(true));
  dock.addEventListener("focusout", () => peek(false));
  studio.elements.hide.addEventListener("change", () => peek(false));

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
  const close = () => { menu.hidden = true; };
  const set = (name, value) => { const e = studio.elements[name]; if (e.type === "checkbox") e.checked = value; else e.value = value; read(); peek(false); };
  dock.addEventListener("contextmenu", e => {
    e.preventDefault();
    const rows = [["Left", () => set("edge", "left"), look.edge === "left"], ["Bottom", () => set("edge", "bottom"), look.edge === "bottom"], ["Right", () => set("edge", "right"), look.edge === "right"], null,
      ["Magnify neighbours too", () => set("near", !look.near), look.near], ["Auto-hide", () => set("hide", !look.hide), look.hide], null, ["More settings", () => { $("looks").scrollIntoView(); }, false]];
    menu.replaceChildren(...rows.filter(r => !(small.matches && r && ["Left", "Right", "Bottom"].includes(r[0]))).map(r => {
      if (!r) return document.createElement("hr");
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", r[0] === "More settings" ? "menuitem" : "menuitemcheckbox"); if (r[0] !== "More settings") b.setAttribute("aria-checked", r[2]);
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
  read();
  open();
  addEventListener("hashchange", open);
  mark();
  place.classList.add("ready");
})();

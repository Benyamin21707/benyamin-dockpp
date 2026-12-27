/* The parts of the page you can play with. Each one runs by itself only while it is on screen, and stops when you touch it. */
(() => {
  const $ = id => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const el = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; return e; };
  const icon = id => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#" + id); s.setAttribute("aria-hidden", "true"); s.append(u); return s; };
  const svg = (tag, set) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in set) e.setAttribute(k, set[k]); return e; };

  /* Calls step() every so often while target is on screen and nobody has taken over. */
  const demo = (target, every, step) => {
    let timer = 0, seen = false, mine = false;
    const go = () => { clearInterval(timer); if (seen && !mine && !calm.matches && !document.hidden) timer = setInterval(step, every); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }, { threshold: 0.35 }).observe(target);
    document.addEventListener("visibilitychange", go);
    return { stop() { mine = true; go(); }, resume() { mine = false; go(); } };
  };

  // MARK: Rings (the snap ring and the Quick Actions wheel)
  const ring = (host, items, pick, draw) => {
    const n = items.length, R = 100, r = 32, step = Math.PI * 2 / n, at = (a, d) => [Math.sin(a) * d, -Math.cos(a) * d].map(v => v.toFixed(2));
    const face = svg("svg", { viewBox: "-104 -104 208 208", "aria-hidden": "true" });
    face.append(svg("circle", { r: R, class: "disc" }));
    const slices = items.map((_, i) => {
      const a = i * step - step / 2, b = a + step, far = step > Math.PI ? 1 : 0;
      const p = svg("path", { d: `M${at(a, r)}L${at(a, R)}A${R} ${R} 0 ${far} 1 ${at(b, R)}L${at(b, r)}A${r} ${r} 0 ${far} 0 ${at(a, r)}Z` });
      face.append(p);
      return p;
    });
    face.append(svg("circle", { r, class: "hub" }));
    const name = el("span", "name");
    host.append(face, name);
    const buttons = items.map((item, i) => {
      const b = el("button"), [x, y] = at(i * step, 69);
      b.type = "button"; b.setAttribute("aria-label", item.name);
      b.style.left = 50 + x / 2.08 + "%"; b.style.top = 50 + y / 2.08 + "%";
      b.append(draw(item));
      host.append(b);
      return b;
    });
    let now = -1;
    const none = () => { now = -1; slices.forEach(s => s.classList.remove("on")); buttons.forEach(b => b.classList.remove("on")); name.textContent = ""; };
    const show = i => {
      if (i === now) return;
      now = i;
      slices.forEach((s, j) => s.classList.toggle("on", j === i));
      buttons.forEach((b, j) => b.classList.toggle("on", j === i));
      name.textContent = items[i].name;
      pick(items[i], i);
    };
    host.addEventListener("pointermove", e => {
      if (host.classList.contains("float")) return;
      const b = host.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) / (b.width / 2);
      if (d < 0.32 || d > 1) return;
      api.taken?.();
      show(Math.round(((Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2)) / step) % n);
    });
    buttons.forEach((b, i) => { b.addEventListener("focus", () => { if (b.matches(":focus-visible")) { api.taken?.(); show(i); } }); b.addEventListener("click", () => { api.taken?.(); show(i); api.run?.(items[i]); }); });
    const api = { show, next: () => show((now + 1) % n), none, now: () => items[now], taken: null, run: null };
    return api;
  };

  // MARK: Windows
  const desk = $("desk"), mac = $("mac"), ghost = $("ghost"), hand = $("hand"), front = document.querySelector("[data-front]");
  const wins = Object.fromEntries([...desk.querySelectorAll(".win")].map(w => [w.dataset.win, w])), apps = Object.fromEntries([...$("apps").children].map(b => [b.dataset.app, b]));
  let depth = 3;
  const place = (e, [x, y, w, h]) => { e.style.left = x + "%"; e.style.top = y + "%"; e.style.width = w + "%"; e.style.height = h + "%"; };
  const put = (id, spot) => { wins[id].classList.remove("away"); apps[id].classList.add("open"); place(wins[id], spot); };
  const raise = id => { wins[id].style.zIndex = ++depth; Object.values(wins).forEach(w => w.classList.toggle("front", w === wins[id])); front.textContent = apps[id].getAttribute("aria-label"); };
  const loose = { canvas: [7, 8, 42, 54], plan: [58, 27, 33, 50], writer: [28, 16, 42, 56] };
  const scatter = () => { for (const id in loose) put(id, loose[id]); raise("writer"); };
  scatter();

  /* The room a window can have: everything above the little dock. */
  const G = 1.2, T = 86, W = 100 - G * 2, w2 = 50 - G * 1.5, h2 = (T - G * 1.5) / 2, X2 = 50 + G / 2, Y2 = G + h2 + G / 2;
  const SPOT = { "Top Half": [G, G, W, h2], "Top Right": [X2, G, w2, h2], "Right Half": [X2, G, w2, T - G], "Bottom Right": [X2, Y2, w2, h2], "Bottom Half": [G, Y2, W, h2], "Bottom Left": [G, Y2, w2, h2], "Left Half": [G, G, w2, T - G], "Top Left": [G, G, w2, h2], "Fill": [G, G, W, T - G] };
  const spots = Object.keys(SPOT).slice(0, 8).map(name => ({ name, box: SPOT[name] }));
  const snap = ring($("ring"), spots, s => { raise("writer"); put("writer", s.box); }, s => {
    const v = svg("svg", { viewBox: "0 0 24 17", "aria-hidden": "true" }), [x, y, w, h] = s.box;
    v.append(svg("rect", { x: 1, y: 1, width: 22, height: 15, rx: 3.4, fill: "none", stroke: "currentColor", "stroke-width": 1.5 }), svg("rect", { x: 3.4 + x * 0.172, y: 3.4 + y * 0.118, width: w * 0.172, height: h * 0.118, rx: 1.2, fill: "currentColor" }));
    return v;
  });

  /* Which place belongs to an edge or a corner, in per cent of the desktop. */
  const spotAt = (x, y) => { const l = x < 9, r = x > 91, t = y < 26, b = y > 62; return l || r ? (t ? "Top " : b ? "Bottom " : "") + (l ? "Left" : "Right") + (t || b ? "" : " Half") : y < 7 ? "Fill" : null; };
  const spotted = e => { const b = desk.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100]; };
  const hint = name => { ghost.classList.toggle("on", !!name); if (name) place(ghost, SPOT[name]); };

  /* Windows move by their title bar, and glide on a little when you throw them. */
  Object.entries(wins).forEach(([id, w]) => {
    let d = null;
    w.addEventListener("pointerdown", e => {
      raise(id);
      if (!e.target.closest("header") || e.button) return;
      const b = desk.getBoundingClientRect(), r = w.getBoundingClientRect();
      halt();
      d = { gx: e.clientX - r.left, gy: e.clientY - r.top, b, w: r.width, h: r.height, x: 0, y: 0, vx: 0, vy: 0, t: e.timeStamp, px: e.clientX, py: e.clientY };
      w.setPointerCapture(e.pointerId);
    });
    const go = (x, y) => { d.x = Math.max(-d.w * 0.6, Math.min(d.b.width - d.w * 0.4, x)); d.y = Math.max(0, Math.min(d.b.height * 0.9, y)); w.style.left = d.x / d.b.width * 100 + "%"; w.style.top = d.y / d.b.height * 100 + "%"; };
    w.addEventListener("pointermove", e => {
      if (!d) return;
      w.classList.add("held");
      const dt = Math.max(1, e.timeStamp - d.t);
      d.vx = d.vx * 0.6 + (e.clientX - d.px) / dt * 0.4; d.vy = d.vy * 0.6 + (e.clientY - d.py) / dt * 0.4;
      d.t = e.timeStamp; d.px = e.clientX; d.py = e.clientY;
      go(e.clientX - d.b.left - d.gx, e.clientY - d.b.top - d.gy);
    });
    const end = e => { if (!d) return; w.classList.remove("held"); if (e.timeStamp - d.t < 60 && !calm.matches && w.style.left) go(d.x + d.vx * 150, d.y + d.vy * 150); d = null; };
    w.addEventListener("pointerup", end); w.addEventListener("pointercancel", end);
  });

  /* Click an icon to put its window away or bring it back. Drag it to an edge or a corner and the window opens there. */
  Object.entries(apps).forEach(([id, a]) => {
    let d = null, was = false;
    const s = { x: 0, y: 0 };
    const at = () => { a.style.translate = s.x || s.y ? `${s.x}px ${s.y}px` : ""; };
    a.addEventListener("dragstart", e => e.preventDefault());
    a.addEventListener("pointerdown", e => { if (e.button) return; halt(); was = false; d = { x: e.clientX, y: e.clientY }; a.setPointerCapture(e.pointerId); });
    a.addEventListener("pointermove", e => {
      if (!d) return;
      s.x = e.clientX - d.x; s.y = e.clientY - d.y;
      if (!was && Math.hypot(s.x, s.y) < 5) return;
      was = true; a.classList.add("held"); mac.classList.add("busy"); at();
      hint(spotAt(...spotted(e)));
    });
    const end = e => {
      if (!d) return;
      const spot = was && e.type === "pointerup" ? spotAt(...spotted(e)) : null;
      d = null; s.x = s.y = 0; a.classList.remove("held"); mac.classList.remove("busy"); at(); hint(null);
      if (spot) { put(id, SPOT[spot]); raise(id); Sound.drop(); }
    };
    a.addEventListener("pointerup", end); a.addEventListener("pointercancel", end);
    a.addEventListener("click", () => {
      if (was) { was = false; return; }
      const w = wins[id];
      if (w.classList.contains("away")) { w.classList.remove("away"); a.classList.add("open"); raise(id); }
      else if (w.classList.contains("front")) { away(id); }
      else raise(id);
    });
  });
  /* The window flies into its icon. */
  const away = id => {
    const w = wins[id].getBoundingClientRect(), a = apps[id].getBoundingClientRect(), s = wins[id].style;
    s.setProperty("--ax", a.left + a.width / 2 - w.left - w.width / 2 + "px"); s.setProperty("--ay", a.top + a.height / 2 - w.top - w.height / 2 + "px");
    wins[id].classList.add("away"); wins[id].classList.remove("front"); apps[id].classList.remove("open");
    const next = Object.keys(wins).filter(k => !wins[k].classList.contains("away")).sort((p, q) => wins[q].style.zIndex - wins[p].style.zIndex)[0];
    if (next) raise(next);
  };

  /* A pretend pointer shows how, until you do it yourself. */
  const corners = [["writer", "Left Half", 3, 45], ["canvas", "Top Right", 97, 8], ["plan", "Bottom Right", 97, 78]];
  let corner = -1, later = [];
  const act = () => {
    corner = (corner + 1) % corners.length;
    const [id, spot, x, y] = corners[corner], b = desk.getBoundingClientRect(), a = apps[id].getBoundingClientRect(), sx = (a.left + a.width / 2 - b.left) / b.width * 100, sy = (a.top + a.height / 2 - b.top) / b.height * 100;
    const to = (x, y) => { hand.style.left = x + "%"; hand.style.top = y + "%"; };
    const icon = apps[id].cloneNode(true);
    icon.removeAttribute("data-app");
    hand.replaceChildren(icon); hand.classList.remove("on", "go"); to(sx, sy); hand.getBoundingClientRect();
    later.forEach(clearTimeout);
    later = [setTimeout(() => { hand.classList.add("on", "go"); to(x, y); }, 60), setTimeout(() => hint(spot), 620), setTimeout(() => { hint(null); hand.classList.remove("on"); put(id, SPOT[spot]); raise(id); }, 1350)];
  };

  const switcher = $("switcher"), order = ["writer", "canvas", "plan"];
  const thumbs = order.map(id => {
    const b = el("button"), copy = wins[id].cloneNode(true);
    copy.removeAttribute("style"); copy.removeAttribute("data-win"); copy.classList.remove("front");
    b.type = "button"; b.append(copy, el("span", "", apps[id].getAttribute("aria-label")));
    b.addEventListener("click", () => { halt(); choose(order.indexOf(id)); });
    b.addEventListener("pointerenter", () => { halt(); choose(order.indexOf(id)); });
    switcher.append(b);
    return b;
  });
  let chosen = 0;
  const choose = i => { chosen = i; thumbs.forEach((t, j) => { t.classList.toggle("on", j === i); t.setAttribute("aria-pressed", j === i); }); wins[order[i]].classList.remove("away"); raise(order[i]); };

  const H = T - G, rooms = [["Study", { writer: [G, G, 60, H], plan: [62.4, G, 36.4, h2], canvas: [62.4, Y2, 36.4, h2] }], ["Make", { canvas: [G, G, 68, H], writer: [70.4, G, 28.4, 52], plan: [70.4, 54.4, 28.4, 31.6] }],
    ["Plan", { plan: [33, G, 34, H], writer: [G, G, 30.6, H], canvas: [68.2, G, 30.6, H] }]];
  let space = -1;
  const doors = rooms.map(([name], i) => {
    const b = el("button", "", name);
    b.type = "button";
    b.addEventListener("click", () => { halt(); enter(i); });
    $("spaces").append(b);
    return b;
  });
  const enter = i => { space = i; const plan = rooms[i][1]; Object.keys(plan).forEach((id, j) => setTimeout(() => put(id, plan[id]), calm.matches ? 0 : j * 70)); raise(Object.keys(plan)[0]); doors.forEach((d, j) => { d.classList.toggle("on", j === i); d.setAttribute("aria-pressed", j === i); }); };

  const is = m => mac.dataset.mode === m;
  const flow = {
    snap: demo(mac, 1500, () => { if (is("snap")) snap.next(); }),
    drag: demo(mac, 2500, () => { if (is("drag")) act(); }),
    switch: demo(mac, 1300, () => { if (is("switch")) choose((chosen + 1) % 3); }),
    spaces: demo(mac, 2100, () => { if (is("spaces")) enter((space + 1) % 3); })
  };
  function halt() { flow[mac.dataset.mode].stop(); later.forEach(clearTimeout); hint(null); hand.classList.remove("on"); }
  snap.taken = halt;
  snap.show(2);
  const modes = [...$("modes").children];
  const turn = mode => {
    halt();
    mac.dataset.mode = mode;
    modes.forEach(b => { const on = b.dataset.mode === mode; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    flow[mode].resume();
    if (mode !== "spaces") scatter();
    if (mode === "snap") snap.next();
    if (mode === "drag" && !calm.matches) act();
    if (mode === "switch") choose(0);
    if (mode === "spaces") enter(0);
  };
  modes.forEach((b, i) => {
    b.addEventListener("click", () => turn(b.dataset.mode));
    b.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], n = modes.length; if (d) { e.preventDefault(); const next = modes[(i + d + n) % n]; next.focus(); turn(next.dataset.mode); } });
    b.tabIndex = i ? -1 : 0;
  });

  // MARK: Quick Actions
  const parts = [...document.querySelectorAll("main > section")];
  const step = by => { const y = scrollY + innerHeight * 0.3; let i = parts.findLastIndex(p => p.offsetTop <= y); parts[Math.max(0, Math.min(parts.length - 1, i + by))].scrollIntoView(); };
  const curtain = $("curtain");
  const night = () => { curtain.hidden = false; curtain.getBoundingClientRect(); curtain.classList.add("on"); setTimeout(() => { const wake = () => { curtain.classList.remove("on"); setTimeout(() => { curtain.hidden = true; }, 500); ["pointermove", "keydown", "pointerdown", "scroll"].forEach(n => removeEventListener(n, wake)); }; ["pointermove", "keydown", "pointerdown", "scroll"].forEach(n => addEventListener(n, wake)); }, 900); };
  const pick = async () => {
    let hex = "";
    if (window.EyeDropper) { try { hex = (await new EyeDropper().open()).sRGBHex.slice(1); } catch { return; } }
    else { const h = Math.random() * 360, f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (0.64 - 0.36 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }; hex = f(0) + f(8) + f(4); }
    if (/^[0-9a-f]{6}$/i.test(hex)) Dock.colour(hex);
  };
  const acts = [
    ["Pick a Colour", "i-drop", "#ff8cc6", "Take any colour on the screen. It is copied, and your last ones are kept.", window.EyeDropper ? "Here, it colours the page." : "Here, it gives the page a new colour.", pick],
    ["Next", "i-next", "#fff", "Skip the song, wherever it is playing.", "Here, it goes to the next part of the page.", () => step(1)],
    ["Screenshot", "i-camera", "#5ac8fa", "Drag over a part of the screen, and it is on your clipboard.", "Here, it is only the flash.", () => { document.body.classList.remove("flash"); document.body.offsetWidth; document.body.classList.add("flash"); }],
    ["Downloads", "i-download", "#39ff88", "Open the folder without leaving what you are doing.", "Here, it takes you to the download.", () => $("download").scrollIntoView()],
    ["Display off", "i-moon", "#bf8cff", "Turn the screen dark and let the Mac carry on.", "Here, it turns the page dark until you move.", night],
    ["Previous", "i-next", "#fff", "Go back to that one song.", "Here, it goes to the part before this one.", () => step(-1)],
    ["Play / Pause", "i-play", "#fff", "Stop the music from anywhere.", "Here, it holds the light still.", () => Dock.freeze()]
  ].map(([name, icon, c, text, here, run]) => ({ name, icon, c, text, here, run }));
  const drawn = a => { const s = icon(a.icon); s.style.color = a.c; if (a.name === "Previous") s.style.transform = "scaleX(-1)"; return s; };
  const tellAct = a => { $("whatName").textContent = a.name; $("whatText").textContent = a.text + " "; $("whatText").append(el("i", "", a.here)); };
  const wheel = ring($("wheel"), acts, tellAct, drawn), roll = demo($("wheel"), 2400, () => wheel.next());
  wheel.taken = () => roll.stop();
  wheel.run = a => a.run();
  wheel.show(0);

  /* The same wheel, opened around your pointer: hold, flick, let go. */
  const float = $("float"), quick = ring(float, acts, a => { if (!$("actions").contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2))) return; tellAct(a); }, drawn);
  let aim = null, mouse = { x: innerWidth / 2, y: innerHeight / 2 }, sticky = false;
  addEventListener("pointermove", e => { mouse = { x: e.clientX, y: e.clientY }; if (aim) point(e.clientX, e.clientY); }, { passive: true });
  const point = (x, y) => {
    const dx = x - aim.x, dy = y - aim.y, d = Math.hypot(dx, dy);
    if (d < 34) { quick.none(); return; }
    quick.show(Math.round(((Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / acts.length)) % acts.length);
  };
  const openWheel = (x, y) => {
    roll.stop();
    const r = float.offsetWidth / 2 + 10;
    aim = { x: Math.max(r, Math.min(innerWidth - r, x)), y: Math.max(r, Math.min(innerHeight - r, y)) };
    float.style.left = aim.x + "px"; float.style.top = aim.y + "px";
    float.classList.add("on"); float.inert = false; quick.none(); Sound.tick();
  };
  const closeWheel = run => { if (!aim) return; aim = null; sticky = false; float.classList.remove("on"); float.inert = true; const a = quick.now(); if (run && a) { Sound.drop(); Dock.from(mouse.x, mouse.y); a.run(); } };
  float.inert = true;
  $("actions").addEventListener("pointerdown", e => {
    if (e.button || e.pointerType === "touch" || e.target.closest("button,a,kbd,.what,h2,p")) return;
    e.preventDefault();
    openWheel(e.clientX, e.clientY);
  });
  addEventListener("pointerup", e => { if (aim && !sticky) closeWheel(true); });
  float.addEventListener("click", () => { if (sticky) closeWheel(true); });
  addEventListener("pointerdown", e => { if (aim && sticky && !float.contains(e.target)) closeWheel(false); }, true);
  addEventListener("blur", () => closeWheel(false));
  /* The app's own shortcuts work here too. If Dock++ is running, it answers instead. */
  addEventListener("keydown", e => {
    if (e.key === "Escape") closeWheel(false);
    if (!e.ctrlKey || !e.altKey || e.repeat) return;
    if (e.code === "KeyQ") { e.preventDefault(); if (aim) closeWheel(false); else openWheel(mouse.x, mouse.y); }
    if (e.code === "KeyF") { e.preventDefault(); $("search").scrollIntoView(); $("ask").focus({ preventScroll: true }); $("ask").select(); }
  });
  addEventListener("keyup", e => { if (aim && (e.key === "Control" || e.key === "Alt" || e.code === "KeyQ")) { if (quick.now()) closeWheel(true); else sticky = true; } });

  // MARK: Search
  /* What the page itself can do from here: go somewhere, wear a theme, move the dock. */
  const orders = [
    ...parts.filter(p => p.dataset.name).map(p => [p.dataset.name, "Go there", "i-spark", () => p.scrollIntoView()]),
    ...Dock.themes.map(t => [t, "Theme", "i-looks", () => Dock.theme(t)]),
    ...Holidays.all.map(([name, up]) => [name, "Put it up", "i-gift", up]), ["Take the holiday down", "Holidays", "i-gift", () => Holidays.down()],
    ...["Left", "Bottom", "Right"].map(e => [e, "Move the dock", "i-windows", () => Dock.edge(e.toLowerCase())]),
    ["Surprise me", "Any theme", "i-looks", () => Dock.theme(Dock.themes[1 + Math.floor(Math.random() * (Dock.themes.length - 1))])],
    ["Start over", "The dock as it was", "i-looks", () => { Holidays.down(); Dock.reset(); }]
  ];
  const known = [["5+5", "10", "5+5 =", "i-calc"], ["150cm to american height", "4 ft 11 in", "150 cm, 4.92 ft, 59.1 in", "i-ruler"], ["15% off 80", "68", "80 − 15% =", "i-calc"], ["remind me to call Mum at 5pm", "Call Mum", "↩ Remind me today at 5:00 pm", "i-list"],
    ["neon"], ["halloween"], ["why is the sky blue", "Answer", "The sky appears blue because sunlight is scattered by the atmosphere. Shorter blue wavelengths scatter more than longer ones.", "i-spark"]];
  const ask = $("ask"), results = $("results");
  /* Sums only: numbers, + − × ÷ and brackets. */
  const sum = text => {
    let t = text.replace(/\s+/g, "").replace(/[×x]/g, "*").replace(/[÷]/g, "/").replace(/−/g, "-"), i = 0;
    if (!/^[\d.+\-*/()]+$/.test(t) || !/\d[+\-*/]/.test(t)) return null;
    const atom = () => { if (t[i] === "-") { i++; return -atom(); } if (t[i] === "(") { i++; const v = add(); if (t[i++] !== ")") throw 0; return v; } const m = /^\d*\.?\d+|^\d+\.?/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
    const times = () => { let v = atom(); while (t[i] === "*" || t[i] === "/") v = t[i++] === "*" ? v * atom() : v / atom(); return v; };
    const add = () => { let v = times(); while (t[i] === "+" || t[i] === "-") v = t[i++] === "+" ? v + times() : v - times(); return v; };
    try { const v = add(); return i === t.length && Number.isFinite(v) ? +v.toPrecision(12) : null; } catch { return null; }
  };
  const row = (id, title, note, big, side, run) => { const d = el(run ? "button" : "div", big ? "hit big" : "hit"), w = el("span", "chip"), t = el("div"); w.append(icon(id)); t.append(el("b", "", title)); if (note) t.append(el("small", "", note)); d.append(w, t, el("em", "", side)); if (run) { d.type = "button"; d.addEventListener("click", e => { Dock.from(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2); run(); }); } return d; };
  const answer = () => {
    const q = ask.value.trim(), list = [];
    if (q) {
      const k = known.find(k => k[0].toLowerCase() === q.toLowerCase()), off = /^(?:what is )?([\d.]+) ?% off \$?([\d.]+)$/i.exec(q), s = sum(q);
      if (k?.[1]) list.push(row(k[3], k[1], k[2], true, k[3] === "i-list" ? "Reminders" : "↩ Copy"));
      else if (off) list.push(row("i-calc", String(+(off[2] * (1 - off[1] / 100)).toPrecision(10)), `${off[2]} − ${off[1]}% =`, true, "↩ Copy"));
      else if (s !== null) list.push(row("i-calc", s.toLocaleString("en"), q + " =", true, "↩ Copy"));
      else {
        const low = q.toLowerCase(), found = orders.filter(o => o[0].toLowerCase().split(" ").some(w => w.startsWith(low)) || o[0].toLowerCase().startsWith(low)).slice(0, 3);
        found.forEach((o, i) => list.push(row(o[2], o[0], "", !i, i ? o[1] : "↩ " + o[1], o[3])));
        if (!found.length) list.push(row("i-search", "On your Mac, this looks through your apps, files, copies and settings", "", false, ""));
      }
      list.push(row("i-web", `Search Google for “${q.length > 34 ? "…" + q.slice(-30) : q}”`, "", false, "Web"));
    }
    results.replaceChildren(...list);
    tries.forEach((b, i) => b.setAttribute("aria-pressed", known[i][0] === q));
  };
  let typing = 0, which = 0;
  const type = text => {
    clearInterval(typing);
    if (calm.matches) { ask.value = text; answer(); return; }
    let i = 0;
    ask.value = ""; results.classList.add("wait");
    typing = setInterval(() => { ask.value = text.slice(0, ++i); if (i >= text.length) { clearInterval(typing); setTimeout(() => { results.classList.remove("wait"); answer(); }, 160); } }, 34);
  };
  const tries = known.map(([q], i) => { const b = el("button", "", q); b.type = "button"; b.addEventListener("click", () => { asking.stop(); which = i; type(q); }); $("tries").append(b); return b; });
  const asking = demo($("search"), 4600, () => { which = (which + 1) % known.length; type(known[which][0]); });
  ask.addEventListener("focus", () => { asking.stop(); clearInterval(typing); results.classList.remove("wait"); });
  ask.addEventListener("input", answer);
  ask.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); results.querySelector("button")?.click(); } });
  ask.value = known[1][0]; which = 1; answer();

  // MARK: Lyrics
  const words = ["This line is being sung", "so this line is bright", "The ones around it blur", "a little more with distance", "Every word lights up", "the moment it goes by", "Click a line to jump there", "or scroll and look around"];
  const lyrics = $("lyrics"), lines = words.map((w, i) => {
    const b = el("button");
    b.type = "button";
    b.setAttribute("aria-label", w);
    w.split(" ").forEach(x => b.append(el("span", "", x), " "));
    b.addEventListener("click", () => { line = i; word = 0; sing(); });
    lyrics.append(b);
    return b;
  });
  let line = 0, word = 0, rest = 0;
  const sing = () => {
    lines.forEach((l, i) => {
      const d = i - line;
      l.style.setProperty("--d", Math.min(5, Math.abs(d)));
      l.style.transitionDelay = calm.matches ? "0s" : Math.max(0, d) * 45 + "ms";
      l.classList.toggle("now", !d);
      [...l.children].forEach((s, j) => s.classList.toggle("lit", d < 0 || (!d && j < word)));
    });
    const l = lines[line];
    lyrics.style.setProperty("--y", lyrics.clientHeight * 0.4 - l.offsetTop - l.offsetHeight / 2 + "px");
  };
  const beat = demo($("music"), 330, () => {
    if (word < lines[line].children.length) word++;
    else if (rest++ > 0) { rest = 0; word = 0; line = (line + 1) % lines.length; }
    sing();
  });
  if (calm.matches) word = 9;
  sing();
  addEventListener("resize", sing);
  document.fonts?.ready.then(sing);

  // MARK: Automations
  const when = ["the charger is plugged in", "the charger is unplugged", "the battery gets low", "an app opens", "an app quits", "headphones connect", "headphones disconnect", "a display is connected", "the Mac wakes up", "a focus session starts", "a focus session ends", "it is 9 pm"];
  const doit = ["open an app", "set the volume", "turn dark mode on", "pause music", "play a playlist", "open a workspace", "start a focus session", "switch to a profile", "show a message", "run a shortcut", "open a website", "turn the display off", "quit an app"];
  const slots = [...document.querySelectorAll("[data-slot]")];
  const change = (slot, to) => {
    const list = slot.dataset.slot === "when" ? when : doit, other = slots.filter(s => s !== slot).map(s => s.dataset.next || s.textContent);
    let next = to ?? list[(list.indexOf(slot.dataset.next || slot.textContent) + 1) % list.length];
    while (other.includes(next)) next = list[(list.indexOf(next) + 1) % list.length];
    slot.dataset.next = next;
    if (calm.matches) { slot.textContent = next; return; }
    slot.classList.add("out");
    setTimeout(() => { slot.textContent = next; slot.classList.remove("out"); }, 170);
  };
  const recipes = [["the battery gets low", "show a message", "turn dark mode on"], ["headphones connect", "play a playlist", "set the volume"], ["a display is connected", "open a workspace", "switch to a profile"], ["it is 9 pm", "turn dark mode on", "pause music"], ["a focus session starts", "quit an app", "play a playlist"], ["the charger is plugged in", "open an app", "set the volume"]];
  let recipe = -1;
  const deal = () => { recipe = (recipe + 1) % recipes.length; slots.forEach(s => { s.dataset.next = ""; }); slots.forEach((s, i) => change(s, recipes[recipe][i])); };
  const turning = demo($("sentence"), 3400, deal);
  slots.forEach(s => {
    s.addEventListener("click", () => { turning.stop(); change(s); });
    s.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); s.click(); } });
  });
  $("shuffle").addEventListener("click", () => { turning.stop(); deal(); });

  // MARK: Depth, tied to the scroll
  const drift = [...document.querySelectorAll("[data-drift]")], shelf = document.querySelector(".shelf"), stage = document.querySelector(".music .stage"), wide = matchMedia("(min-width: 901px)");
  let due = false;
  const move = () => {
    due = false;
    if (calm.matches) return;
    const v = innerHeight, b = shelf.getBoundingClientRect(), s = $("music").getBoundingClientRect(), m = mac.getBoundingClientRect();
    if (wide.matches && b.top < v && b.bottom > 0) { const t = b.top + b.height / 2 - v / 2; drift.forEach(f => { f.style.transform = `translate3d(0,${(t * f.dataset.drift).toFixed(1)}px,0)`; }); }
    if (s.top < v && s.bottom > 0) { const open = Math.min(1, Math.max(0, (v - s.top) / (v * 0.75))), out = Math.min(1, Math.max(0, s.bottom / (v * 0.6))); stage.style.setProperty("--open", Math.min(open, out).toFixed(3)); }
    if (m.top < v && m.bottom > 0) mac.style.setProperty("--rise", Math.min(1, Math.max(0, (v - m.top) / (v * 0.7))).toFixed(3));
  };
  const plan = () => { if (!due) { due = true; requestAnimationFrame(move); } };
  addEventListener("scroll", plan, { passive: true });
  addEventListener("resize", () => { drift.forEach(f => { f.style.transform = ""; }); plan(); });
  move();

  // MARK: Letters that magnify like the dock
  const swell = (host, letters, [w0, w1], [s0, s1], reach, extra = () => 0) => {
    const size = letters.map(() => 0);
    let at = null, busy = false, boxes = [];
    const measure = () => { boxes = letters.map(l => { const b = l.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2 + scrollY]; }); };
    const draw = () => {
      let more = false;
      const less = extra();
      letters.forEach((l, i) => {
        const to = at ? Math.exp(-(((at.x - boxes[i][0]) / reach()) ** 2 + ((at.y + scrollY - boxes[i][1]) / reach()) ** 2)) : 0;
        size[i] += (to - size[i]) * 0.17;
        if (Math.abs(to - size[i]) > 0.003) more = true; else size[i] = to;
        l.style.fontVariationSettings = `"wght" ${Math.round(w0 + size[i] * (w1 - w0))}, "wdth" ${(s0 + size[i] * (s1 - s0) - less).toFixed(1)}`;
      });
      if (more) requestAnimationFrame(draw); else busy = false;
    };
    const stir = () => { if (!busy && !calm.matches) { busy = true; requestAnimationFrame(draw); } };
    host.addEventListener("pointerenter", () => { if (!size.some(v => v > 0.02)) measure(); });
    host.addEventListener("pointermove", e => { if (e.pointerType === "touch") return; if (!boxes.length) measure(); at = { x: e.clientX, y: e.clientY }; stir(); });
    host.addEventListener("pointerleave", () => { at = null; stir(); });
    return stir;
  };
  const giant = $("giant");
  swell(giant, [...giant.children], [560, 900], [94, 125], () => giant.clientWidth / 7);
  const title = $("title"), hero = $("home");
  /* The headline narrows as it leaves, and swells under the pointer. */
  const leave = swell(title, [...title.querySelectorAll("b")], [660, 900], [112, 125], () => title.offsetHeight / 3.4, () => 36 * Math.min(1, scrollY / (innerHeight * 0.7)));
  addEventListener("scroll", () => { if (scrollY < innerHeight) { leave(); hero.style.setProperty("--gone", calm.matches ? 0 : Math.min(1, scrollY / innerHeight).toFixed(3)); } }, { passive: true });

  /* Every other headline opens up as it comes in. Its lines are fixed first, so nothing jumps to another line. */
  const heads = [...document.querySelectorAll("main h2")].map(h => ({ h, text: h.innerHTML, lines: [], now: -1 }));
  const settle = () => heads.forEach(o => {
    o.h.innerHTML = o.text; o.now = -1;
    if (calm.matches) return;
    const words = [];
    [...o.h.childNodes].forEach(n => { if (n.nodeType === 3) n.textContent.split(/(\s+)/).filter(t => t.trim()).forEach(t => { const w = el("span", "", t); n.before(w, " "); words.push(w); }); });
    [...o.h.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) n.remove(); });
    const lines = [];
    words.forEach(w => { const y = w.offsetTop; if (!lines.length || Math.abs(lines.at(-1).y - y) > 6) lines.push({ y, words: [] }); lines.at(-1).words.push(w.textContent); });
    o.h.replaceChildren(...lines.flatMap(l => { const s = el("span", "line", l.words.join(" ")); return [s, " "]; }));
    o.lines = [...o.h.children];
  });
  const widen = () => { if (!calm.matches) heads.forEach(o => {
    const b = o.h.getBoundingClientRect();
    if (b.bottom < -50 || b.top > innerHeight + 50) return;
    o.lines.forEach((l, i) => {
      const t = Math.min(1, Math.max(0, (innerHeight * 0.98 - b.top - i * 30) / (innerHeight * 0.42))), e = 1 - (1 - t) ** 3;
      l.style.fontVariationSettings = `"wght" ${Math.round(260 + e * 380)}, "wdth" ${(75 + e * 37).toFixed(1)}`;
      l.style.opacity = (0.15 + e * 0.85).toFixed(3);
    });
  }); };
  let queued = false;
  const later2 = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; widen(); }); } };
  addEventListener("scroll", later2, { passive: true });
  let wideNow = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== wideNow) { wideNow = innerWidth; settle(); widen(); } });
  (document.fonts?.ready || Promise.resolve()).then(() => { settle(); widen(); });

  // MARK: Panels you can pick up
  document.querySelectorAll(".shelf figure").forEach(f => {
    const img = f.querySelector("img"), x = Dock.still(), y = Dock.still(), r = Dock.still();
    let d = null, on = false, last = 0, top = 1;
    img.draggable = false;
    const frame = now => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let more = !!d;
      if (d) { const px = x.x; x.x += (d.x - x.x) * 0.32; y.x += (d.y - y.x) * 0.32; x.v = (x.x - px) / dt; Dock.spring(r, Math.max(-16, Math.min(16, x.v * 0.012)), dt, 130, 13); }
      else { const a = Dock.spring(x, 0, dt, 110, 11), b = Dock.spring(y, 0, dt, 110, 11), c = Dock.spring(r, 0, dt, 90, 8); more = a || b || c; }
      img.style.transform = more ? `translate(${x.x.toFixed(1)}px,${y.x.toFixed(1)}px) rotate(${r.x.toFixed(2)}deg)` : "";
      if (more) requestAnimationFrame(frame); else { on = false; f.style.zIndex = ""; }
    };
    img.addEventListener("pointerdown", e => {
      if (e.button || e.pointerType === "touch" || calm.matches) return;
      e.preventDefault(); img.setPointerCapture(e.pointerId); img.classList.add("held");
      d = { sx: e.clientX - x.x, sy: e.clientY - y.x, x: x.x, y: y.x }; f.style.zIndex = 5;
      if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); }
    });
    img.addEventListener("pointermove", e => { if (d) { d.x = e.clientX - d.sx; d.y = e.clientY - d.sy; } });
    const end = () => { d = null; img.classList.remove("held"); };
    img.addEventListener("pointerup", end); img.addEventListener("pointercancel", end);
  });

  // MARK: The song's background follows you, slowly
  $("music").addEventListener("pointermove", e => { stage.style.setProperty("--px", (e.clientX / innerWidth - 0.5).toFixed(3)); stage.style.setProperty("--py", (e.clientY / innerHeight - 0.5).toFixed(3)); }, { passive: true });

  // MARK: The app's alert sounds
  let playing = null;
  $("sounds").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    if (playing) { playing.audio.pause(); playing.b.classList.remove("on"); }
    const audio = new Audio(`assets/sounds/${b.dataset.sound}.mp3`);
    playing = { audio, b };
    audio.addEventListener("playing", () => { b.style.setProperty("--long", audio.duration + "s"); b.classList.add("on"); });
    audio.addEventListener("ended", () => b.classList.remove("on"));
    audio.play().catch(() => b.classList.remove("on"));
  }));
})();

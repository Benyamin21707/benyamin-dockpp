/* Holidays: the page's dock wears them the way Dock++ does, with the app's own pictures, colours, dates and sounds. */
window.Holidays = (() => {
  const $ = id => document.getElementById(id), body = document.body, place = "assets/holiday/";
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), any = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
  const el = (kind, name, parent) => { const e = document.createElement(kind); if (name) e.className = name; parent?.append(e); return e; };

  // MARK: The twelve
  const ALL = {
    newyear: { title: "New Year", colours: ["070A1E", "2A1552", "FFD257", "8A5BFF"], room: [5, 1], sound: "new-year" },
    australia: { title: "Australia Day", colours: ["06261C", "123F1E", "FFD02E", "37C871"], room: [5, 0], sound: "australia" },
    lunar: { title: "Lunar New Year", colours: ["2C0508", "521014", "FF4438", "FFC83D"], room: [7, 3], sound: "lunar-new-year" },
    valentine: { title: "Valentine’s Day", colours: ["2B0A1E", "4C1230", "FF5C8A", "FFB3C7"], room: [3, 0], sound: "valentine" },
    patrick: { title: "St Patrick’s Day", colours: ["062618", "163F1E", "3DDC6B", "FFCF4A"], room: [2, 0], sound: "st-patrick" },
    easter: { title: "Easter", colours: ["2A2250", "123F3C", "FFA6CF", "8FF0C4"], room: [99, 1], sound: "easter" },
    eid: { title: "Eid", colours: ["061D2A", "10384C", "F2C14E", "5FD3C4"], room: [5, 2], sound: "eid" },
    footy: { title: "Footy Finals", two: ["D7263D", "FFFFFF"], room: [10, 0], sound: "footy" },
    halloween: { title: "Halloween", colours: ["1D0D33", "3A1606", "FF8A1E", "A35BFF"], room: [99, 0], sound: "halloween" },
    diwali: { title: "Diwali", colours: ["2A0A2E", "4A1A08", "FF9F1C", "FF4FA3"], room: [5, 1], sound: "diwali" },
    christmas: { title: "Christmas", colours: ["0B2A1C", "3A0C16", "FF4B4B", "FFD36B"], room: [99, 1], sound: "christmas" },
    birthday: { title: "Your birthday", colours: ["14123D", "3A1250", "FF6FB5", "5AD1FF"], room: [0, 0], sound: "birthday" }
  };
  /* What a holiday of your own can wear, in the app's words. */
  const PARTS = {
    lights: { pennant: "Flags in your colours", christmas: "Coloured bulbs", newyear: "Gold stars", patrick: "Green and gold bulbs", australia: "Gum leaves", lunar: "Red lanterns", valentine: "Hearts", eid: "Moons and stars", diwali: "Marigolds", birthday: "Party flags", halloween: "Slime and webs", none: "Nothing" },
    stands: { emoji: "Your emoji", christmas: "Snow and holly", australia: "Koala and kangaroo", lunar: "Blossom and mandarins", valentine: "Roses and balloons", patrick: "Clover and a pot of gold", easter: "Grass, eggs and a bunny", eid: "Glowing lanterns", footy: "Footballs and a cup", halloween: "Pumpkins", diwali: "Oil lamps", birthday: "Cake and presents", none: "Nothing" },
    air: { emoji: "Your emoji, falling", emojiUp: "Your emoji, floating up", newyear: "Fireworks in your colours", footy: "Confetti in your colours", christmas: "Snow", australia: "Birds and wattle", lunar: "Sky lanterns", valentine: "Hearts", patrick: "Clover and coins", easter: "Petals and butterflies", eid: "Stars", halloween: "Bats and a ghost", diwali: "Fireworks and embers", birthday: "Balloons and confetti", none: "Nothing" },
    hat: { emoji: "Your first emoji", birthday: "Striped party hat", newyear: "Blue party hat", christmas: "Santa hat", halloween: "Witch’s hat", easter: "Bunny ears", patrick: "Green top hat", australia: "Hat with corks", footy: "Beanie in your colours", valentine: "Heart headband", lunar: "Blossom", eid: "Crescent moon", diwali: "Marigolds", none: "Nothing" }
  };
  const mix = (a, b, t) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("").toUpperCase();
  const light = c => (parseInt(c.slice(0, 2), 16) * 0.299 + parseInt(c.slice(2, 4), 16) * 0.587 + parseInt(c.slice(4), 16) * 0.114) / 255;
  const bright = c => light(c) < 0.3 ? mix(c, "FFFFFF", 0.42 - light(c)) : c, deep = c => mix(c, "07070E", light(c) > 0.75 ? 0.86 : 0.74);
  const dressed = h => { const c = h.colours || [deep(h.two[0]), deep(h.two[1]), bright(h.two[0]), bright(h.two[1])]; return { base: c[0], second: c[1], accent: c[2], extra: c[3] }; };
  for (const [id, h] of Object.entries(ALL)) Object.assign(h, { id, lights: id, stands: id, air: id, hat: id, signs: [], c: dressed(h) });

  // MARK: Dates
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }, plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), gap = (a, b) => Math.round((b - a) / 864e5);
  const ask = kind => { try { const f = new Intl.DateTimeFormat("en-u-ca-" + kind, { month: "numeric", day: "numeric" }); return f.resolvedOptions().calendar === kind ? d => { const p = f.formatToParts(d); return [p.find(x => x.type === "month")?.value, p.find(x => x.type === "day")?.value].join("/"); } : null; } catch { return null; } };
  const LAMPS = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2], 2033: [10, 22], 2034: [11, 10], 2035: [10, 30] };
  /* Browsers disagree about the years in which the new moon falls close to midnight, so these are written down. */
  const MOONS = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8] };
  const islam = ask("islamic-umalqura"), noon = d => new Date(+d + 432e5);
  const days = (id, y) => {
    const on = (m, d) => [new Date(y, m - 1, d)], walk = (from, n, is) => [...Array(n)].map((_, i) => plus(from, i)).filter(d => is(d));
    switch (id) {
      case "newyear": return on(1, 1);
      case "australia": return on(1, 26);
      case "valentine": return on(2, 14);
      case "patrick": return on(3, 17);
      case "halloween": return on(10, 31);
      case "christmas": return on(12, 25);
      case "diwali": return LAMPS[y] ? on(...LAMPS[y]) : [];
      case "lunar": return MOONS[y] ? on(...MOONS[y]) : [];
      case "eid": return islam ? walk(new Date(y, 0, 1), 366, d => d.getFullYear() === y && ["10/1", "12/10"].includes(islam(noon(d)))) : [];
      case "footy": return [...(y === 2027 ? on(10, 2) : walk(new Date(y, 8, 24), 7, d => d.getDay() === 6)), ...walk(new Date(y, 9, 1), 7, d => d.getDay() === 0)];
      case "easter": { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3), h = (19 * a + b - d - g + 15) % 30, l = (32 + 2 * e + 2 * (c >> 2) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return on(Math.floor(n / 31), n % 31 + 1); }
      default: return [];
    }
  };
  const now = today();
  for (const h of Object.values(ALL)) {
    for (let y = now.getFullYear(); y < now.getFullYear() + 3 && !h.day; y++) h.day = days(h.id, y).find(d => plus(d, h.room[1]) >= now);
    if (h.day) h.from = plus(h.day, -Math.min(10, h.room[0]));
  }
  const order = Object.values(ALL).sort((a, b) => (a.day || 9e15) - (b.day || 9e15));
  /* The one Dock++ would have up today. */
  const due = order.filter(h => h.day && h.from <= now).sort((a, b) => Math.abs(gap(now, a.day)) - Math.abs(gap(now, b.day)) || b.day - a.day)[0];
  const long = d => d.toLocaleDateString("en-AU", { day: "numeric", month: "long" }), until = n => n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? "on now" : "in " + n + " days";
  const year = now.getFullYear() + (now.getMonth() > 5 ? 1 : 0);

  // MARK: Pictures. "beanie#D7263D+beanie-band#FFFFFF" is two on top of each other, the white ones in a colour of your own.
  const files = new Map(), pictures = new Map();
  /* They all sit in one file, which is only loaded once something needs a picture. */
  let box = null;
  const art = () => box ||= new Promise(done => {
    /* One request that gets stuck or fails must not leave holes in the page: it is asked for again. */
    const get = turn => {
      const s = document.createElement("script"), again = () => { clearTimeout(late); s.onload = s.onerror = null; s.remove(); if (turn < 4) setTimeout(get, turn * 700, turn + 1); else { box = null; done({}); } };
      const late = setTimeout(again, 20000);
      s.src = place + "pictures.js?v=5" + (turn > 1 ? "&again=" + turn : "");
      s.onerror = again;
      s.onload = () => {
        if (!window.HolidayPictures) { again(); return; }
        clearTimeout(late);
        const all = {};
        for (const [name, text] of Object.entries(window.HolidayPictures)) all[name] = URL.createObjectURL(new Blob([Uint8Array.from(atob(text), c => c.charCodeAt(0))], { type: "image/webp" }));
        delete window.HolidayPictures;
        done(all);
      };
      document.head.append(s);
    };
    get(1);
  });
  const file = name => { if (!files.has(name)) files.set(name, new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); art().then(all => { if (all[name]) i.src = all[name]; else { files.delete(name); done(null); } }); })); return files.get(name); };
  const make = async name => {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    if (name.startsWith("emoji:")) { c.width = c.height = 96; g.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name.slice(6), 48, 53); return c; }
    if (!/[#+]/.test(name)) return file(name);
    for (const layer of name.split("+")) {
      const [art, colour] = layer.split("#"), i = await file(art);
      if (!i) return null;
      const t = document.createElement("canvas"), k = t.getContext("2d");
      t.width = i.naturalWidth; t.height = i.naturalHeight; k.drawImage(i, 0, 0);
      if (colour) { k.globalCompositeOperation = "multiply"; k.fillStyle = "#" + colour; k.fillRect(0, 0, t.width, t.height); k.globalCompositeOperation = "destination-in"; k.drawImage(i, 0, 0); }
      if (!c.done) { c.width = t.width; c.height = t.height; c.done = true; }
      g.drawImage(t, 0, 0);
    }
    return c;
  };
  const picture = name => { if (!pictures.has(name)) pictures.set(name, make(name)); return pictures.get(name); };
  const show = (img, name) => { img.alt = ""; img.draggable = false; if (/[#+:]/.test(name)) picture(name).then(p => { if (p) img.src = p.toDataURL(); }); else art().then(all => { if (all[name]) img.src = all[name]; }); return img; };
  const hatOf = h => h.hat === "none" ? null : h.hat === "emoji" ? (h.signs[0] ? "emoji:" + h.signs[0] : null) : h.hat === "footy" ? `beanie#${h.c.accent}+beanie-band#${h.c.extra}` : "hat-" + h.hat;
  const bulbs = h => ({ christmas: ["bulb-red", "bulb-gold", "bulb-green", "bulb-blue"], newyear: ["star", "bulb-gold"], patrick: ["bulb-green", "bulb-gold"], australia: ["gumleaf", "bulb-gold"], lunar: ["lantern"], valentine: ["heart", "heart-pink"], eid: ["moon", "star"], birthday: ["flag-1", "flag-2", "flag-3", "flag-4", "flag-5"], diwali: ["marigold-1", "marigold-1", "marigold-2"] })[h.lights] || (["pennant", "footy"].includes(h.lights) ? ["pennant#" + h.c.accent, "pennant#" + h.c.extra] : []);
  const OFF = /^(bulb-|star$|moon$|heart$|heart-pink$|lantern$)/;

  // MARK: What is fixed to the dock. Everything hangs on CSS, so it follows the magnification by itself.
  const dock = $("dock"), trim = el("div", "trim"), hat = el("img", "hat");
  trim.setAttribute("aria-hidden", "true"); dock.prepend(trim);
  let current = null, built = "";
  const put = (parent, name, x, up, w, h = w, more = {}) => { const i = show(el("img", "bit " + (more.kind || ""), parent), name); i.style.cssText = `--x:${x};--up:${up};--w:${w};--h:${h};--r:${more.turn || 0}deg;--flip:${more.flip ? -1 : 1};--dx:${more.dx || 0};--t:${more.late || 0}s`; return i; };
  const string = (front, long, gapw, sag, wire, names, step, size, blink = true) => {
    const n = Math.max(1, Math.round(long / gapw)), w = long / n, m = Math.max(2, Math.round(w / step));
    let d = "M0 0";
    for (let i = 0; i < n; i++) d += `Q${i * 100 + 50} ${sag * 2} ${(i + 1) * 100} 0`;
    front.insertAdjacentHTML("beforeend", `<svg class="wire" viewBox="0 0 ${n * 100} ${sag}" preserveAspectRatio="none" style="--h:${sag}"><path d="${d}" stroke="#${wire}"/></svg>`);
    for (let c = 0; c < n * m; c++) {
      const t = (c % m + 0.5) / m, x = (Math.floor(c / m) + t) / n * 100, down = sag * 4 * t * (1 - t), lean = Math.atan(-sag * 4 * (1 - 2 * t) / w) * 57.3, name = names[c % names.length], pair = blink && OFF.test(name);
      for (const one of pair ? [name + "-off", name] : [name]) { const i = show(el("img", "bulb" + (pair && one === name ? " lit" : ""), front), one); i.style.cssText = `--x:${x.toFixed(2)};--down:${down.toFixed(2)};--w:${size};--r:${(180 - lean).toFixed(1)}deg;--t:${-(c * 7 % 10) * 0.28}s`; }
    }
  };
  const lay = (name, tall, line, piece, caps) => {
    const r = el("div", "ledge", trim), add = (cls, name) => { const i = el("i", cls, r); art().then(all => { if (all[name]) i.style.backgroundImage = `url(${all[name]})`; }); };
    r.style.cssText = `--tall:${tall};--line:${line};--piece:${piece};--cap:${caps ? 26 : 0}`;
    if (caps) add("cap", name + "-left");
    add("run", name);
    if (caps) add("cap", name + "-right");
  };
  const build = () => {
    const h = current;
    trim.replaceChildren(); hat.remove(); built = "";
    if (!h) return;
    const box = dock.getBoundingClientRect(), s = parseFloat(getComputedStyle(dock).getPropertyValue("--s")) || 52, k = s / 52, side = Dock.side, tall = side !== "bottom";
    const W = box.width / k, H = box.height / k, corner = Math.min(Dock.radius * 1.25, s * 0.69) / k * 0.62, wide = W - corner * 2 > 230;
    trim.style.setProperty("--a", corner.toFixed(1));
    const front = el("div", "front", trim), long = (tall ? H : W) - corner * 2, names = bulbs(h);
    const at = (p, name, up, w, hh, more = {}) => put(trim, name, p * 100, up, w, hh, { ...more, dx: (more.dx || 0) + corner * (1 - 2 * p) });
    const line = { christmas: [86, 7, "1C3B29", 19, 30], patrick: [90, 7, "1C3B29", 21, 30], australia: [90, 6, "6B5B2E", 20, 32], valentine: [92, 7, "8A2346", 22, 31], eid: [100, 7, "C9A24B", 26, 34], birthday: [104, 6, "F4ECFF", 17.5, 33, false], pennant: [104, 6, "F2F2F6", 17.5, 33, false], footy: [104, 6, "F2F2F6", 17.5, 33, false], diwali: [78, 7, "4F7A2C", 9.2, 13, false], lunar: [116, 6, "D9A437", 39, 42], newyear: [96, 7, "D9A437", 20, 30] }[h.lights];
    if (line) string(front, long, line[0], line[1], line[2], names, line[3], line[4], line[5] !== false);
    if (h.lights === "newyear") { const n = Math.max(1, Math.round(long / 96)); for (let i = 0; i <= n; i++) put(front, `streamer-${i % 3 + 1}`, i / n * 100, -13, 11, 28); }
    if (h.lights === "lunar") for (const x of [0, 100]) put(front, "cracker", x, -24, 15, 43, { dx: x ? -2 : 2 });
    if (h.lights === "halloween") {
      const inside = el("div", "inside", trim), web = Math.min(62, Math.min(W, H) * 0.75);
      for (const c of ["web", "web right"]) { const i = show(el("img", c, inside), "web"); i.style.setProperty("--w", web); }
      const thread = el("div", "thread", inside); show(el("img", "", thread), "spider");
      lay("slime", 38, 4, 180, false);
    }
    const pair = (p, a, b, up, w, hh, late) => { at(p, a, up, w, hh); at(p, b, up, w, hh, { kind: "flicker", late }); };
    switch (h.stands) {
      case "christmas": lay("snow", 24, 15, 160, true); if (wide) for (const p of [0.03, 0.97]) at(p, "holly", 8, 40, 28); break;
      case "halloween": for (const [p, w] of wide ? [[0.13, 42], [0.195, 29], [0.56, 32], [0.91, 44]] : [[0.5, 40]]) pair(p, "pumpkin", "pumpkin-lit", w * 54 / 128 - 3, w, w * 54 / 64, -p * 3); break;
      case "easter": {
        const hole = el("div", "hole", trim); hole.style.setProperty("--x", wide ? 25.5 : 50); show(el("img", "", hole), "bunny");
        (wide ? [[0.17, 1], [0.21, 2], [0.43, 2], [0.53, 1], [0.76, 2], [0.8, 1], [0.87, 1]] : [[0.85, 2]]).forEach(([p, n], i) => at(p, "flower-" + n, 11, i % 2 ? 15 : 18, i % 2 ? 18.75 : 22.5));
        (wide ? [[0.05, 1], [0.095, 3], [0.32, 2], [0.62, 4], [0.655, 1], [0.93, 2], [0.965, 3]] : [[0.16, 1]]).forEach(([p, n], i) => at(p, "egg-" + n, i % 2 ? 8 : 9.5, 18, 21.6, { turn: i % 2 ? 9 : -8 }));
        lay("grass", 24, 19, 160, true); break;
      }
      case "lunar": if (wide) { at(0.17, "blossom", 13, 58, 31); at(0.93, "blossom", 13, 58, 31, { flip: true }); for (const [p, up] of [[0.255, 8], [0.278, 8], [0.2665, 20], [0.6, 8], [0.62, 8]]) at(p, "mandarin", up, 18); } else at(0.5, "blossom", 13, 50, 26.5); break;
      case "valentine": if (wide) { [0.13, 0.156, 0.182, 0.6, 0.625].forEach((p, i) => at(p, `rose-${i % 2 + 1}`, 14 - i % 2 * 1.5, 22, 31)); at(0.245, "letter", 10, 29, 22, { turn: -6 }); at(0.925, "balloon-heart-1", 27, 29, 52, { kind: "sway", turn: -7 }); at(0.955, "balloon-heart-2", 23, 29, 52, { kind: "sway", turn: 6, late: -1 }); } else at(0.5, "balloon-heart-1", 27, 29, 52); break;
      case "patrick": if (wide) { at(0.9, "rainbow", 18, 88, 36.7, { dx: -44 }); at(0.9, "pot", 17, 42, 36.5); for (const [dx, w] of [[-28, 11], [-37, 9], [27, 10]]) at(0.9, "coin", 9, w, w, { dx }); } else at(0.5, "pot", 17, 40, 34.8); lay("clover", 24, 19, 160, true); break;
      case "eid": (wide ? [[0.13, 32], [0.17, 24], [0.56, 27], [0.9, 24], [0.94, 32]] : [[0.5, 30]]).forEach(([p, w], i) => pair(p, "fanous", "fanous-lit", w * 2 / 3 - 1, w, w * 4 / 3, -i * 0.4)); break;
      case "diwali": { const n = wide ? Math.max(3, Math.round((W * 0.885) / 92)) : 1; for (let i = 0; i < n; i++) { const p = n === 1 ? 0.5 : 0.115 + (0.965 - 0.115) * i / (n - 1); at(p, "diya", 8, 30, 18.4); at(p, "flame", 23, 30, 30, { kind: "flicker", late: -(i % 5) * 0.35 }); } break; }
      case "birthday": { if (wide) { [0.135, 0.161, 0.145].forEach((p, i) => at(p, `balloon-${i + 1}`, [27, 24, 30][i], 25, 53.8, { kind: "sway", turn: [-7, 7, 0][i], late: -i })); [0.21, 0.245, 0.6].forEach((p, i) => at(p, `gift-${i % 2 + 1}`, 13, 26, 27.7)); } const p = wide ? 0.92 : 0.5; at(p, "cake", 16.5, 42, 34.7); [-7, 0, 7].forEach((dx, i) => at(p, "flame", 34.5, 13, 13, { dx, kind: "flicker", late: -i * 0.5 })); break; }
      case "newyear": if (wide) [...String(year)].forEach((d, i) => at(0.86, "digit-" + d, 17, 30, 34.5, { dx: (i - 1.5) * 25 })); break;
      case "australia": if (wide) { at(0.17, "wattle", 13, 58, 31); at(0.255, "surf-1", 23, 15, 50.6, { turn: -6 }); at(0.255, "surf-2", 21, 14, 47, { turn: 7, dx: 15 }); at(0.6, "koala", 17, 38, 36.3); at(0.89, "kangaroo", 24.5, 46, 49.7, { kind: "hop" }); at(0.965, "wattle", 11, 46, 24.5, { flip: true }); } else at(0.5, "koala", 17, 38, 36.3); break;
      case "footy": if (wide) { at(0.135, "foam#" + h.c.accent, 20, 28, 43, { kind: "sway", turn: -7 }); at(0.135, "foam#" + h.c.extra, 18, 25, 38.3, { kind: "sway", turn: 8, dx: 27, late: -0.8 }); at(0.58, "cup", 18.5, 34, 40); at(0.92, "posts-afl", 23, 50, 48); ["ball-afl", "ball-nrl"].forEach((b, i) => { at(0.255, b, 9, 30, 20.5, { dx: i * 34 }); at(0.92, b, 7, 24, 16.4, { dx: -42 - i * 27 }); }); } else at(0.5, "cup", 18.5, 34, 40); break;
      case "emoji": if (h.signs.length) (wide ? [[0.14, 32], [0.19, 24], [0.42, 25], [0.62, 30], [0.88, 25], [0.94, 33]] : [[0.5, 32]]).forEach(([p, w], i) => at(p, "emoji:" + h.signs[i % h.signs.length], w / 2 - 2, w, w, { kind: "rock", late: -i * 0.7 })); break;
    }
    const top = hatOf(h);
    if (top) { hat.className = "hat" + (top.startsWith("emoji:") ? " sign" : ""); show(hat, top); Dock.first.append(hat); }
    built = [side, Dock.radius, Math.round(W / 12), Math.round(H / 12)].join();
  };
  let soon = 0;
  /* Built again when the edge, the corners or the length change, once things are quiet. */
  const again = () => { if (!current) return; clearTimeout(soon); soon = setTimeout(() => { const b = dock.getBoundingClientRect(), k = (parseFloat(getComputedStyle(dock).getPropertyValue("--s")) || 52) / 52; if ([Dock.side, Dock.radius, Math.round(b.width / k / 12), Math.round(b.height / k / 12)].join() !== built) build(); }, 260); };
  document.addEventListener("dockchange", again); addEventListener("resize", again); addEventListener("scroll", again, { passive: true });

  // MARK: The air. One canvas behind the page, drawn only where there is room for it.
  const Sky = (() => {
    const canvas = $("sky"), g = canvas.getContext("2d");
    let bits = [], jobs = [], running = false, last = 0, w = 0, h = 0, k = 1, clock = 0, busy = 0, live = false;
    const got = {}, need = name => { if (!(name in got)) { got[name] = null; picture(name).then(p => { got[name] = p; }); } return got[name]; };
    const wideOf = p => (p.naturalWidth || p.width) / 3, highOf = p => (p.naturalHeight || p.height) / 3;     // the files are three times their size
    const fit = () => { k = Math.min(devicePixelRatio || 1, 1.5); w = innerWidth; h = innerHeight; canvas.width = w * k; canvas.height = h * k; };
    const every = (rate, act) => { let due = Math.random(); jobs.push(dt => { due += dt * rate * (busy > 0 ? 2.4 : 1); for (let n = 0; due >= 1 && n < 12; due--, n++) act(); }); };
    const add = b => { if (bits.length < 900) bits.push({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, r: 0, vr: 0, age: 0, life: 9, size: 1, alpha: 1, fade: 1.2, rise: 0.4, drag: 0, ...b }); };
    const area = () => clamp(w / 1100, 0.45, 1.7), ledge = () => { const d = dock.getBoundingClientRect(); return Dock.side === "bottom" ? d.top + 6 : h; };
    const fall = (things, speed, spin) => { for (const [art, rate, size] of things) { need(art); every(rate * area(), () => add({ art, x: any(-40, w + 10), y: -30, vx: any(-10, 16), vy: speed * any(0.75, 1.35), ax: 1.5, ay: 2, r: any(0, 6.28), vr: any(-spin, spin), size: size * any(0.7, 1.3), life: h / speed * 1.5, sway: any(0, 6) })); } };
    const drift = (things, speed) => { for (const [art, rate, size] of things) { need(art); every(rate * area(), () => add({ art, x: any(20, w - 20), y: ledge() + 20, vx: any(-9, 9), vy: -speed * any(0.75, 1.3), r: any(-0.12, 0.12), vr: any(-0.05, 0.05), size: size * any(0.75, 1.2), life: ledge() / speed * 1.25, fade: 3, sway: any(0, 6) })); } };
    const burst = (x, y, colour, big = 1) => { const art = "dot#" + colour; need(art); const n = Math.round(64 * big); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + any(-0.1, 0.1), v = any(60, 210) * big; add({ art, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 62, drag: 1.5, size: any(0.16, 0.3), life: any(1.1, 1.9), fade: 1, rise: 0, glow: true }); } };
    const rockets = (colours, rate) => { need("dot#FFE2A0"); colours.forEach(c => need("dot#" + c)); every(rate * area(), () => { const top = any(0.1, 0.46) * h, from = ledge(), t = any(0.95, 1.25), x = any(0.1, 0.9) * w; add({ art: "dot#FFF3CF", x, y: from, vx: any(-34, 34), vy: -(from - top) / t * 1.35, ay: (from - top) / t / t * 0.7, size: 0.2, life: t, fade: 0.1, rise: 0, glow: true, trail: true, end: b => burst(b.x, b.y, pick(colours), any(0.8, 1.2)) }); }); };
    const embers = colours => { colours.forEach(c => need("dot#" + c)); every(12 * area(), () => add({ art: "dot#" + pick(colours), x: any(0, w), y: ledge() + 10, vx: any(-14, 18), vy: -any(24, 70), size: any(0.12, 0.28), life: any(3, 6), fade: 2, glow: true, sway: any(0, 6) })); };
    const flyer = (frames, beat, size, count, faces) => { frames.forEach(need); for (let i = 0; i < count; i++) { let wait = i * 1.7; jobs.push(dt => { if ((wait -= dt) > 0) return; const back = Math.random() < 0.5, t = any(8, 13), low = any(0.18, 0.62) * h; wait = t + any(1, 5); add({ frames, beat, x: back ? w + 50 : -50, y: low, vx: (back ? -1 : 1) * (w + 100) / t, base: low, wave: any(24, 70), size: size * any(0.8, 1.15), life: t, fade: 0.2, flip: faces && back }); }); } };
    const START = {
      christmas: () => fall([["flake", 5, 0.62], ["dot", 14, 0.2]], 46, 1),
      easter: () => { fall([["petal", 7, 0.55]], 44, 1.8); flyer(["butterfly-open", "butterfly-shut"], 0.11, 0.8, 3); },
      halloween: () => { embers(["FF8A1E", "A35BFF", "9CF03A"]); flyer(["bat-up", "bat-down"], 0.13, 0.85, 6); need("ghost"); every(0.13, () => add({ art: "ghost", x: any(0.15, 0.85) * w, y: ledge() + 20, vy: -40, size: 0.95, life: 7, fade: 3, rise: 1.4, alpha: 0.8, sway: any(0, 6), big: 3 })); },
      newyear: x => { const c = x.id === "newyear" ? ["FFD257", "FF5C8A", "5AC8FA", "A97BFF"] : [x.c.accent, x.c.extra, "FFFFFF"]; rockets(c, 0.62); fall([["dot#" + c[0], 5, 0.14]], 30, 0); },
      australia: () => { fall([["wattle-puff", 5, 0.75]], 42, 0.9); flyer(["lorikeet-up", "lorikeet-down"], 0.12, 1, 4, true); },
      footy: x => { fall([x.c.accent, x.c.extra, "FFFFFF"].map(c => ["confetti#" + c, 5, 0.75]), 62, 3.2); const balls = ["ball-afl", "ball-nrl"]; balls.forEach(need); every(0.2, () => { const back = Math.random() < 0.5; add({ art: pick(balls), x: back ? w + 40 : -40, y: h * 0.75, vx: (back ? -1 : 1) * (w + 80) / 2.8, vy: -h * 0.72, ay: h * 0.5, vr: back ? -9 : 9, size: 1, life: 3, fade: 0.1 }); }); },
      emoji: x => fall(x.signs.map(s => ["emoji:" + s, 7 / x.signs.length, 0.8]), 50, 0.8),
      emojiUp: x => drift(x.signs.map(s => ["emoji:" + s, 5 / x.signs.length, 0.8]), 52),
      lunar: () => { drift([["sky-lantern", 1.3, 1]], 40); rockets(["FF5A3C", "FFD257", "FF9A3C"], 0.35); },
      valentine: () => drift([["float-heart-1", 2.6, 0.62], ["float-heart-2", 2.6, 0.5]], 54),
      patrick: () => fall([["clover-fall", 5, 0.8], ["clover-lucky", 1.2, 0.85], ["coin", 2.2, 0.85]], 48, 1.2),
      eid: () => { need("sparkle"); need("comet"); fall([["dot#FFD98A", 6, 0.14]], 28, 0); every(7 * area(), () => add({ art: "sparkle", x: any(0, w), y: any(0.03, 0.75) * h, size: any(0.4, 0.9), life: any(2, 4), pulse: true })); every(0.17, () => add({ art: "comet", x: any(0, 0.4) * w, y: any(0.08, 0.4) * h, vx: 620, vy: 126, r: 0.2, size: 1, life: 1.1, fade: 0.5, rise: 0.2 })); },
      diwali: () => { rockets(["FFB52E", "FF4FA3", "7CF5C8", "A97BFF"], 0.55); embers(["FFB52E", "FF7A2E"]); },
      birthday: () => { drift([["balloon-1", 0.5, 0.95], ["balloon-2", 0.5, 0.95], ["balloon-3", 0.5, 0.95]], 48); fall(["FFD257", "FF6FB5", "5AD1FF", "8D6BFF", "3DDC97"].map(c => ["confetti#" + c, 2.4, 0.7]), 60, 3.2); }
    };
    const draw = (b, art, a) => { const p = need(art); if (!p) return; const c = Math.cos(b.r), s = Math.sin(b.r), z = b.size * k, pw = wideOf(p), ph = highOf(p); g.globalAlpha = a; g.globalCompositeOperation = b.glow ? "lighter" : "source-over"; g.setTransform(c * z * (b.flip ? -1 : 1), s * z, -s * z, c * z, b.x * k, b.y * k); g.drawImage(p, -pw / 2, -ph / 2, pw, ph); };
    const frame = t => {
      const dt = Math.min(0.04, (t - last) / 1000 || 0.016);
      last = t; clock += dt;
      if (busy > 0 && (busy = Math.max(0, busy - dt)) === 0) look();      // the party is over: rest, unless you are looking
      if (live) jobs.forEach(j => j(dt));
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
      const next = [];
      for (const b of bits) {
        b.age += dt;
        if (b.age >= b.life || b.y > h + 60 || b.y < -90) { b.end?.(b); continue; }
        if (b.drag) { const f = Math.exp(-b.drag * dt); b.vx *= f; b.vy *= f; }
        b.vx += b.ax * dt; b.vy += b.ay * dt; b.r += b.vr * dt;
        b.x += b.vx * dt + (b.sway !== undefined ? Math.sin(clock * 1.1 + b.sway) * 12 * dt * (b.big || 1) : 0); b.y += b.vy * dt;
        if (b.wave) b.y = b.base + Math.sin(b.age * 1.3) * b.wave + Math.sin(b.age * 3.1) * b.wave * 0.18;
        if (b.trail && Math.random() < 0.7) next.push({ art: "dot#FFE2A0", x: b.x, y: b.y, vx: any(-8, 8), vy: any(0, 20), ax: 0, ay: 20, r: 0, vr: 0, age: 0, life: 0.5, size: 0.1, alpha: 0.9, fade: 0.5, rise: 0, drag: 0, glow: true });
        const seen = b.pulse ? Math.sin(Math.PI * b.age / b.life) : b.alpha * Math.min(1, b.rise ? b.age / b.rise : 1, (b.life - b.age) / b.fade);
        draw(b, b.frames ? b.frames[Math.floor(b.age / b.beat) % b.frames.length] : b.art, clamp(seen, 0, 1));
        next.push(b);
      }
      bits = next;
      if ((live || bits.length) && !document.hidden) requestAnimationFrame(frame); else { running = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); }
    };
    const wake = () => { if (!running && !calm.matches && !document.hidden && (live || bits.length)) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    /* Up in the hero, the holidays and the download; quiet while you read the rest. */
    const spots = new Set(), look = () => { const on = !!current && !calm.matches && (spots.size > 0 || busy > 0); live = on; canvas.style.opacity = on ? 1 : 0; wake(); };
    const watch = new IntersectionObserver(list => { list.forEach(e => e.isIntersecting ? spots.add(e.target) : spots.delete(e.target)); look(); }, { rootMargin: "-18% 0px -18% 0px" });
    ["home", "holidays", "download"].forEach(id => watch.observe($(id)));
    addEventListener("resize", fit); document.addEventListener("visibilitychange", wake); calm.addEventListener("change", look); fit();
    /* A handful of the holiday at one point. */
    const pop = (x, y) => {
      if (!current || calm.matches) return;
      const a = current.air, c = current.c, own = current.signs.map(s => "emoji:" + s);
      if (["newyear", "diwali"].includes(a)) burst(x, y, pick([c.accent, c.extra]), 1);
      else {
        const arts = { christmas: ["flake", "flake", "dot"], easter: ["petal"], halloween: ["bat-up", "dot#FF8A1E", "dot#A35BFF"], australia: ["wattle-puff"], footy: ["confetti#" + c.accent, "confetti#" + c.extra], lunar: ["dot#FFD257", "dot#FF5A3C"], valentine: ["float-heart-1", "float-heart-2"], patrick: ["clover-fall", "coin"], eid: ["sparkle"], birthday: ["confetti#FFD257", "confetti#FF6FB5", "confetti#5AD1FF"], emoji: own, emojiUp: own }[a] || [];
        arts.forEach(need);
        if (arts.length) for (let i = 0; i < 20; i++) { const t = any(0, 6.283), v = any(60, 300), art = pick(arts); add({ art, x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 90, ay: 260, drag: 1.1, r: any(0, 6), vr: any(-5, 5), size: art.startsWith("dot") ? 0.25 : any(0.45, 0.85), life: any(1.2, 2.2), fade: 0.8, rise: 0, glow: art.startsWith("dot") }); }
      }
      wake();
    };
    return {
      start: party => { jobs = []; bits.forEach(b => { b.life = Math.min(b.life, b.age + 0.7); b.fade = 0.7; b.end = null; }); if (current && START[current.air]) START[current.air](current); busy = party ? 3.2 : 0; look(); if (party) setTimeout(look, 3400); },
      cheer: () => { busy = 4; look(); setTimeout(look, 4200); }, pop, get count() { return bits.length; }
    };
  })();
  /* Press on the empty page while a holiday is up. */
  addEventListener("pointerdown", e => { if (!e.button && current && e.target.closest("#home, #holidays, #download") && !e.target.closest("a, button, input, select, label, img, form, .wreath, .dock, .menu, .gift, .facts")) { Sky.pop(e.clientX, e.clientY); Sound.note(Math.floor(e.clientX / innerWidth * 9), 0.12); } });

  // MARK: Sounds
  let player = null;
  const play = (h, tune) => { player?.pause(); player = null; if (!h?.sound || !(tune || Sound.on)) return; player = new Audio(place + h.sound + (tune ? "-tune" : "") + ".mp3"); player.volume = tune ? 0.8 : 0.5; player.play().catch(() => {}); if (tune) { Sky.cheer(); Dock.pulse(); } };

  // MARK: Up and down
  const keep = { get: (box, key) => { try { return window[box].getItem(key); } catch { return null; } }, set: (box, key, v) => { try { v === null ? window[box].removeItem(key) : window[box].setItem(key, v); } catch {} } };
  const yearBox = $("year"), note = $("holidayNote"), icon = document.querySelector(".get img"), usual = icon.src;
  const chips = order.map(h => {
    const b = el("button", "holiday", yearBox), n = h.day ? gap(now, h.day) : null;
    b.type = "button"; b.setAttribute("aria-pressed", "false"); b.style.setProperty("--c", "#" + h.c.accent);
    b.innerHTML = `<img width="160" height="160" alt=""><b>${h.title}</b><small>${n === null ? "once a year" : n > 60 ? long(h.day) : until(n)}</small>`;
    b.addEventListener("click", e => { if (current === h) { down(); return; } const r = b.getBoundingClientRect(); Dock.from(e.clientX || r.left, e.clientY || r.top); up(h, { party: true }); });
    return [h, b];
  });
  /* The icons come when you get near them. */
  new IntersectionObserver((l, o) => { if (!l.some(e => e.isIntersecting)) return; o.disconnect(); chips.forEach(([h, b]) => show(b.querySelector("img"), "icon-" + h.id)); }, { rootMargin: "1200px" }).observe(yearBox);
  const told = h => {
    if (!h) return due ? due.title + " is " + until(gap(now, due.day)) + ". Dock++ would have it up now." : "Pick one, and the dock at the edge of this page puts it on.";
    if (h.own) return h.title + " is up on this page.";
    if (!h.day) return "Type in your birthday once, and the dock remembers it every year.";
    const n = gap(now, h.day);
    if (h === due) return n === 0 ? "It’s today. This is what your dock would look like." : n > 0 ? h.title + " is " + until(n) + ", so your dock would look like this right now." : h.title + " was " + (n === -1 ? "yesterday" : -n + " days ago") + ". It comes down by itself soon.";
    const lead = Math.min(10, h.room[0]);
    return h.title + (h.id === "footy" ? " start with the AFL grand final on " : " is on ") + long(h.day) + ". Your dock would put it up " + (lead ? lead + " days before." : "on the day.");
  };
  function up(h, { party = false, save = true } = {}) {
    current = h;
    body.dataset.holiday = h.own ? "own" : h.id;
    Dock.dress(h.c); build(); Sky.start(party); ring(); play(h);
    if (party) Dock.pulse();
    chips.forEach(([o, b]) => b.setAttribute("aria-pressed", o === h));
    icon.src = usual;
    if (!h.own) art().then(all => { if (current === h && all["icon-" + h.id]) icon.src = all["icon-" + h.id]; });
    note.textContent = told(h); $("takeDown").hidden = false; $("hear").hidden = !h.sound;
    if (save) keep.set("sessionStorage", "holiday", h.own ? "own-" + pack(h.own) : h.id);
  }
  function down() {
    if (!current) return;
    current = null; delete body.dataset.holiday;
    Dock.dress(null); build(); Sky.start(false); ring(); player?.pause();
    chips.forEach(([, b]) => b.setAttribute("aria-pressed", "false"));
    icon.src = usual; note.textContent = told(null); $("takeDown").hidden = true; $("hear").hidden = true;
    keep.set("sessionStorage", "holiday", "none");
    if (due) keep.set("localStorage", "holidayDown", due.id + "-" + due.day.getFullYear());
  }
  $("takeDown").addEventListener("click", down);
  $("hear").addEventListener("click", () => play(current, true));

  // MARK: One of your own
  const form = $("maker"), f = form.elements, popular = ["🎉", "🎮", "🎸", "⚽️", "🏀", "🚀", "🐶", "🐱", "🦖", "🦄", "🍕", "🍩", "🌈", "🔥", "💎", "👑", "🌸", "🌵", "🏖️", "🎓", "🎧", "🏆", "👻", "🍀"], months = [...Array(12)].map((_, i) => new Date(2028, i, 1).toLocaleDateString("en-AU", { month: "long" })), lengths = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (const part of Object.keys(PARTS)) for (const [v, name] of Object.entries(PARTS[part])) f[part].add(new Option(name, v));
  months.forEach((m, i) => f.month.add(new Option(m, i + 1))); [...Array(31)].forEach((_, i) => f.day.add(new Option(i + 1, i + 1)));
  let signs = ["🎮", "🍕", "👑"], extra = { early: 3, sound: "birthday", greeting: "" };
  const signBox = $("signs"), split = text => (window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(text)].map(s => s.segment) : [...text]).filter(s => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(s) && s.length < 16);
  const buttons = popular.map(s => { const b = el("button", "", signBox); b.type = "button"; b.textContent = s; b.setAttribute("aria-label", s); b.addEventListener("click", () => { if (signs.includes(s)) signs = signs.filter(x => x !== s); else signs = [...signs.slice(-4), s]; made(); }); return b; });
  const read = () => ({ name: f.name.value.trim() || "My Holiday", month: +f.month.value, day: Math.min(+f.day.value, lengths[f.month.value - 1]), one: f.one.value.slice(1).toUpperCase(), two: f.two.value.slice(1).toUpperCase(), lights: f.lights.value, stands: f.stands.value, air: f.air.value, hat: f.hat.value, signs, ...extra });
  const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(["1", o.name, String(o.month), String(o.day), String(o.early), o.one, o.two, o.lights, o.stands, o.air, o.hat, o.sound, o.signs.join(""), o.greeting])))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  /* What somebody else sent is brought back to what the maker itself can make. */
  const unpack = text => {
    if (!/^[\w-]{20,4000}$/.test(text)) return null;
    try {
      const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
      if (!Array.isArray(p) || p.length < 14 || p[0] !== "1" || !p.every(v => typeof v === "string")) return null;
      const hex = (v, other) => /^[0-9A-F]{6}$/i.test(v) ? v.toUpperCase() : other, known = (part, v) => Object.hasOwn(PARTS[part], v) ? v : "none", num = (v, a, b) => clamp(parseInt(v, 10) || a, a, b), month = num(p[2], 1, 12);
      return { name: p[1].replace(/\s+/g, " ").trim().slice(0, 40) || "A Holiday", month, day: num(p[3], 1, lengths[month - 1]), early: num(p[4], 0, 14), one: hex(p[5], "FF6FB5"), two: hex(p[6], "5AD1FF"), lights: known("lights", p[7]), stands: known("stands", p[8]), air: known("air", p[9]), hat: known("hat", p[10]), sound: ALL[p[11]] ? p[11] : "none", signs: split(p[12]).slice(0, 5), greeting: p[13].slice(0, 60) };
    } catch { return null; }
  };
  const holiday = o => ({ own: o, title: o.name, id: "own", lights: o.lights, stands: o.stands, air: o.air, hat: o.hat, signs: o.signs, sound: ALL[o.sound]?.sound, c: dressed({ two: [o.one, o.two] }), room: [o.early, 0] });
  const fill = o => { f.name.value = o.name; f.month.value = o.month; f.day.value = o.day; f.one.value = "#" + o.one.toLowerCase(); f.two.value = "#" + o.two.toLowerCase(); for (const p of Object.keys(PARTS)) f[p].value = o[p]; signs = o.signs; extra = { early: o.early, sound: o.sound, greeting: o.greeting }; mark(); };
  const mark = () => { buttons.forEach((b, i) => b.setAttribute("aria-pressed", signs.includes(popular[i]))); $("ownOpen").href = "dockpp://holiday/" + pack(read()); };
  let wait = 0;
  const made = (party = false) => { mark(); clearTimeout(wait); wait = setTimeout(() => up(holiday(read()), { party }), party ? 0 : 90); };
  form.addEventListener("input", e => { if (e.target.name === "name" || e.target.name === "day" || e.target.name === "month") { mark(); if (current?.own) { current.own = read(); current.title = current.own.name; note.textContent = told(current); keep.set("sessionStorage", "holiday", "own-" + pack(current.own)); } } else made(); });
  form.addEventListener("submit", e => { e.preventDefault(); made(true); });
  $("surprise").addEventListener("click", e => {
    const two = pick([["FF5C8A", "5AC8FA"], ["FFB52E", "8A5BFF"], ["3DDC97", "FF6FB5"], ["FF7A3C", "2FD3C4"], ["A97BFF", "FFD257"], ["5AD1FF", "FFE05C"], ["FF4B4B", "FFC83D"], ["7CF5C8", "FF8FAE"]].filter(p => p[0] !== f.one.value.slice(1).toUpperCase())), one = part => pick(Object.keys(PARTS[part]).filter(v => v !== "none"));
    fill({ ...read(), one: two[0], two: two[1], lights: one("lights"), stands: one("stands"), air: one("air"), hat: one("hat"), sound: pick(Object.keys(ALL)), signs: [...popular].sort(() => Math.random() - 0.5).slice(0, 3) });
    Dock.from(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2); made(true);
  });
  $("ownCopy").addEventListener("click", async () => { const link = location.href.split("#")[0] + "#holiday-" + pack(read()), n = $("ownNote"); try { await navigator.clipboard.writeText(link); n.textContent = "Copied. Anyone who opens it sees " + read().name + " on this page, and can add it to Dock++."; } catch { n.textContent = link; } });

  // MARK: The focus ring: its lights come on as the time goes by
  const wreath = $("wreath"), arc = wreath.querySelector(".on"), clockText = wreath.querySelector("b");
  let lamps = [], share = 0.42, held = false, seen = false, tick = 0, done = false;
  const turn = v => {
    share = clamp(v, 0, 1);
    const left = Math.round((1 - share) * 1500), lit = Math.max(1, Math.floor(share * 24));
    arc.style.strokeDashoffset = 1000 * (1 - share); clockText.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
    wreath.setAttribute("aria-valuenow", Math.round(share * 25)); wreath.setAttribute("aria-valuetext", clockText.textContent + " left");
    lamps.forEach((l, i) => l.classList.toggle("on", i < lit));
    if (share >= 1 && !done) { done = true; if (current) Sky.cheer(); [0, 2, 4, 6].forEach((n, i) => setTimeout(() => Sound.note(n, 0.12), i * 90)); } else if (share < 0.98) done = false;
  };
  let near = false;
  function ring() {
    if (!near) return;
    lamps.forEach(l => l.remove());
    const h = current || ALL.christmas, names = bulbs(h).length ? bulbs(h) : { easter: ["egg-1", "egg-2", "egg-3", "egg-4"], halloween: ["bulb-orange", "bulb-purple"], emoji: h.signs.map(s => "emoji:" + s) }[h.lights === "none" ? h.stands : h.lights] || ["bulb-gold"], small = /^(egg|marigold)/.test(names[0]);
    lamps = [...Array(24)].map((_, i) => { const s = el("span", "lamp" + (small ? " small" : ""), wreath), n = names[i % names.length]; s.style.setProperty("--n", i); show(el("img", "", s), n); return s; });
    turn(share);
  }
  const angle = e => { const b = wreath.getBoundingClientRect(), a = Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) / 6.283; return a < 0 ? a + 1 : a; };
  wreath.addEventListener("pointerdown", e => { held = true; wreath.setPointerCapture(e.pointerId); turn(angle(e)); e.preventDefault(); wreath.focus({ preventScroll: true }); });
  wreath.addEventListener("pointermove", e => { if (!held) return; let a = angle(e); if (share > 0.8 && a < 0.25) a = 1; else if (share < 0.2 && a > 0.75) a = 0; const was = Math.floor(share * 24); turn(a); if (Math.floor(share * 24) !== was) Sound.tick(); });
  for (const n of ["pointerup", "pointercancel"]) wreath.addEventListener(n, () => { held = false; });
  wreath.addEventListener("keydown", e => { const by = { ArrowRight: 0.04, ArrowUp: 0.04, ArrowLeft: -0.04, ArrowDown: -0.04 }[e.key]; if (by) { e.preventDefault(); tick = 60; turn(share + by); } });
  new IntersectionObserver(l => { seen = l[0].isIntersecting; }).observe(wreath);
  new IntersectionObserver((l, o) => { if (l.some(e => e.isIntersecting)) { near = true; o.disconnect(); ring(); } }, { rootMargin: "900px" }).observe(wreath);
  setInterval(() => { if (tick > 0) { tick--; return; } if (seen && !held && !calm.matches && !document.hidden) { if (share >= 1) { tick = 24; share = 0; setTimeout(() => { if (!held) turn(0); }, 2300); } else turn(share + 0.0035); } }, 100);

  // MARK: Starting
  fill({ ...read(), month: 7, day: 9, lights: "pennant", stands: "emoji", air: "emoji", hat: "birthday" });
  const gift = $("gift"), open = () => {
    if (!location.hash.startsWith("#holiday-")) return false;
    const text = location.hash.slice(9), o = unpack(text);
    if (!o) return false;
    fill(o); up(holiday(o), { party: true, save: false });
    $("giftName").textContent = "“" + o.name + "”"; $("giftOpen").href = "dockpp://holiday/" + pack(o); gift.hidden = false;
    return true;
  };
  addEventListener("hashchange", open);
  note.textContent = told(null); $("takeDown").hidden = $("hear").hidden = true;
  const saved = keep.get("sessionStorage", "holiday"), old = saved?.startsWith("own-") ? unpack(saved.slice(4)) : null;
  turn(share);
  if (!open() && gift.hidden) {
    if (old) { fill(old); up(holiday(old)); }
    else if (ALL[saved]) up(ALL[saved]);
    else if (saved !== "none" && due && keep.get("localStorage", "holidayDown") !== due.id + "-" + due.day.getFullYear()) up(due, { party: true, save: false });
  }
  return { all: order.map(h => [h.title, () => up(h, { party: true })]), up: id => up(ALL[id], { party: true }), down, get current() { return current; }, days, pack, unpack, sky: Sky };
})();

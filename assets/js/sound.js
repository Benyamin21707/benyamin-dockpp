/* Sound is off until you turn it on. The light plays notes; the dock ticks; the app's own alert sounds can be tried. */
window.Sound = (() => {
  let ctx = null, out = null, on = false;
  const button = document.getElementById("sound"), scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const begin = () => {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain();
    out.gain.value = 0.5;
    const echo = ctx.createDelay(1), back = ctx.createGain(), soft = ctx.createBiquadFilter();
    echo.delayTime.value = 0.29; back.gain.value = 0.34; soft.type = "lowpass"; soft.frequency.value = 1700;
    out.connect(ctx.destination); out.connect(echo); echo.connect(soft); soft.connect(back); back.connect(echo); back.connect(ctx.destination);
  };
  const tone = (hz, loud, long, kind = "triangle") => {
    if (!on || !ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = kind; o.frequency.value = hz; f.type = "lowpass"; f.frequency.setValueAtTime(hz * 7, t); f.frequency.exponentialRampToValueAtTime(hz * 1.4, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + long + 0.05);
  };
  button?.addEventListener("click", () => {
    on = !on;
    button.setAttribute("aria-pressed", on);
    button.querySelector("use").setAttribute("href", on ? "#i-loud" : "#i-mute");
    if (on) { begin(); ctx.resume(); [0, 2, 4].forEach((n, i) => setTimeout(() => api.note(n), i * 90)); }
  });
  const api = { note: (i, loud = 0.2) => tone(220 * 2 ** (scale[i % scale.length] / 12), loud, 1.5), tick: () => tone(1500, 0.03, 0.05, "sine"), drop: () => tone(330, 0.12, 0.22, "sine"), get on() { return on; } };
  return api;
})();

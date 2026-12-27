/* Points every link at the right place, and asks GitHub for the newest release. */
(() => {
  const own = window.DOCKPP, repo = "https://github.com/" + own.repo;
  const links = (name, url) => document.querySelectorAll(`[data-link="${name}"]`).forEach(a => { a.href = url; });
  const facts = (name, text) => document.querySelectorAll(`[data-release="${name}"]`).forEach(e => { e.textContent = text; });
  const note = document.getElementById("getNote");

  links("repo", repo);
  links("notes", repo + "/releases");
  links("download", own.downloadUrl || repo + "/releases");
  links("contact", !own.contact ? repo + "/issues/new" : own.contact.includes("@") && !own.contact.includes("/") ? "mailto:" + own.contact : own.contact);
  facts("version", own.version);
  facts("size", own.size);
  if (own.downloadUrl) return;

  /* v0.10.0a is newer than v0.9.0a, whatever order GitHub lists them in. */
  const parts = tag => (tag.match(/\d+/g) || []).map(Number);
  const newer = (a, b) => { const x = parts(a.tag_name), y = parts(b.tag_name); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0); return 0; };
  const show = found => {
    links("download", found.url);
    links("notes", found.page);
    facts("version", found.version);
    facts("size", found.size);
    if (note) note.textContent = found.file;
  };
  const kept = () => { try { const k = JSON.parse(sessionStorage.getItem("release")); return k && Date.now() - k.at < 6e5 ? k : null; } catch { return null; } };
  const old = kept();
  if (old) { show(old); return; }

  fetch(`https://api.github.com/repos/${own.repo}/releases?per_page=30`, { headers: { Accept: "application/vnd.github+json" } })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(all => {
      const release = all.filter(r => !r.draft && r.assets.some(a => a.name.endsWith(".dmg"))).sort(newer)[0];
      if (!release) throw 0;
      const file = release.assets.find(a => a.name.endsWith(".dmg"));
      const found = { at: Date.now(), url: file.browser_download_url, page: release.html_url, version: release.tag_name, size: Math.round(file.size / 1e6) + " MB", file: file.name };
      show(found);
      try { sessionStorage.setItem("release", JSON.stringify(found)); } catch {}
    })
    .catch(() => { if (note) note.textContent = "Opens the releases page on GitHub. Pick the file that ends in .dmg."; });
})();

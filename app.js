(function () {
  const ICON_GLYPHS = {
    sound: "♪",
    chime: "✦",
    gift: "◈",
    heart: "♡",
    video: "▶",
    tag: "◎",
    photo: "❖"
  };

  const SOURCE_MAP = {
    ig: "instagram",
    instagram: "instagram",
    tt: "tiktok",
    tiktok: "tiktok",
    yt: "youtube",
    youtube: "youtube",
    pin: "pinterest",
    pinterest: "pinterest",
    fb: "facebook",
    facebook: "facebook",
    x: "x",
    twitter: "x",
    bsky: "bluesky",
    bluesky: "bluesky"
  };

  function detectBioSource() {
    const params = new URLSearchParams(window.location.search);
    const explicit = (params.get("src") || params.get("utm_source") || "").toLowerCase().trim();
    if (explicit && SOURCE_MAP[explicit]) return SOURCE_MAP[explicit];
    if (explicit) return explicit.replace(/[^a-z0-9_-]/g, "");

    const ref = (document.referrer || "").toLowerCase();
    if (ref.includes("instagram.com")) return "instagram";
    if (ref.includes("tiktok.com")) return "tiktok";
    if (ref.includes("youtube.com") || ref.includes("youtu.be")) return "youtube";
    if (ref.includes("pinterest.com")) return "pinterest";
    if (ref.includes("facebook.com") || ref.includes("fb.com")) return "facebook";
    if (ref.includes("t.co") || ref.includes("x.com") || ref.includes("twitter.com")) return "x";
    if (ref.includes("bsky.app")) return "bluesky";
    return "bio_hub";
  }

  function decorateUrl(rawUrl, source) {
    try {
      const u = new URL(rawUrl);
      if (u.hostname.endsWith("perfectpitchchimes.com")) {
        if (!u.searchParams.has("utm_source")) u.searchParams.set("utm_source", source);
        if (!u.searchParams.has("utm_medium")) u.searchParams.set("utm_medium", "bio");
        if (!u.searchParams.has("utm_campaign")) u.searchParams.set("utm_campaign", "links_hub");
      }
      return u.toString();
    } catch {
      return rawUrl;
    }
  }

  let activeAudio = null;
  let activeBtn = null;

  function stopCurrentAudio() {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    if (activeBtn) {
      activeBtn.classList.remove("playing");
      activeBtn.setAttribute("aria-pressed", "false");
      const circle = activeBtn.querySelector(".play-circle");
      if (circle) circle.textContent = "▶";
      const bar = activeBtn.querySelector(".audio-progress");
      if (bar) bar.style.width = "0%";
    }
    activeAudio = null;
    activeBtn = null;
  }

  function renderAudioPreviews(items) {
    const list = document.getElementById("audio-list");
    list.innerHTML = "";
    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "audio-btn";
      btn.setAttribute("aria-pressed", "false");
      btn.innerHTML = `
        <span class="play-circle" aria-hidden="true">▶</span>
        <span class="audio-meta">
          <span class="audio-title">${item.title}</span>
          <span class="audio-sub">${item.subtitle}</span>
        </span>
        <span class="wave" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
        <span class="audio-progress"></span>
      `;

      btn.addEventListener("click", () => {
        if (activeBtn === btn && activeAudio && !activeAudio.paused) {
          stopCurrentAudio();
          return;
        }
        stopCurrentAudio();
        const audio = new Audio(item.file);
        activeAudio = audio;
        activeBtn = btn;
        btn.classList.add("playing");
        btn.setAttribute("aria-pressed", "true");
        btn.querySelector(".play-circle").textContent = "❚❚";

        audio.addEventListener("timeupdate", () => {
          if (audio.duration > 0) {
            const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
            const bar = btn.querySelector(".audio-progress");
            if (bar) bar.style.width = pct.toFixed(1) + "%";
          }
        });

        audio.addEventListener("ended", stopCurrentAudio);
        audio.addEventListener("error", stopCurrentAudio);
        audio.play().catch(stopCurrentAudio);
      });

      list.appendChild(btn);
    });
  }

  function renderLinks(links, source) {
    const stack = document.getElementById("links-stack");
    stack.innerHTML = "";
    links.forEach((item) => {
      const a = document.createElement("a");
      a.className = "link-card" + (item.featured ? " featured" : "");
      a.href = decorateUrl(item.url, source);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const glyph = ICON_GLYPHS[item.icon] || "✦";
      const badgeHtml = item.badge ? `<span class="badge">${item.badge}</span>` : "";
      a.innerHTML = `
        <span class="link-icon" aria-hidden="true">${glyph}</span>
        <span class="link-body">
          <span class="link-top">
            <span class="link-title">${item.title}</span>
            ${badgeHtml}
          </span>
          <div class="link-sub">${item.subtitle}</div>
        </span>
        <span class="arrow" aria-hidden="true">→</span>
      `;
      stack.appendChild(a);
    });
  }

  function renderSocials(socials) {
    const grid = document.getElementById("socials-grid");
    grid.innerHTML = "";
    socials.forEach((s) => {
      const a = document.createElement("a");
      a.className = "social-pill";
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.title = `${s.name} (${s.handle})`;
      a.textContent = s.name;
      grid.appendChild(a);
    });
  }

  async function init() {
    const source = detectBioSource();
    const res = await fetch("links.json", { cache: "no-store" });
    const data = await res.json();

    document.getElementById("brand-name").textContent = data.brand.name;
    document.getElementById("brand-tagline").textContent = data.brand.tagline;
    document.getElementById("brand-subline").textContent = data.brand.subline;
    document.getElementById("brand-logo").src = data.brand.logo;

    const storeLink = document.getElementById("footer-store-link");
    if (storeLink) storeLink.href = decorateUrl(data.brand.website, source);

    renderAudioPreviews(data.audioPreviews || []);
    renderLinks(data.links || [], source);
    renderSocials(data.socials || []);
  }

  init().catch((err) => console.error("Failed to load links.json", err));
})();

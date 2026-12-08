(function () {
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

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function wireShareButton(brand) {
    const btn = document.getElementById("share-btn");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      const shareUrl = window.location.origin + window.location.pathname;
      const shareData = {
        title: brand.name,
        text: "Hear real Amish-handcrafted wind chimes from Perfect Pitch Chimes",
        url: shareUrl
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          return;
        }
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Link copied to clipboard!");
      } catch {
        showToast("links.perfectpitchchimes.com");
      }
    });
  }

  let activeAudio = null;
  let activeRow = null;

  function stopCurrentAudio() {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    if (activeRow) {
      activeRow.classList.remove("playing");
      const trig = activeRow.querySelector(".audio-trigger");
      if (trig) trig.setAttribute("aria-pressed", "false");
      const badge = activeRow.querySelector(".play-badge");
      if (badge) badge.textContent = "▶";
      const bar = activeRow.querySelector(".audio-progress");
      if (bar) bar.style.width = "0%";
    }
    activeAudio = null;
    activeRow = null;
  }

  function renderAudioPreviews(items, source) {
    const list = document.getElementById("audio-list");
    list.innerHTML = "";
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "audio-row";

      const trig = document.createElement("button");
      trig.type = "button";
      trig.className = "audio-trigger";
      trig.setAttribute("aria-pressed", "false");
      trig.setAttribute("aria-label", `Play ${item.title} sound sample`);
      trig.innerHTML = `
        <span class="audio-thumb-wrap">
          <img src="${item.thumb}" alt="" width="48" height="48" loading="lazy" />
          <span class="play-badge" aria-hidden="true">▶</span>
        </span>
        <span class="audio-meta">
          <span class="audio-title">${item.title}</span>
          <span class="audio-sub">${item.subtitle}</span>
        </span>
        <span class="wave" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
      `;

      trig.addEventListener("click", () => {
        if (activeRow === row && activeAudio && !activeAudio.paused) {
          stopCurrentAudio();
          return;
        }
        stopCurrentAudio();
        const audio = new Audio(item.file);
        activeAudio = audio;
        activeRow = row;
        row.classList.add("playing");
        trig.setAttribute("aria-pressed", "true");
        const badge = row.querySelector(".play-badge");
        if (badge) badge.textContent = "❚❚";

        audio.addEventListener("timeupdate", () => {
          if (audio.duration > 0) {
            const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
            const bar = row.querySelector(".audio-progress");
            if (bar) bar.style.width = pct.toFixed(1) + "%";
          }
        });
        audio.addEventListener("ended", stopCurrentAudio);
        audio.addEventListener("error", stopCurrentAudio);
        audio.play().catch(stopCurrentAudio);
      });

      const shop = document.createElement("a");
      shop.className = "audio-shop-btn";
      shop.href = decorateUrl(item.productUrl, source);
      shop.target = "_blank";
      shop.rel = "noopener noreferrer";
      shop.textContent = "Shop";

      const progress = document.createElement("span");
      progress.className = "audio-progress";

      row.appendChild(trig);
      row.appendChild(shop);
      row.appendChild(progress);
      list.appendChild(row);
    });
  }

  function renderSpotlight(item, source) {
    const wrap = document.getElementById("spotlight-wrap");
    wrap.innerHTML = "";
    if (!item) return;

    const a = document.createElement("a");
    a.className = "spotlight-card";
    a.href = decorateUrl(item.url, source);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.innerHTML = `
      <span class="spotlight-icon" aria-hidden="true">
        <span class="ui-icon" style="--icon-url: url('${item.icon}')"></span>
      </span>
      <span class="spotlight-body">
        <span class="spotlight-top">
          <span class="spotlight-title">${item.title}</span>
          ${item.badge ? `<span class="spotlight-pill">${item.badge}</span>` : ""}
        </span>
        <div class="spotlight-sub">${item.subtitle}</div>
      </span>
      <span class="spotlight-arrow" aria-hidden="true">→</span>
    `;
    wrap.appendChild(a);
  }

  function renderFeatureCards(cards, source) {
    const grid = document.getElementById("feature-grid");
    grid.innerHTML = "";
    cards.forEach((c) => {
      const a = document.createElement("a");
      a.className = "feature-tile";
      a.href = decorateUrl(c.url, source);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.innerHTML = `
        <img src="${c.image}" alt="${c.title}" loading="lazy" />
        ${c.badge ? `<span class="feature-badge">${c.badge}</span>` : ""}
        <div class="feature-caption">
          <div class="feature-title">${c.title}</div>
          <div class="feature-sub">${c.subtitle}</div>
        </div>
      `;
      grid.appendChild(a);
    });
  }

  function renderLinks(links, source) {
    const stack = document.getElementById("links-stack");
    stack.innerHTML = "";
    links.forEach((item) => {
      const a = document.createElement("a");
      a.className = "link-card";
      a.href = decorateUrl(item.url, source);
      a.target = "_blank";
      a.rel = "noopener noreferrer";

      let visualInner = "";
      if (item.iconType === "brand") {
        visualInner = `<img src="${item.icon}" alt="" width="22" height="22" />`;
      } else if (item.iconType === "thumb") {
        visualInner = `<img src="${item.icon}" alt="" width="44" height="44" loading="lazy" />`;
      } else {
        visualInner = `<span class="ui-icon" style="--icon-url: url('${item.icon}')"></span>`;
      }

      a.innerHTML = `
        <span class="link-visual accent-${item.accent || "copper"}" aria-hidden="true">${visualInner}</span>
        <span class="link-body">
          <span class="link-top">
            <span class="link-title">${item.title}</span>
            ${item.badge ? `<span class="link-badge">${item.badge}</span>` : ""}
          </span>
          <div class="link-sub">${item.subtitle}</div>
        </span>
        <span class="link-arrow" aria-hidden="true">→</span>
      `;
      stack.appendChild(a);
    });
  }

  function renderSocials(socials) {
    const topBar = document.getElementById("top-socials");
    const dir = document.getElementById("socials-directory");
    topBar.innerHTML = "";
    dir.innerHTML = "";

    socials.forEach((s) => {
      const orb = document.createElement("a");
      orb.className = `social-orb brand-${s.key}`;
      orb.href = s.url;
      orb.target = "_blank";
      orb.rel = "noopener noreferrer";
      orb.setAttribute("aria-label", `${s.name} (${s.handle})`);
      orb.title = `${s.name} · ${s.handle}`;
      orb.innerHTML = `<img src="${s.icon}" alt="${s.name}" width="21" height="21" />`;
      topBar.appendChild(orb);

      const chip = document.createElement("a");
      chip.className = "social-chip";
      chip.href = s.url;
      chip.target = "_blank";
      chip.rel = "noopener noreferrer";
      chip.innerHTML = `
        <span class="social-chip-icon brand-${s.key}" aria-hidden="true">
          <img src="${s.icon}" alt="" width="15" height="15" />
        </span>
        <span class="social-chip-text">
          <span class="social-chip-name">${s.name}</span>
          <span class="social-chip-handle">${s.handle}</span>
        </span>
      `;
      dir.appendChild(chip);
    });
  }

  async function init() {
    const source = detectBioSource();
    const res = await fetch("links.json", { cache: "no-store" });
    const data = await res.json();

    document.getElementById("brand-name").textContent = data.brand.name;
    document.getElementById("brand-tagline").textContent = data.brand.tagline;
    document.getElementById("brand-logo").src = data.brand.logo;
    if (data.brand.heroBg) {
      document.getElementById("hero-banner").style.backgroundImage = `url('${data.brand.heroBg}')`;
    }

    const chips = document.getElementById("trust-chips");
    chips.innerHTML = "";
    (data.brand.badges || []).forEach((b) => {
      const span = document.createElement("span");
      span.className = "trust-chip";
      span.textContent = b;
      chips.appendChild(span);
    });

    const storeLink = document.getElementById("footer-store-link");
    if (storeLink) storeLink.href = decorateUrl(data.brand.website, source);

    wireShareButton(data.brand);
    renderSocials(data.socials || []);
    renderAudioPreviews(data.audioPreviews || [], source);
    renderSpotlight(data.spotlight, source);
    renderFeatureCards(data.featureCards || [], source);
    renderLinks(data.links || [], source);
  }

  init().catch((err) => console.error("Failed to load links.json", err));
})();

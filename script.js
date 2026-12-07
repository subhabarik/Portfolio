/* =========================================================
   Subha Barik — Portfolio interactions
   GSAP + ScrollTrigger (from cdnjs). Native browser scrolling.
   If GSAP fails to load, or the visitor prefers reduced motion,
   everything still works and every section stays visible.
   ========================================================= */
(function () {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const animate = hasGSAP && !reduceMotion;
  const isMobile = () => window.innerWidth <= 640;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- Year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Header state + scroll progress ---------- */
  const header = $(".site-header");
  const progress = $(".scroll-progress");
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      header.classList.toggle("scrolled", y > 20);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Active nav link ---------- */
  const navLinks = $$('.nav a[href^="#"]');
  const sections = navLinks.map(a => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(s => io.observe(s));
  }

  /* ---------- Mobile menu ---------- */
  const toggle = $(".menu-toggle");
  const nav = $("#site-nav");
  function setMenu(open) {
    body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  toggle.addEventListener("click", () => setMenu(!body.classList.contains("menu-open")));
  $$("a", nav).forEach(a => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 900) setMenu(false); });

  /* ---------- FAQ: one open at a time ---------- */
  const faqs = $$(".faq-list details");
  faqs.forEach(d => d.addEventListener("toggle", () => {
    if (d.open) faqs.forEach(o => { if (o !== d) o.open = false; });
    if (hasGSAP) ScrollTrigger.refresh();
  }));

  /* ---------- Client filter ---------- */
  const filterBtns = $$(".wf");
  const workCards = $$(".w-card");
  filterBtns.forEach(btn => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    filterBtns.forEach(b => b.classList.toggle("active", b === btn));
    const shown = [];
    workCards.forEach(card => {
      const match = f === "all" || card.dataset.cat.split(" ").includes(f);
      card.classList.toggle("is-hidden", !match);
      if (match) shown.push(card);
    });
    if (animate) {
      gsap.fromTo(shown, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.04, ease: "power3.out", clearProps: "transform,opacity" });
      ScrollTrigger.refresh();
    }
  }));

  /* ---------- Contact form ---------- */
  const form = $("#contactForm");
  const note = $("#formNote");
  const emailAddr = form.dataset.email;
  $$(".js-email").forEach(a => { a.href = `mailto:${emailAddr}`; a.textContent = emailAddr; });
  function setNote(text, type) { note.textContent = text; note.className = "form-note" + (type ? ` ${type}` : ""); }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    let firstInvalid = null;
    $$("input[required]", form).forEach(input => {
      const ok = input.checkValidity() && input.value.trim() !== "";
      input.closest(".field").classList.toggle("invalid", !ok);
      if (!ok && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) { setNote("Add your name, a valid email and your website URL (starting with https://).", "err"); firstInvalid.focus(); return; }

    const data = new FormData(form);
    const endpoint = form.dataset.endpoint.trim();
    const btn = $("button[type=submit]", form);
    if (endpoint) {
      btn.disabled = true; setNote("Sending…");
      try {
        const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error();
        form.reset(); setNote("Sent. I'll reply with your 3 biggest issues within 2 working days.", "ok");
      } catch { setNote(`That didn't send. Email me at ${emailAddr} or WhatsApp +91 62894 62281.`, "err"); }
      finally { btn.disabled = false; }
      return;
    }
    const subject = encodeURIComponent(`SEO review request: ${data.get("website")}`);
    const bodyText = encodeURIComponent(`Name: ${data.get("name")}\nEmail: ${data.get("email")}\nWebsite: ${data.get("website")}\n\n${data.get("message") || ""}`);
    window.location.href = `mailto:${emailAddr}?subject=${subject}&body=${bodyText}`;
    setNote("Your email app should open with the details filled in.", "ok");
  });
  $$("input", form).forEach(input => input.addEventListener("input", () => input.closest(".field").classList.remove("invalid")));

  /* =========================================================
     Showcase carousel (works with or without GSAP)
     ========================================================= */
  const SLIDES = [
    { img: "localkala", name: "Local Kala", domain: "localkala.in", meta: "Home linen & décor · India", tag: "E-commerce" },
    { img: "designgaatha", name: "DesignGaatha", domain: "designgaatha.com", meta: "Handcrafted home décor · Delhi", tag: "D2C store" },
    { img: "rangdedecor", name: "Rang De Decor", domain: "rangdedecor.com", meta: "Wall art & clocks · India", tag: "E-commerce" },
    { img: "pardewale", name: "Pardewale", domain: "pardewale.in", meta: "Curtains · India", tag: "E-commerce" },
    { img: "rossiorologi", name: "Rossi Orologi", domain: "rossiorologi.com", meta: "Luxury watches · Italy", tag: "Italy" },
    { img: "amorethica", name: "Amore Ethica", domain: "amorethica.com", meta: "Diamond jewellery · Dubai", tag: "UAE" },
    { img: "mithi", name: "Mithi", domain: "mithi.com", meta: "Data protection software · Pune", tag: "SaaS" },
    { img: "vaultastic", name: "Vaultastic", domain: "vaultastic.com", meta: "Email archiving platform", tag: "SaaS" },
    { img: "globalinfotech", name: "Global Infotech", domain: "infotechsol.in", meta: "Industrial PCs · Delhi", tag: "B2B" },
    { img: "shivamtraders", name: "Shivam Traders", domain: "shivamtrader.com", meta: "Plywood & laminates · Gurugram", tag: "B2B" },
    { img: "scico", name: "SCICO", domain: "scico.in", meta: "FMCG consultancy · Pan India", tag: "Consulting" },
    { img: "cleome", name: "Cleome", domain: "cleome.co.in", meta: "Skincare brand · India", tag: "D2C store" }
  ];
  const stage = $("#stage");
  const N = SLIDES.length;
  // Images live in /images. If they were uploaded to the main folder instead, use those.
  const srcFor = s => `images/${s.img}-mobile.webp`;
  const altSrcFor = s => `${s.img}-mobile.webp`;
  const cache = {};
  function preload(i) {
    const s = SLIDES[(i + N) % N];
    if (cache[s.img]) return;
    const im = new Image();
    cache[s.img] = im;
    im.onerror = () => { if (!im.dataset.retry) { im.dataset.retry = "1"; im.src = altSrcFor(s); } };
    im.src = srcFor(s);
  }

  let goTo = null;
  if (stage) {
    const phoneSlot = $(".ps-view", stage);
    const leftSlot = $(".win-left .win-img", stage);
    const rightSlot = $(".win-right .win-img", stage);
    const nameEl = $(".ps-name", stage), metaEl = $(".ps-meta", stage), infoEl = $(".ps-info", stage);
    const domainEl = $(".ps-domain", stage), countEl = $(".ps-count", stage), bar = $(".ps-progress span", stage);
    const capL = $(".win-left .win-cap", stage), capR = $(".win-right .win-cap", stage);
    const urlL = $(".win-left .win-url", stage), urlR = $(".win-right .win-url", stage);
    const tagL = $(".win-left .win-tag", stage), tagR = $(".win-right .win-tag", stage);
    const dotsWrap = $(".sc-dots", stage);
    const DURATION = 4200;
    let index = 0, timer = null, paused = false;

    const dots = SLIDES.map((s, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-label", s.name);
      b.addEventListener("click", () => go(i, i >= index ? 1 : -1));
      dotsWrap.appendChild(b);
      return b;
    });

    function setLayer(slot, s, dir, isPhone) {
      const layer = document.createElement("div");
      layer.className = "layer enter";
      layer.style.setProperty("--from", dir >= 0 ? "45%" : "-45%");
      const img = document.createElement("img");
      img.alt = isPhone ? `${s.name} website on mobile` : "";
      img.decoding = "async";
      let reveal = () => {
        reveal = () => {};
        requestAnimationFrame(() => requestAnimationFrame(() => { layer.classList.remove("enter"); if (isPhone) layer.classList.add("live"); }));
      };
      img.onload = () => reveal();
      img.onerror = () => { if (!img.dataset.retry) { img.dataset.retry = "1"; img.src = altSrcFor(s); } else reveal(); };
      img.src = (cache[s.img] && cache[s.img].dataset.retry) ? altSrcFor(s) : srcFor(s);
      layer.appendChild(img);
      $$(".layer:not(.leave)", slot).forEach(o => {
        o.style.setProperty("--to", dir >= 0 ? "-35%" : "35%");
        o.classList.add("leave"); o.classList.remove("live");
        setTimeout(() => o.remove(), 1300);
      });
      slot.appendChild(layer);
      if (img.complete && img.naturalWidth) reveal();
    }
    const replay = el => { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); };

    function runBar() {
      bar.style.transition = "none"; bar.style.transform = "scaleX(0)";
      if (paused || reduceMotion) return;
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `transform ${DURATION}ms linear`; bar.style.transform = "scaleX(1)"; }));
    }
    function render(dir) {
      const cur = SLIDES[index], prev = SLIDES[(index - 1 + N) % N], next = SLIDES[(index + 1) % N];
      setLayer(phoneSlot, cur, dir, true);
      setLayer(leftSlot, prev, dir, false);
      setLayer(rightSlot, next, dir, false);
      nameEl.textContent = cur.name; metaEl.textContent = cur.meta; domainEl.textContent = cur.domain; replay(infoEl);
      $("b", capL).textContent = prev.name; $("span", capL).textContent = prev.meta; replay(capL);
      $("b", capR).textContent = next.name; $("span", capR).textContent = next.meta; replay(capR);
      urlL.textContent = prev.domain; urlR.textContent = next.domain;
      tagL.textContent = prev.tag; tagR.textContent = next.tag;
      countEl.textContent = `${String(index + 1).padStart(2, "0")}/${N}`;
      dots.forEach((d, i) => d.setAttribute("aria-selected", String(i === index)));
      preload(index + 2); preload(index - 2);
      runBar();
    }
    function restart() { clearTimeout(timer); if (!paused && !reduceMotion) timer = setTimeout(() => go(index + 1, 1), DURATION); }
    function go(i, dir = 1) {
      index = (i + N) % N;
      render(dir); restart();
      if (animate) {
        gsap.fromTo(".phone-body", { rotationY: dir * -12, transformPerspective: 900 }, { rotationY: 0, duration: 1.2, ease: "expo.out", overwrite: "auto" });
        gsap.fromTo(".win-left .win-inner", { x: dir * -26 }, { x: 0, duration: 1.2, ease: "expo.out", overwrite: "auto" });
        gsap.fromTo(".win-right .win-inner", { x: dir * 26 }, { x: 0, duration: 1.2, ease: "expo.out", overwrite: "auto" });
      }
    }
    function setPaused(p) {
      if (p === paused) return;
      paused = p;
      if (p) { clearTimeout(timer); const t = getComputedStyle(bar).transform; bar.style.transition = "none"; bar.style.transform = t; }
      else { runBar(); restart(); }
    }

    $(".sc-prev", stage).addEventListener("click", () => go(index - 1, -1));
    $(".sc-next", stage).addEventListener("click", () => go(index + 1, 1));
    stage.addEventListener("keydown", e => { if (e.key === "ArrowRight") go(index + 1, 1); if (e.key === "ArrowLeft") go(index - 1, -1); });
    if (finePointer) {
      $(".phone", stage).addEventListener("mouseenter", () => setPaused(true));
      $(".phone", stage).addEventListener("mouseleave", () => setPaused(false));
    }
    let sx = null, sy = null;
    stage.addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("visibilitychange", () => setPaused(document.hidden));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { if (!document.hidden) setPaused(!en.isIntersecting); }, { threshold: 0.1 }).observe(stage);
    }

    preload(0); preload(1); preload(-1);
    render(1); restart();
    goTo = go;
  }

  /* ---------- Static fallback (no GSAP or reduced motion) ---------- */
  if (!animate) {
    root.classList.add("anim-ready");
    $$(".reveal-text").forEach(el => { el.style.opacity = 1; });
    return;
  }

  /* =========================================================
     Motion (GSAP)
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1.1 });

  /* ---------- Hero intro ----------
     Each element gets its own animation channel so the intro, the scroll
     effect and the mouse effect never fight over the same property:
     intro → scale / rotation / opacity, scroll → y, mouse → wrapper offsets. */
  const words = $$(".hero-title .word");
  const heroBits = $$(".hero-anim");
  const letters = $$(".big-word span");
  gsap.set(words, { yPercent: 115, rotate: 4 });
  gsap.set(heroBits, { y: 30, autoAlpha: 0 });
  gsap.set(letters, { yPercent: 60, autoAlpha: 0 });
  gsap.set(".phone-body", { scale: 0.82, rotationX: 24, transformPerspective: 900, autoAlpha: 0, transformOrigin: "50% 100%" });
  gsap.set(".win-left .win-inner", { x: 170, rotation: 0, scale: 0.7, autoAlpha: 0 });
  gsap.set(".win-right .win-inner", { x: -170, rotation: 0, scale: 0.7, autoAlpha: 0 });
  gsap.set(".widget", { scale: 0.6, autoAlpha: 0 });
  gsap.set(".stage-ctrl", { autoAlpha: 0 });
  root.classList.add("anim-ready");

  const tilt = isMobile() ? 7 : 8;
  gsap.timeline({ delay: 0.1 })
    .to(words, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.07 })
    .to(heroBits, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.1 }, "-=0.95")
    .to(letters, { yPercent: 0, autoAlpha: 1, duration: 1.4, stagger: 0.07 }, "-=0.8")
    .to(".phone-body", { scale: 1, rotationX: 0, autoAlpha: 1, duration: 1.6 }, "-=1.25")
    .to(".win-left .win-inner", { x: 0, rotation: -tilt, scale: 1, autoAlpha: 1, duration: 1.5 }, "-=1.05")
    .to(".win-right .win-inner", { x: 0, rotation: tilt, scale: 1, autoAlpha: 1, duration: 1.5 }, "<")
    .to(".widget", { scale: 1, autoAlpha: 1, duration: 0.9, stagger: 0.1, ease: "back.out(1.8)" }, "-=0.9")
    .to(".stage-ctrl", { autoAlpha: 1, duration: 0.8 }, "-=0.6");

  // Gentle floating is done in CSS (the "translate" property), so it never clashes with GSAP transforms

  // Mouse parallax (desktop): moves the outer wrappers only
  if (finePointer) {
    const layers = [[".big-word", 10], [".phone", 6], [".win-left", 22], [".win-right", 22], [".w-gsc", 30], [".w-ai", 28], [".w-rank", 26], [".w-brands", 32]]
      .filter(([s]) => $(s))
      .map(([s, d]) => ({ x: gsap.quickTo(s, "x", { duration: 1.1, ease: "power3" }), y: gsap.quickTo(s, "y", { duration: 1.1, ease: "power3" }), d }));
    $(".hero").addEventListener("pointermove", e => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach(l => { l.x(nx * l.d); l.y(ny * l.d * 0.6); });
    });
  }

  // Scroll: copy fades, windows spread outward, letters spread
  const heroScroll = { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 };
  gsap.to(".hero-copy", { y: -60, opacity: 0.25, ease: "none", scrollTrigger: heroScroll });
  gsap.to(".big-word span", { letterSpacing: "0.05em", ease: "none", scrollTrigger: heroScroll });
  gsap.to(".win-left .win-img", { scale: 1.08, ease: "none", scrollTrigger: heroScroll });
  gsap.to(".win-right .win-img", { scale: 1.08, ease: "none", scrollTrigger: heroScroll });
  gsap.to(".win-left .win-tag", { x: -30, ease: "none", scrollTrigger: heroScroll });
  gsap.to(".win-right .win-tag", { x: 30, ease: "none", scrollTrigger: heroScroll });

  /* ---------- Section headings: word-by-word rise ---------- */
  $$(".split-heading").forEach(h => {
    h.innerHTML = h.textContent.trim().split(/\s+/)
      .map(w => `<span style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.1em;margin-bottom:-.1em"><span class="sw">${w}</span></span>`)
      .join(" ");
    gsap.from($$(".sw", h), { yPercent: 110, rotate: 3, duration: 1.1, stagger: 0.05, scrollTrigger: { trigger: h, start: "top 88%", once: true } });
  });

  /* ---------- Generic fade-up ---------- */
  $$(".fade-up").forEach(el => {
    gsap.from(el, { y: 36, opacity: 0, duration: 1, scrollTrigger: { trigger: el, start: "top 94%", once: true } });
  });

  /* ---------- Statement: words light up as you scroll ---------- */
  const reveal = $(".reveal-text");
  if (reveal) {
    reveal.innerHTML = reveal.textContent.trim().split(/\s+/).map(w => `<span class="rw">${w}</span>`).join(" ");
    gsap.to($$(".rw", reveal), { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: reveal, start: "top 80%", end: "bottom 50%", scrub: true } });
  }

  /* ---------- Services: stacked cards shrink slightly as the next one covers them ---------- */
  const cards = $$(".stack-card");
  cards.forEach((card, i) => {
    if (i === cards.length - 1) return;
    gsap.to(card, { scale: 0.95, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top 90%", end: "top 35%", scrub: true } });
  });

  /* ---------- Results ---------- */
  $$(".trend polyline").forEach((line, i) => {
    const len = line.getTotalLength();
    gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 2.2, delay: i * 0.25, ease: "power2.inOut", scrollTrigger: { trigger: ".trend", start: "top 90%", once: true } });
  });
  gsap.timeline({ scrollTrigger: { trigger: ".metric-grid", start: "top 85%", once: true } })
    .from(".bar.prev", { scaleY: 0, duration: 0.9, stagger: 0.1, ease: "power3.out" })
    .from(".bar.now", { scaleY: 0, duration: 1.4, stagger: 0.12, ease: "elastic.out(1, 0.6)" }, "-=0.6")
    .from(".pos-dot.now", { left: "16.4%", duration: 1.4, ease: "power3.inOut" }, "<")
    .from(".pos-seg", { scaleX: 0, duration: 1.4, ease: "power3.inOut" }, "<");
  $$(".count").forEach(el => {
    const to = parseFloat(el.dataset.to);
    const from = el.dataset.from ? parseFloat(el.dataset.from) : 0;
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const obj = { v: from };
    gsap.to(obj, {
      v: to, duration: 2, ease: "power2.out",
      onStart: () => { el.textContent = from.toFixed(decimals); },
      onUpdate: () => { el.textContent = obj.v.toFixed(decimals); },
      scrollTrigger: { trigger: el, start: "top 94%", once: true }
    });
  });

  /* ---------- Client cards ---------- */
  ScrollTrigger.batch(".w-card", {
    start: "top 94%", once: true,
    onEnter: batch => gsap.from(batch, { y: 40, duration: 0.9, stagger: 0.05, ease: "expo.out" })
  });

  /* ---------- Marquee skews with scroll speed ---------- */
  const track = $(".marquee-track");
  if (track) {
    const skewTo = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
    ScrollTrigger.create({ trigger: ".marquee", start: "top bottom", end: "bottom top", onUpdate: self => skewTo(gsap.utils.clamp(-8, 8, self.getVelocity() / -300)) });
  }

  /* ---------- Contact + footer ---------- */
  gsap.from(".contact-card", { y: 60, scale: 0.96, duration: 1.2, scrollTrigger: { trigger: ".contact-card", start: "top 90%", once: true } });
  gsap.from(".footer-big", { yPercent: 40, opacity: 0, duration: 1.2, scrollTrigger: { trigger: ".footer", start: "top 95%", once: true } });

  // Recalculate positions once fonts and images are in
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

/* =========================================================
   Subha Barik — Portfolio interactions
   Lenis (smooth scroll) + GSAP ScrollTrigger, both from CDNs.
   If they fail to load, or the visitor prefers reduced motion,
   the page still works and every section stays visible.
   ========================================================= */
(function () {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const animate = hasGSAP && !reduceMotion;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- Year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (!reduceMotion && typeof window.Lenis !== "undefined") {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(time => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  // Anchor links scroll smoothly (with header offset)
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener("click", e => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -70 });
      else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      history.replaceState(null, "", id);
    });
  });

  /* ---------- Header: solid on scroll, hide on scroll down ---------- */
  const header = $(".site-header");
  const progress = $(".scroll-progress");
  let lastY = 0, ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      header.classList.toggle("scrolled", y > 20);
      if (!body.classList.contains("menu-open")) header.classList.toggle("hide", y > lastY && y > 400);
      lastY = y;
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
    if (lenis) open ? lenis.stop() : lenis.start();
  }
  toggle.addEventListener("click", () => setMenu(!body.classList.contains("menu-open")));
  $$("a", nav).forEach(a => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 900) setMenu(false); });

  /* ---------- FAQ: only one open at a time ---------- */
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
    if (hasGSAP && !reduceMotion) {
      gsap.fromTo(shown, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.04, ease: "power3.out" });
      ScrollTrigger.refresh();
    }
  }));

  /* ---------- Phone showcase carousel (works with or without GSAP) ---------- */
  const SLIDES = [
    { img: "localkala", name: "Local Kala", meta: "Home linen & décor · India", badge: "Home<br>décor" },
    { img: "designgaatha", name: "DesignGaatha", meta: "Handcrafted home décor · Delhi", badge: "D2C<br>store" },
    { img: "rangdedecor", name: "Rang De Decor", meta: "Wall art & clocks · India", badge: "Home<br>décor" },
    { img: "pardewale", name: "Pardewale", meta: "Curtains · India", badge: "E-com" },
    { img: "rossiorologi", name: "Rossi Orologi", meta: "Luxury watches · Italy", badge: "Italy" },
    { img: "amorethica", name: "Amore Ethica", meta: "Diamond jewellery · Dubai", badge: "UAE" },
    { img: "mithi", name: "Mithi", meta: "Data protection software · Pune", badge: "SaaS" },
    { img: "vaultastic", name: "Vaultastic", meta: "Email archiving platform · India", badge: "SaaS" },
    { img: "globalinfotech", name: "Global Infotech", meta: "Industrial PCs · Delhi", badge: "B2B" },
    { img: "shivamtraders", name: "Shivam Traders", meta: "Plywood & laminates · Gurugram", badge: "B2B" },
    { img: "scico", name: "SCICO", meta: "FMCG consultancy · Pan India", badge: "B2B" },
    { img: "cleome", name: "Cleome", meta: "Skincare brand · India", badge: "D2C<br>store" }
  ];
  const stage = $("#stage");
  const showcase = (() => {
    if (!stage) return null;
    const N = SLIDES.length;
    const src = s => `images/${s.img}-mobile.webp`;
    const loaded = new Set();
    const preload = i => { const s = SLIDES[(i + N) % N]; if (loaded.has(s.img)) return; loaded.add(s.img); const im = new Image(); im.src = src(s); };

    const phoneSlot = $(".ps-view", stage);
    const leftSlot = $(".arch-left .arch-img", stage);
    const rightSlot = $(".arch-right .arch-img", stage);
    const nameEl = $(".ps-name", stage), metaEl = $(".ps-meta", stage), infoEl = $(".ps-info", stage);
    const countEl = $(".ps-count", stage), bar = $(".ps-progress span", stage);
    const dotsWrap = $(".sc-dots", stage);
    const capL = $(".arch-left .arch-cap", stage), capR = $(".arch-right .arch-cap", stage);
    const badgeL = $(".arch-left .arch-badge", stage), badgeR = $(".arch-right .arch-badge", stage);

    const dots = SLIDES.map((s, i) => {
      const b = document.createElement("button");
      b.setAttribute("role", "tab"); b.setAttribute("aria-label", s.name);
      b.addEventListener("click", () => go(i, i > index ? 1 : -1));
      dotsWrap.appendChild(b); return b;
    });

    function setLayer(slot, s, dir, isPhone) {
      const layer = document.createElement("div");
      layer.className = "layer enter";
      layer.style.setProperty("--from", dir >= 0 ? "45%" : "-45%");
      const img = document.createElement("img");
      img.src = src(s); img.alt = isPhone ? `${s.name} website on mobile` : ""; img.decoding = "async";
      layer.appendChild(img);
      const old = $$(".layer:not(.leave)", slot);
      old.forEach(o => { o.style.setProperty("--to", dir >= 0 ? "-35%" : "35%"); o.classList.add("leave"); o.classList.remove("live"); setTimeout(() => o.remove(), 1300); });
      slot.appendChild(layer);
      const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => { layer.classList.remove("enter"); if (isPhone) layer.classList.add("live"); }));
      if (img.complete) reveal(); else { img.onload = reveal; img.onerror = reveal; }
    }
    function swapText(el) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }

    let index = 0, timer = null, paused = false;
    const DURATION = 4200;

    function render(dir) {
      const cur = SLIDES[index], prev = SLIDES[(index - 1 + N) % N], next = SLIDES[(index + 1) % N];
      setLayer(phoneSlot, cur, dir, true);
      setLayer(leftSlot, prev, dir, false);
      setLayer(rightSlot, next, dir, false);
      nameEl.textContent = cur.name; metaEl.textContent = cur.meta; swapText(infoEl);
      $("b", capL).textContent = prev.name; $("span", capL).textContent = prev.meta; swapText(capL);
      $("b", capR).textContent = next.name; $("span", capR).textContent = next.meta; swapText(capR);
      badgeL.innerHTML = prev.badge; badgeR.innerHTML = next.badge;
      countEl.textContent = `${String(index + 1).padStart(2, "0")} / ${N}`;
      dots.forEach((d, i) => d.setAttribute("aria-selected", String(i === index)));
      preload(index + 2); preload(index - 2);
      runBar();
    }
    function go(i, dir = 1) { index = (i + N) % N; render(dir); restart(); if (window.gsap && !reduceMotion) kick(dir); }
    function restart() { clearTimeout(timer); if (!paused && !reduceMotion) timer = setTimeout(() => go(index + 1, 1), DURATION); }
    function runBar() {
      bar.style.transition = "none"; bar.style.transform = "scaleX(0)";
      if (!paused && !reduceMotion) requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `transform ${DURATION}ms linear`; bar.style.transform = "scaleX(1)"; }));
    }
    function setPaused(p) {
      if (p === paused) return;
      paused = p;
      if (p) { clearTimeout(timer); const w = getComputedStyle(bar).transform; bar.style.transition = "none"; bar.style.transform = w; }
      else { runBar(); restart(); }
    }

    // small "kick" of the phone and cards on each change
    function kick(dir) {
      gsap.fromTo(".phone", { rotationY: dir * -10 }, { rotationY: 0, duration: 1.2, ease: "expo.out", overwrite: "auto" });
      gsap.fromTo(".arch-left .arch-frame", { x: dir * -24 }, { x: 0, duration: 1.2, ease: "expo.out" });
      gsap.fromTo(".arch-right .arch-frame", { x: dir * 24 }, { x: 0, duration: 1.2, ease: "expo.out" });
    }

    $(".sc-prev", stage).addEventListener("click", () => go(index - 1, -1));
    $(".sc-next", stage).addEventListener("click", () => go(index + 1, 1));
    stage.addEventListener("mouseenter", () => setPaused(true));
    stage.addEventListener("mouseleave", () => setPaused(false));
    document.addEventListener("visibilitychange", () => setPaused(document.hidden));
    stage.addEventListener("keydown", e => { if (e.key === "ArrowRight") go(index + 1, 1); if (e.key === "ArrowLeft") go(index - 1, -1); });

    // swipe on touch screens
    let sx = null;
    stage.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") sx = e.clientX; });
    stage.addEventListener("pointerup", e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); });

    // pause when the hero is off screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { if (!document.hidden) setPaused(!en.isIntersecting); }, { threshold: 0.15 }).observe(stage);
    }

    preload(0); preload(1); preload(-1);
    render(1); restart();
    return { go };
  })();

  /* ---------- Contact form ---------- */
  const form = $("#contactForm");
  const note = $("#formNote");
  const emailAddr = form.dataset.email;
  $$(".js-email").forEach(a => { a.href = `mailto:${emailAddr}`; a.textContent = emailAddr; });

  function setNote(text, type) {
    note.textContent = text;
    note.className = "form-note" + (type ? ` ${type}` : "");
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    let firstInvalid = null;
    $$("input[required]", form).forEach(input => {
      const ok = input.checkValidity() && input.value.trim() !== "";
      input.closest(".field").classList.toggle("invalid", !ok);
      if (!ok && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) {
      setNote("Add your name, a valid email and your website URL (starting with https://).", "err");
      firstInvalid.focus();
      return;
    }

    const data = new FormData(form);
    const endpoint = form.dataset.endpoint.trim();
    const btn = $("button[type=submit]", form);

    if (endpoint) {
      btn.disabled = true;
      setNote("Sending…");
      try {
        const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error();
        form.reset();
        setNote("Sent. I'll reply with your 3 biggest issues within 2 working days.", "ok");
      } catch {
        setNote(`That didn't send. Email me at ${emailAddr} or WhatsApp +91 62894 62281.`, "err");
      } finally {
        btn.disabled = false;
      }
      return;
    }

    // No form service connected yet: open the visitor's email app with everything filled in
    const subject = encodeURIComponent(`SEO review request: ${data.get("website")}`);
    const bodyText = encodeURIComponent(
      `Name: ${data.get("name")}\nEmail: ${data.get("email")}\nWebsite: ${data.get("website")}\n\n${data.get("message") || ""}`
    );
    window.location.href = `mailto:${emailAddr}?subject=${subject}&body=${bodyText}`;
    setNote("Your email app should open with the details filled in.", "ok");
  });
  $$("input", form).forEach(input => input.addEventListener("input", () => input.closest(".field").classList.remove("invalid")));

  /* ---------- Static fallback (no GSAP or reduced motion) ---------- */
  if (!animate) {
    root.classList.add("anim-ready");
    return;
  }

  /* =========================================================
     Motion (GSAP)
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1.1 });

  /* ---------- Hero intro ---------- */
  const words = $$(".hero-title .word");
  const heroBits = $$(".hero-anim");
  const letters = $$(".big-word span");
  gsap.set(words, { yPercent: 115, rotate: 4 });
  gsap.set(heroBits, { y: 30, autoAlpha: 0 });
  gsap.set(letters, { yPercent: 70, autoAlpha: 0, rotate: () => gsap.utils.random(-12, 12) });
  gsap.set(".phone", { yPercent: 45, rotationX: 28, scale: 0.86, autoAlpha: 0 });
  gsap.set(".arch-left", { x: 170, rotation: 0, scale: 0.7, autoAlpha: 0 });
  gsap.set(".arch-right", { x: -170, rotation: 0, scale: 0.7, autoAlpha: 0 });
  gsap.set(".chip", { scale: 0.5, autoAlpha: 0 });
  gsap.set(".stage-ctrl", { y: 20, autoAlpha: 0 });
  root.classList.add("anim-ready");

  const archTilt = window.innerWidth <= 640 ? 9 : 8;
  gsap.timeline({ delay: 0.15 })
    .to(words, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.07 })
    .to(heroBits, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12 }, "-=0.95")
    .to(letters, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 1.4, stagger: 0.08, ease: "expo.out" }, "-=0.8")
    .to(".phone", { yPercent: 0, rotationX: 0, scale: 1, autoAlpha: 1, duration: 1.6, ease: "expo.out" }, "-=1.2")
    .to(".arch-left", { x: 0, rotation: -archTilt, scale: 1, autoAlpha: 1, duration: 1.5, ease: "expo.out" }, "-=1.0")
    .to(".arch-right", { x: 0, rotation: archTilt, scale: 1, autoAlpha: 1, duration: 1.5, ease: "expo.out" }, "<")
    .to(".chip", { scale: 1, autoAlpha: 1, duration: 0.9, stagger: 0.12, ease: "back.out(2)" }, "-=0.9")
    .to(".stage-ctrl", { y: 0, autoAlpha: 1, duration: 0.8 }, "-=0.7");

  // Cards and chips float gently
  gsap.to(".arch-left .arch-frame", { y: -12, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.4 });
  gsap.to(".arch-right .arch-frame", { y: -12, duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.9 });
  $$(".chip").forEach((el, i) => gsap.to(el, { y: i % 2 ? 10 : -10, duration: 2.6 + i * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.6 + i * 0.3 }));

  // Mouse parallax on desktop
  if (window.matchMedia("(pointer: fine)").matches) {
    const layers = [
      { el: ".big-word", d: 14 }, { el: ".arch-left", d: 34 }, { el: ".arch-right", d: 34 }, { el: ".chip-1", d: 48 }, { el: ".chip-2", d: 44 }, { el: ".chip-3", d: 40 }
    ].map(l => ({ x: gsap.quickTo(l.el, "xPercent", { duration: 1, ease: "power3" }), y: gsap.quickTo(l.el, "yPercent", { duration: 1, ease: "power3" }), d: l.d }));
    const ry = gsap.quickTo(".phone-screen", "rotationY", { duration: 1, ease: "power3" });
    const px = gsap.quickTo(".phone", "xPercent", { duration: 1, ease: "power3" });
    $(".hero").addEventListener("pointermove", e => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach(l => { l.x(nx * l.d * 0.25); l.y(ny * l.d * 0.15); });
      ry(nx * 6); px(nx * 5);
    });
  }

  // Scroll: cards spread out, phone lifts, letters spread
  const heroScroll = { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.8 };
  gsap.to(".hero-copy", { y: -60, autoAlpha: 0.2, ease: "none", scrollTrigger: heroScroll });
  gsap.to(".big-word", { letterSpacing: "0.04em", y: -80, ease: "none", scrollTrigger: heroScroll });
  if (window.innerWidth > 640) gsap.to(".phone", { y: -70, ease: "none", scrollTrigger: heroScroll });
  gsap.to(".arch-left .arch-frame", { xPercent: -28, rotation: -6, ease: "none", scrollTrigger: heroScroll });
  gsap.to(".arch-right .arch-frame", { xPercent: 28, rotation: 6, ease: "none", scrollTrigger: heroScroll });

  /* ---------- Section headings: word-by-word rise ---------- */
  $$(".split-heading").forEach(h => {
    h.innerHTML = h.textContent.trim().split(/\s+/)
      .map(w => `<span style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.1em;margin-bottom:-.1em"><span class="sw">${w}</span></span>`)
      .join(" ");
    gsap.from($$(".sw", h), { yPercent: 110, rotate: 3, duration: 1.1, stagger: 0.05, scrollTrigger: { trigger: h, start: "top 85%" } });
  });
  gsap.utils.toArray(".kicker").forEach(el => {
    gsap.from(el, { y: 16, autoAlpha: 0, duration: 0.9, scrollTrigger: { trigger: el, start: "top 90%" } });
  });

  /* ---------- Generic fade-up ---------- */
  gsap.utils.toArray(".fade-up").forEach(el => {
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 1, scrollTrigger: { trigger: el, start: "top 95%", once: true } });
  });

  /* ---------- Statement: words light up as you scroll ---------- */
  const reveal = $(".reveal-text");
  if (reveal) {
    reveal.innerHTML = reveal.textContent.trim().split(/\s+/).map(w => `<span class="rw">${w}</span>`).join(" ");
    gsap.to($$(".rw", reveal), {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: reveal, start: "top 80%", end: "bottom 45%", scrub: true }
    });
  }

  /* ---------- Services: stacked cards shrink as the next one covers them ---------- */
  const cards = $$(".stack-card");
  cards.forEach((card, i) => {
    gsap.from(card, { y: 60, duration: 1.1, scrollTrigger: { trigger: card, start: "top 95%", once: true } });
    if (i === cards.length - 1) return;
    gsap.to(card, {
      scale: 0.94 - (cards.length - 2 - i) * 0.02, filter: "brightness(0.92)", ease: "none",
      scrollTrigger: { trigger: cards[i + 1], start: "top 90%", end: "top 30%", scrub: true }
    });
  });

  /* ---------- Results: draw the 3-month trend lines ---------- */
  $$(".trend polyline").forEach((line, i) => {
    const len = line.getTotalLength();
    gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, {
      strokeDashoffset: 0, duration: 2.2, delay: i * 0.25, ease: "power2.inOut",
      scrollTrigger: { trigger: ".trend", start: "top 85%" }
    });
  });

  /* ---------- Results ---------- */
  gsap.from(".metric", { y: 50, stagger: 0.12, duration: 1.1, scrollTrigger: { trigger: ".metric-grid", start: "top 90%", once: true } });
  gsap.timeline({ scrollTrigger: { trigger: ".metric-grid", start: "top 75%" } })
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
      scrollTrigger: { trigger: el, start: "top 95%", once: true }
    });
  });

  /* ---------- Client cards rise in, row by row ---------- */
  gsap.from(".w-card", { y: 50, duration: 0.9, stagger: 0.04, scrollTrigger: { trigger: ".work-grid", start: "top 90%", once: true } });

  /* ---------- Marquee: skews with scroll speed ---------- */
  const track = $(".marquee-track");
  const skewTo = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
  ScrollTrigger.create({
    trigger: ".marquee", start: "top bottom", end: "bottom top",
    onUpdate: self => skewTo(gsap.utils.clamp(-10, 10, self.getVelocity() / -250))
  });

  /* ---------- Skills chips pop in ---------- */
  $$(".skill-group").forEach(g => {
    gsap.from($$(".chips li", g), { scale: 0.7, autoAlpha: 0, duration: 0.6, stagger: 0.04, ease: "back.out(2)", scrollTrigger: { trigger: g, start: "top 80%" } });
  });

  /* ---------- Contact card + footer ---------- */
  gsap.from(".contact-card", { y: 80, scale: 0.95, autoAlpha: 0, duration: 1.3, scrollTrigger: { trigger: ".contact-card", start: "top 88%" } });
  gsap.from(".footer-big", { yPercent: 40, autoAlpha: 0, duration: 1.3, scrollTrigger: { trigger: ".footer", start: "top 90%" } });

  // Safety net: reveal anything left hidden (e.g. fast scrolling or page-capture tools)
  let revealTimer;
  const revealAll = () => gsap.set(".fade-up, .w-card, .stack-card, .metric", { autoAlpha: 1, y: 0, clearProps: "transform" });
  window.addEventListener("scroll", () => { clearTimeout(revealTimer); revealTimer = setTimeout(() => {
    $$(".fade-up").forEach(el => { const r = el.getBoundingClientRect(); if (r.top < window.innerHeight && getComputedStyle(el).opacity === "0") gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.6 }); });
  }, 700); }, { passive: true });
  window.addEventListener("load", () => setTimeout(() => ScrollTrigger.refresh(), 300));
  window.addEventListener("beforeprint", revealAll);

  // Recalculate positions once fonts are in
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();

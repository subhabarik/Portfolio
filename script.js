/* =========================================================
   Subha Barik — Portfolio interactions
   Uses GSAP + ScrollTrigger (loaded from cdnjs). If they fail
   to load, or the visitor prefers reduced motion, the page
   still works and every section stays visible.
   ========================================================= */
(function () {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const animate = hasGSAP && !reduceMotion;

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
  const sectionIds = navLinks.map(a => a.getAttribute("href").slice(1));
  const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean);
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

  /* ---------- Contact form ---------- */
  const form = $("#contactForm");
  const note = $("#formNote");
  // Keep the visible email link in sync with the form's data-email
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
        setNote(`That didn't send. Email me directly at ${emailAddr}.`, "err");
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
  const typed = $(".typed");
  if (!animate) {
    root.classList.add("anim-ready");
    if (typed) typed.textContent = typed.dataset.text;
    return;
  }

  /* =========================================================
     Motion (GSAP)
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1.1 });

  /* ---------- Custom cursor + magnetic buttons + tilt (desktop only) ---------- */
  if (finePointer) {
    const dot = $(".cursor-dot");
    const ring = $(".cursor-ring");
    const dx = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3" });
    const dy = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3" });
    const rx = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3" });
    const ry = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3" });
    window.addEventListener("pointermove", e => {
      body.classList.add("cursor-on");
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    }, { passive: true });
    document.addEventListener("pointerleave", () => body.classList.remove("cursor-on"));
    $$("a, button, input, textarea, .tilt, .chips li").forEach(el => {
      el.addEventListener("pointerenter", () => body.classList.add("cursor-hover"));
      el.addEventListener("pointerleave", () => body.classList.remove("cursor-hover"));
    });

    $$(".magnetic").forEach(el => {
      const mx = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      const my = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.25);
        my((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener("pointerleave", () => { mx(0); my(0); });
    });

    $$(".tilt").forEach(el => {
      const tx = gsap.quickTo(el, "rotationY", { duration: 0.8, ease: "power3" });
      const ty = gsap.quickTo(el, "rotationX", { duration: 0.8, ease: "power3" });
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        tx(((e.clientX - r.left) / r.width - 0.5) * 10);
        ty(-((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      el.addEventListener("pointerleave", () => { tx(0); ty(0); });
    });
  }

  /* ---------- Hero intro (the one orchestrated moment) ---------- */
  const words = $$(".hero-title .word");
  const heroBits = $$(".hero-anim");
  const visual = $(".hero-visual");
  const card = $(".search-card");
  const aiLines = $$(".ai-line");
  const sources = $$(".source");
  const result = $(".result");
  const badge = $(".rank-badge");
  const floats = $$(".float-card");
  const fullQuery = typed.dataset.text;

  gsap.set(words, { yPercent: 115, rotate: 4 });
  gsap.set(heroBits, { y: 26, autoAlpha: 0 });
  gsap.set(visual, { autoAlpha: 0 });
  gsap.set(card, { y: 60, rotationX: 18, scale: 0.92, transformOrigin: "50% 100%" });
  gsap.set(aiLines, { scaleX: 0 });
  gsap.set(sources, { scale: 0.6, autoAlpha: 0 });
  gsap.set(result, { y: 14, autoAlpha: 0 });
  gsap.set(badge, { scale: 0, rotate: -40 });
  gsap.set(floats, { scale: 0.6, autoAlpha: 0 });
  root.classList.add("anim-ready");

  const typing = { n: 0 };
  const renderTyping = () => { typed.textContent = fullQuery.slice(0, Math.round(typing.n)); };

  function searchSequence() {
    return gsap.timeline()
      .to(typing, { n: fullQuery.length, duration: fullQuery.length * 0.034, ease: "none", onUpdate: renderTyping })
      .to(aiLines, { scaleX: 1, duration: 0.9, stagger: 0.12, ease: "power3.out" }, "+=0.25")
      .to(sources, { scale: 1, autoAlpha: 1, duration: 0.6, stagger: 0.08, ease: "back.out(2.2)" }, "-=0.45")
      .to(result, { y: 0, autoAlpha: 1, duration: 0.7 }, "-=0.2")
      .to(badge, { scale: 1, rotate: 0, duration: 0.9, ease: "elastic.out(1, 0.5)" }, "-=0.35");
  }

  const intro = gsap.timeline({ delay: 0.15 });
  intro
    .to(words, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.07 })
    .to(heroBits, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.1 }, "-=0.95")
    .to(visual, { autoAlpha: 1, duration: 0.4 }, "-=1.1")
    .to(card, { y: 0, rotationX: 0, scale: 1, duration: 1.4 }, "<")
    .to(floats, { scale: 1, autoAlpha: 1, duration: 0.8, stagger: 0.15, ease: "back.out(2)" }, "-=0.6")
    .add(searchSequence(), "-=0.9")
    .add(() => {
      // Gentle idle loop: clear the demo and run the search again
      const loop = gsap.timeline({ repeat: -1, repeatDelay: 4.5, delay: 4.5 });
      loop
        .to([result, sources], { autoAlpha: 0, duration: 0.4, ease: "power2.in" })
        .to(badge, { scale: 0, duration: 0.3, ease: "power2.in" }, "<")
        .to(aiLines, { scaleX: 0, duration: 0.4, ease: "power2.in", transformOrigin: "100% 50%" }, "<")
        .to(typing, { n: 0, duration: 0.5, ease: "power2.in", onUpdate: renderTyping })
        .set(aiLines, { transformOrigin: "0% 50%" })
        .set(result, { y: 14 })
        .set(sources, { scale: 0.6 })
        .set(badge, { rotate: -40 })
        .add(searchSequence());
    });

  // Floating cards bob independently
  floats.forEach((el, i) => {
    gsap.to(el, { y: i % 2 ? 10 : -10, duration: 2.6 + i * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2 + i * 0.3 });
  });

  // Hero parallax on scroll
  gsap.to(".aurora", { yPercent: 25, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-copy", { y: -60, autoAlpha: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "40% top", end: "bottom top", scrub: true } });
  gsap.to(".hero-visual", { y: -110, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  // Marquee speeds up and skews with scroll velocity
  const track = $(".marquee-track");
  const skewTo = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
  ScrollTrigger.create({
    trigger: ".marquee", start: "top bottom", end: "bottom top",
    onUpdate: self => skewTo(gsap.utils.clamp(-8, 8, self.getVelocity() / -250))
  });

  /* ---------- Section headings: word-by-word rise ---------- */
  $$(".split-heading").forEach(h => {
    h.innerHTML = h.textContent.trim().split(/\s+/)
      .map(w => `<span class="sw-wrap" style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.1em;margin-bottom:-.1em"><span class="sw">${w}</span></span>`)
      .join(" ");
    gsap.from($$(".sw", h), {
      yPercent: 110, rotate: 3, duration: 1.1, stagger: 0.05,
      scrollTrigger: { trigger: h, start: "top 85%" }
    });
  });

  gsap.utils.toArray(".section-note").forEach(el => {
    gsap.from(el, { y: 24, autoAlpha: 0, duration: 1, scrollTrigger: { trigger: el, start: "top 88%" } });
  });

  /* ---------- Pillars ---------- */
  gsap.from(".pillar", {
    y: 80, rotationX: -14, autoAlpha: 0, duration: 1.3, stagger: 0.14, transformOrigin: "50% 0%",
    scrollTrigger: { trigger: ".pillar-grid", start: "top 82%" }
  });
  $$(".pillar").forEach(p => {
    gsap.from($$("li", p), { x: -16, autoAlpha: 0, duration: 0.7, stagger: 0.07, scrollTrigger: { trigger: p, start: "top 70%" } });
  });

  /* ---------- Results ---------- */
  const resultsTl = gsap.timeline({ scrollTrigger: { trigger: ".gsc-panel", start: "top 78%" } });
  resultsTl
    .from(".gsc-panel", { y: 60, autoAlpha: 0, scale: 0.97, duration: 1.2 })
    .from(".metric", { y: 30, autoAlpha: 0, stagger: 0.12, duration: 0.9 }, "-=0.8")
    .from(".bar.prev", { scaleY: 0, duration: 0.9, stagger: 0.1, ease: "power3.out" }, "-=0.5")
    .from(".bar.now", { scaleY: 0, duration: 1.4, stagger: 0.12, ease: "elastic.out(1, 0.6)" }, "-=0.6")
    .from(".pos-dot.now", { left: "16.4%", duration: 1.4, ease: "power3.inOut" }, "<")
    .from(".pos-seg", { scaleX: 0, duration: 1.4, ease: "power3.inOut" }, "<");

  $$(".count").forEach(el => {
    const to = parseFloat(el.dataset.to);
    const from = el.dataset.from ? parseFloat(el.dataset.from) : 0;
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const obj = { v: from };
    el.textContent = from.toFixed(decimals);
    gsap.to(obj, {
      v: to, duration: 2, ease: "power2.out",
      onUpdate: () => { el.textContent = obj.v.toFixed(decimals); },
      scrollTrigger: { trigger: el, start: "top 85%" }
    });
  });

  gsap.from(".change-list li", { x: 30, autoAlpha: 0, stagger: 0.12, duration: 0.9, scrollTrigger: { trigger: ".change-list", start: "top 80%" } });

  /* ---------- Timeline: fill line on scroll, light up dots ---------- */
  gsap.to(".timeline-fill", {
    scaleY: 1, ease: "none",
    scrollTrigger: { trigger: ".timeline", start: "top 65%", end: "bottom 60%", scrub: 0.6 }
  });
  $$(".t-item").forEach(item => {
    gsap.from(item, { x: 40, autoAlpha: 0, duration: 1, scrollTrigger: { trigger: item, start: "top 85%" } });
    ScrollTrigger.create({ trigger: item, start: "top 62%", onEnter: () => item.classList.add("lit"), onLeaveBack: () => item.classList.remove("lit") });
  });

  /* ---------- Skills ---------- */
  $$(".skill-group").forEach((g, i) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: g, start: "top 85%" } });
    tl.from(g, { y: 40, autoAlpha: 0, duration: 1, delay: (i % 3) * 0.08 })
      .from($$(".chips li", g), { scale: 0.7, autoAlpha: 0, duration: 0.6, stagger: 0.04, ease: "back.out(2)" }, "-=0.6");
  });

  /* ---------- Process: draw the connecting line, then steps ---------- */
  const steps = $(".steps");
  const stepsTl = gsap.timeline({ scrollTrigger: { trigger: steps, start: "top 80%" } });
  stepsTl
    .fromTo(steps, { "--draw": 0 }, { "--draw": 1, duration: 1.6, ease: "power2.inOut" })
    .from(".step", { y: 30, autoAlpha: 0, stagger: 0.2, duration: 0.9 }, 0.1)
    .from(".step-num", { scale: 0.4, rotate: -30, stagger: 0.2, duration: 1, ease: "elastic.out(1, 0.55)" }, 0.1);

  /* ---------- Clients ---------- */
  gsap.from(".clients-layout", { y: 50, autoAlpha: 0, duration: 1.1, scrollTrigger: { trigger: ".clients-layout", start: "top 85%" } });
  gsap.from(".client-list li", { y: 16, autoAlpha: 0, stagger: 0.06, duration: 0.7, scrollTrigger: { trigger: ".client-list", start: "top 85%" } });
  gsap.from(".markets li", { scale: 0.6, autoAlpha: 0, stagger: 0.06, duration: 0.7, ease: "back.out(2.4)", scrollTrigger: { trigger: ".markets", start: "top 92%" } });

  /* ---------- Contact ---------- */
  gsap.from(".contact-card", { y: 70, scale: 0.96, autoAlpha: 0, duration: 1.3, scrollTrigger: { trigger: ".contact-card", start: "top 85%" } });
  gsap.from(".contact-form .field, .contact-form .btn", { y: 20, autoAlpha: 0, stagger: 0.08, duration: 0.8, scrollTrigger: { trigger: ".contact-form", start: "top 85%" } });

  // Recalculate positions once fonts are in
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();

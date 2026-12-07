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
  gsap.set(words, { yPercent: 115, rotate: 4 });
  gsap.set(heroBits, { y: 30, autoAlpha: 0 });
  root.classList.add("anim-ready");

  gsap.timeline({ delay: 0.15 })
    .to(words, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.07 })
    .to(heroBits, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12 }, "-=0.9");

  // Hero text drifts up and fades as you scroll away
  gsap.to(".hero-copy", { y: -80, autoAlpha: 0.3, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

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
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 1, scrollTrigger: { trigger: el, start: "top 88%" } });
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
    gsap.from(card, { y: 80, autoAlpha: 0, duration: 1.1, scrollTrigger: { trigger: card, start: "top 92%" } });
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
  gsap.from(".metric", { y: 60, autoAlpha: 0, stagger: 0.12, duration: 1.1, scrollTrigger: { trigger: ".metric-grid", start: "top 85%" } });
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
    el.textContent = from.toFixed(decimals);
    gsap.to(obj, {
      v: to, duration: 2, ease: "power2.out",
      onUpdate: () => { el.textContent = obj.v.toFixed(decimals); },
      scrollTrigger: { trigger: el, start: "top 85%" }
    });
  });

  /* ---------- Client cards rise in, row by row ---------- */
  gsap.from(".w-card", { y: 50, autoAlpha: 0, duration: 0.9, stagger: 0.05, scrollTrigger: { trigger: ".work-grid", start: "top 85%" } });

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

  // Recalculate positions once fonts are in
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();

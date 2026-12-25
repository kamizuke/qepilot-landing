/* Evidran · comportamiento compartido de las páginas de plataforma */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Secuencias animadas [data-seqgroup]
  var groups = document.querySelectorAll("[data-seqgroup]");
  function playGroup(g) {
    var seqEls = Array.prototype.slice.call(g.querySelectorAll(".seq"));
    seqEls.sort(function (a, b) { return (+a.dataset.seq) - (+b.dataset.seq); });
    var step = +g.dataset.seqstep || 650;
    var start = +g.dataset.seqstart || 400;
    seqEls.forEach(function (el, i) {
      setTimeout(function () { el.classList.add("show"); }, start + i * step);
    });
  }
  if (reduce || !("IntersectionObserver" in window)) {
    groups.forEach(function (g) {
      g.querySelectorAll(".seq").forEach(function (el) { el.classList.add("show"); });
    });
  } else {
    var ioSeq = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { playGroup(en.target); ioSeq.unobserve(en.target); }
      });
    }, { threshold: 0.3 });
    groups.forEach(function (g) { ioSeq.observe(g); });
  }

  // Reveal al hacer scroll
  if (!reduce && "IntersectionObserver" in window) {
    var sel = [".center-head", ".feat-row", ".xlink", ".mock", ".final .wrap > *"];
    var revealEls = [];
    sel.forEach(function (s) {
      document.querySelectorAll(s).forEach(function (el) {
        if (revealEls.indexOf(el) === -1) revealEls.push(el);
      });
    });
    revealEls.forEach(function (el) {
      el.classList.add("reveal");
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) {
        return c.classList.contains("reveal");
      });
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.transitionDelay = Math.min(idx * 0.07, 0.42) + "s";
    });
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        ro.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { ro.observe(el); });
  }

  // Sombra de la barra
  var navEl = document.querySelector("nav");
  if (navEl) {
    var onScroll = function () { navEl.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Desplegables (clic; hover por CSS en escritorio)
  var navItems = Array.prototype.slice.call(document.querySelectorAll(".nav-item"));
  function cerrarDrops() {
    navItems.forEach(function (it) {
      it.classList.remove("open");
      var b = it.querySelector(".nav-drop-btn");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  navItems.forEach(function (it) {
    var btn = it.querySelector(".nav-drop-btn");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var estaba = it.classList.contains("open");
      cerrarDrops();
      if (!estaba) {
        it.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".nav-item")) cerrarDrops();
  });

  // Menú móvil
  var navBurger = document.getElementById("navBurger");
  if (navEl && navBurger) {
    var closeMenu = function () {
      navEl.classList.remove("nav-open");
      navBurger.setAttribute("aria-expanded", "false");
      cerrarDrops();
    };
    navBurger.addEventListener("click", function () {
      var open = navEl.classList.toggle("nav-open");
      navBurger.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) cerrarDrops();
    });
    Array.prototype.forEach.call(navEl.querySelectorAll(".nav-links a"), function (a) {
      a.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    window.addEventListener("resize", function () { if (window.innerWidth > 980) closeMenu(); });
  }

  // Analítica y píxel de Meta: alta self-service
  Array.prototype.forEach.call(document.querySelectorAll('a[href^="https://app.evidran.com/?alta"]'), function (link) {
    link.addEventListener("click", function (event) {
      var ga = typeof window.gtag === "function";
      var meta = typeof window.fbq === "function";
      if (!ga && !meta) return;
      event.preventDefault();
      var href = link.href;
      var etiqueta = link.textContent.trim() || "Prueba gratis";
      var navegado = false;
      var ir = function () {
        if (navegado) return;
        navegado = true;
        window.location.href = href;
      };
      if (meta) window.fbq("track", "Lead", { content_name: etiqueta, content_category: "signup" });
      if (ga) {
        window.gtag("event", "generate_lead", {
          event_category: "lead",
          event_label: etiqueta,
          method: "signup",
          event_callback: ir
        });
      }
      window.setTimeout(ir, ga ? 700 : 400);
    });
  });

  // Analítica y píxel de Meta: petición de demo
  Array.prototype.forEach.call(document.querySelectorAll('a[href^="mailto:demo@evidran.com"]'), function (link) {
    link.addEventListener("click", function () {
      var etiqueta = link.textContent.trim() || "Pide una demo";
      if (typeof window.fbq === "function") window.fbq("track", "Contact", { content_name: etiqueta });
      if (typeof window.gtag !== "function") return;
      window.gtag("event", "demo_request", {
        event_category: "lead",
        event_label: etiqueta,
        method: "email"
      });
    });
  });

  // Vídeos con versión vertical: en móvil se carga esa (se decide una vez, al abrir la página)
  if (window.matchMedia && window.matchMedia("(max-width: 640px)").matches) {
    Array.prototype.forEach.call(document.querySelectorAll("video[data-movil]"), function (v) {
      var base = v.getAttribute("data-movil");
      v.width = 1080;
      v.height = 1920;
      v.poster = base + "-poster.jpg";
      v.src = base + ".mp4";
      v.parentNode.classList.add("vertical");
    });
  }

  // Capturas reales: ampliar en una ventana (Escape o clic fuera la cierran)
  var capturas = document.querySelectorAll("[data-captura]");
  if (capturas.length && window.HTMLDialogElement) {
    var dlg = document.createElement("dialog");
    dlg.className = "captura-dlg";
    dlg.setAttribute("aria-label", "Captura de Evidran ampliada");
    dlg.innerHTML = '<button type="button">Cerrar ×</button><img alt="">';
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || e.target.tagName === "BUTTON") dlg.close();
    });
    Array.prototype.forEach.call(capturas, function (b) {
      b.addEventListener("click", function () {
        var grande = dlg.querySelector("img");
        grande.src = b.getAttribute("data-captura");
        grande.alt = b.querySelector("img").alt;
        dlg.showModal();
      });
    });
  }
})();

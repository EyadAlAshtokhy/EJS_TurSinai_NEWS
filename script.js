/* ============================================================
   نبض المدرسة — سكربت الموقع
   بيقرا البيانات من data.js ويرسم صفحات الموقع
   ============================================================ */
(function () {
  "use strict";

  var DATA = window.SITE_DATA || {};
  var NEWS = Array.isArray(DATA.news) ? DATA.news : [];
  var ARCHIVE = Array.isArray(DATA.archive) ? DATA.archive : [];
  var BULLETINS = Array.isArray(DATA.bulletins) ? DATA.bulletins : [];
  var SUPERVISORS = Array.isArray(DATA.supervisors) ? DATA.supervisors : [];

  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- أدوات مساعدة ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeImage(path) {
    if (typeof path !== "string" || path.indexOf("..") !== -1) return "";
    return /^images\/[\w.\/-]+\.(jpe?g|png|webp|avif)$/i.test(path) ? path : "";
  }

  function safeVideo(path) {
    if (typeof path !== "string" || path.indexOf("..") !== -1) return "";
    return /^videos\/[\w.\/-]+\.mp4$/i.test(path) ? path : "";
  }

  function imagesOf(item) {
    if (!item || !Array.isArray(item.images)) return [];
    return item.images.map(safeImage).filter(Boolean);
  }

  function initialOf(name) {
    var clean = String(name || "").replace(/^أ\.\s*/, "").trim();
    return clean ? clean.charAt(0) : "•";
  }

  /* ---------- التواريخ ---------- */
  function parseDate(item) {
    var match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(item && item.dateISO || ""));
    if (!match) return null;
    return { y: Number(match[1]), m: match[2] ? Number(match[2]) : null, d: match[3] ? Number(match[3]) : null };
  }

  function dateLabel(item) {
    var p = parseDate(item);
    if (!p) return (item && item.date) || "";
    if (p.m && p.d) return p.d + " " + MONTHS[p.m - 1] + " " + p.y;
    if (p.m) return MONTHS[p.m - 1] + " " + p.y;
    return String(p.y);
  }

  function dateTimeAttr(item) {
    return item && item.dateISO ? ' datetime="' + esc(item.dateISO) + '"' : "";
  }

  function countLabel(n) {
    if (n === 0) return "مفيش أخبار";
    if (n === 1) return "خبر واحد";
    if (n === 2) return "خبرين";
    if (n <= 10) return n + " أخبار";
    return n + " خبرًا";
  }

  /* ---------- سلايدر الصور ---------- */
  function sliderHTML(images, title, alt) {
    if (!images.length) {
      return '<div class="media-empty"><span>نبض المدرسة</span></div>';
    }
    if (images.length === 1) {
      return (
        '<div class="slider">' +
          '<img src="' + esc(images[0]) + '" alt="' + esc(alt || title) + '">' +
        "</div>"
      );
    }
    var dots = images.map(function (_, index) {
      return '<button type="button" class="' + (index === 0 ? "is-active" : "") + '" data-slide="' + index +
        '" aria-label="الصورة ' + (index + 1) + ' من ' + images.length + '"></button>';
    }).join("");

    return (
      '<div class="slider" data-slider data-images="' + encodeURIComponent(JSON.stringify(images)) +
        '" role="group" aria-roledescription="معرض صور" aria-label="' + esc(title || "صور الخبر") + '">' +
        '<img class="slider-img" src="' + esc(images[0]) + '" alt="' + esc(alt || title) + '">' +
        '<button type="button" class="slider-btn prev" aria-label="الصورة السابقة">›</button>' +
        '<button type="button" class="slider-btn next" aria-label="الصورة التالية">‹</button>' +
        '<div class="slider-dots">' + dots + "</div>" +
      "</div>"
    );
  }

  function initSliders(root) {
    $all("[data-slider]", root).forEach(function (slider) {
      if (slider.dataset.ready === "1") return;
      slider.dataset.ready = "1";

      var images;
      try {
        images = JSON.parse(decodeURIComponent(slider.dataset.images));
      } catch (err) {
        return;
      }
      if (!Array.isArray(images) || images.length < 2) return;

      var img = $(".slider-img", slider);
      var dots = $all(".slider-dots button", slider);
      var index = 0;
      var timer = null;

      function show(next) {
        index = (next + images.length) % images.length;
        img.classList.add("is-fading");
        var target = images[index];
        var preload = new Image();
        preload.onload = preload.onerror = function () {
          img.src = target;
          img.classList.remove("is-fading");
        };
        preload.src = target;
        dots.forEach(function (dot, i) {
          dot.classList.toggle("is-active", i === index);
          dot.setAttribute("aria-current", i === index ? "true" : "false");
        });
      }

      function play() {
        if (reduceMotion) return;
        stop();
        timer = window.setInterval(function () { show(index + 1); }, 5000);
      }
      function stop() {
        if (timer) { window.clearInterval(timer); timer = null; }
      }

      var prev = $(".prev", slider);
      var next = $(".next", slider);
      if (prev) prev.addEventListener("click", function () { show(index - 1); play(); });
      if (next) next.addEventListener("click", function () { show(index + 1); play(); });
      dots.forEach(function (dot) {
        dot.addEventListener("click", function () { show(Number(dot.dataset.slide)); play(); });
      });

      slider.addEventListener("mouseenter", stop);
      slider.addEventListener("mouseleave", play);
      slider.addEventListener("focusin", stop);
      slider.addEventListener("focusout", play);
      slider.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft") { show(index + 1); play(); }
        if (event.key === "ArrowRight") { show(index - 1); play(); }
      });

      /* السحب على الموبايل */
      var startX = null;
      slider.addEventListener("pointerdown", function (event) {
        startX = event.clientX;
        stop();
      });
      slider.addEventListener("pointerup", function (event) {
        if (startX === null) return;
        var delta = event.clientX - startX;
        startX = null;
        if (Math.abs(delta) > 40) show(delta > 0 ? index - 1 : index + 1);
        play();
      });
      slider.addEventListener("pointercancel", function () { startX = null; play(); });

      play();
    });
  }

  /* ---------- بناء كروت الأخبار ---------- */
  function mediaHTML(item) {
    var video = safeVideo(item.video);
    if (video) {
      var poster = safeImage(item.poster);
      return (
        '<div class="video-frame">' +
          '<video controls playsinline preload="metadata"' + (poster ? ' poster="' + esc(poster) + '"' : "") + ">" +
            '<source src="' + esc(video) + '" type="video/mp4">' +
            "متصفحك لا يدعم تشغيل الفيديو." +
          "</video>" +
        "</div>"
      );
    }
    return sliderHTML(imagesOf(item), item.title, item.alt);
  }

  function posterHTML(item) {
    var poster = safeImage(item.poster) || imagesOf(item)[0] || "";
    if (!poster) return '<div class="media-empty"><span>نبض المدرسة</span></div>';
    var badge = safeVideo(item.video) ? '<span class="play-badge">▶ فيديو</span>' : "";
    return '<img src="' + esc(poster) + '" alt="' + esc(item.alt || item.title) + '" fetchpriority="high">' + badge;
  }

  function metaHTML(item, chipClass) {
    var chip = item.category
      ? '<span class="chip ' + (chipClass || "") + '">' + esc(item.category) + "</span>"
      : "";
    var date = item.dateISO || item.date
      ? "<time" + dateTimeAttr(item) + ">" + esc(dateLabel(item)) + "</time>"
      : "";
    return '<div class="story-meta">' + chip + date + "</div>";
  }

  function shareHTML() {
    return (
      '<div class="share">' +
        '<span class="share-label">شارك الخبر</span>' +
        '<button class="share-btn" type="button" data-share="wa">واتساب</button>' +
        '<button class="share-btn" type="button" data-share="fb">فيسبوك</button>' +
        '<button class="share-btn" type="button" data-share="copy">نسخ الرابط</button>' +
      "</div>"
    );
  }

  function storyHTML(item, options) {
    var opts = options || {};
    var classes = "story reveal" + (opts.feature ? " story--feature" : "");
    var body =
      '<div class="story-body">' +
        metaHTML(item, opts.chipClass) +
        "<h3>" + esc(item.title || "خبر جديد") + "</h3>" +
        "<p>" + esc(item.description || "") + "</p>" +
        (opts.share ? shareHTML() : "") +
      "</div>";

    var noteParas = Array.isArray(item.note) ? item.note : (item.note ? [item.note] : []);
    var note = noteParas.length
      ? '<div class="story-note">' + noteParas.map(function (par) {
          return "<p>" + esc(par) + "</p>";
        }).join("") + "</div>"
      : "";
    if (note) classes += " story--has-note";

    return (
      '<article class="' + classes + '">' +
        '<div class="story-media">' + mediaHTML(item) + "</div>" +
        note +
        body +
      "</article>"
    );
  }

  /* ---------- رسم الصفحات ---------- */
  function renderHero() {
    var host = $("[data-hero-card]");
    if (!host) return;
    var item = NEWS[0] || ARCHIVE[0];
    if (!item) {
      host.innerHTML = '<div class="hero-fallback">لسه مفيش أخبار منشورة.</div>';
      return;
    }
    host.setAttribute("href", "news.html");
    host.setAttribute("aria-label", item.title || "آخر خبر");
    var cta = safeVideo(item.video) ? "شاهد الفيديو" : "اقرأ الخبر";
    host.innerHTML =
      posterHTML(item) +
      '<div class="hero-card-body">' +
        '<p class="hero-card-cta">' + esc(cta) + ' <span aria-hidden="true">←</span></p>' +
        (item.dateISO || item.date ? "<time" + dateTimeAttr(item) + ">" + esc(dateLabel(item)) + "</time>" : "") +
      "</div>";
  }

  function renderNewsList() {
    var host = $("[data-news-list]");
    if (!host) return;
    var count = $("[data-news-count]");
    if (count) count.textContent = countLabel(NEWS.length);

    if (!NEWS.length) {
      host.innerHTML =
        '<div class="empty">' +
          '<div class="empty-icon">' + icon("news") + "</div>" +
          "<h3>لسه مفيش أخبار جديدة</h3>" +
          "<p>أول ما يوصل خبر جديد هتلاقيه هنا. وفي انتظار كده تقدر تتصفح الأرشيف.</p>" +
          '<a class="btn btn--primary" href="archive.html">الأرشيف الإعلامي</a>' +
        "</div>";
      return;
    }
    host.innerHTML = NEWS.map(function (item) {
      return storyHTML(item, { feature: true, chipClass: "chip--accent", share: true });
    }).join("");
  }

  function renderArchiveList() {
    var host = $("[data-archive-list]");
    if (!host) return;

    var count = $("[data-archive-count]");
    var filters = $("[data-archive-filters]");

    if (!ARCHIVE.length) {
      if (count) count.textContent = "";
      if (filters) filters.innerHTML = "";
      host.innerHTML =
        '<div class="empty">' +
          '<div class="empty-icon">' + icon("archive") + "</div>" +
          "<h3>الأرشيف فاضي حاليًا</h3>" +
          "<p>كل خبر جديد بيتنقل هنا بعد ما ينزل من صفحة الأخبار.</p>" +
        "</div>";
      return;
    }

    var categories = [];
    ARCHIVE.forEach(function (item) {
      if (item.category && categories.indexOf(item.category) === -1) categories.push(item.category);
    });

    var active = "all";

    function draw() {
      var items = ARCHIVE.filter(function (item) {
        return active === "all" || item.category === active;
      });

      host.innerHTML = items.length
        ? items.map(function (item) { return storyHTML(item, { share: true }); }).join("")
        : '<div class="empty"><div class="empty-icon">' + icon("archive") + "</div><h3>مفيش أخبار في التصنيف ده</h3><p>جرّب تصنيف تاني.</p></div>";

      if (count) count.textContent = countLabel(items.length);

      initSliders(host);
      initReveal(host);
      $all("[data-filter]", filters || document).forEach(function (button) {
        button.setAttribute("aria-pressed", button.dataset.filter === active ? "true" : "false");
      });
    }

    if (filters) {
      if (categories.length > 1) {
        filters.hidden = false;
        filters.innerHTML =
          '<button class="filter-btn" type="button" data-filter="all" aria-pressed="true">الكل</button>' +
          categories.map(function (cat) {
            return '<button class="filter-btn" type="button" data-filter="' + esc(cat) + '" aria-pressed="false">' + esc(cat) + "</button>";
          }).join("");
        $all("[data-filter]", filters).forEach(function (button) {
          button.addEventListener("click", function () {
            active = button.dataset.filter;
            draw();
          });
        });
      } else {
        filters.hidden = true;
        filters.innerHTML = "";
      }
    }

    draw();
  }

  function renderArchivePreview() {
    var host = $("[data-archive-preview]");
    if (!host) return;
    var newsTitles = NEWS.map(function (n) { return n.title; });
    var items = ARCHIVE.filter(function (a) { return newsTitles.indexOf(a.title) === -1; }).slice(0, 3);
    if (!items.length) { host.innerHTML = ""; return; }
    host.innerHTML = items.map(function (item) {
      return storyHTML(item, {});
    }).join("");
    initSliders(host);
  }

  function renderBulletins() {
    var host = $("[data-bulletins-list]");
    if (!host) return;
    if (!BULLETINS.length) {
      host.innerHTML =
        '<div class="empty">' +
          '<div class="empty-icon">' + icon("play") + "</div>" +
          "<h3>ركن النشرات المصورة لسه فاضي</h3>" +
          "<p>أول نشرة من إنتاج اللجنة هتظهر هنا أول ما تترفع. لحد ساعتها، أحدث فيديو بتاعنا موجود في ركن الأخبار.</p>" +
          '<a class="btn btn--primary" href="news.html">شوف آخر الأخبار</a>' +
        "</div>";
      return;
    }
    host.innerHTML = BULLETINS.map(function (item) {
      var video = safeVideo(item.video);
      var media = video
        ? '<div class="video-frame"><video controls playsinline preload="metadata"' +
          (safeImage(item.poster) ? ' poster="' + esc(safeImage(item.poster)) + '"' : "") +
          "><source src=\"" + esc(video) + '" type="video/mp4">متصفحك لا يدعم تشغيل الفيديو.</video></div>'
        : '<div class="media-empty"><span>نشرة نبض المدرسة</span></div>';
      return (
        '<article class="story reveal">' +
          '<div class="story-media">' + media + "</div>" +
          '<div class="story-body">' +
            metaHTML({ category: "نشرة", dateISO: item.dateISO, date: item.date }) +
            "<h3>" + esc(item.title || "نشرة جديدة") + "</h3>" +
            "<p>" + esc(item.presenter || "فريق اللجنة الإعلامية") + "</p>" +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function renderSupervisors() {
    $all("[data-supervisors]").forEach(function (host) {
      if (!SUPERVISORS.length) return;
      host.innerHTML = SUPERVISORS.map(function (person) {
        return (
          '<div class="sup reveal' + (person.lead ? " sup--lead" : "") + '">' +
            (person.tag ? '<span class="sup-badge">' + esc(person.tag) + "</span>" : "") +
            '<div class="avatar" aria-hidden="true">' + esc(initialOf(person.name)) + "</div>" +
            "<h3>" + esc(person.name) + "</h3>" +
            "<p>" + esc(person.role || "") + "</p>" +
          "</div>"
        );
      }).join("");
    });
  }

  function renderHashtags() {
    var tags = Array.isArray(DATA.hashtags) ? DATA.hashtags : [];
    $all("[data-hashtags]").forEach(function (host) {
      host.innerHTML = tags.map(function (tag) { return "<span>" + esc(tag) + "</span>"; }).join("");
    });
  }

  function renderUpdated() {
    var all = NEWS.concat(ARCHIVE).filter(function (item) { return parseDate(item); });
    if (!all.length) return;
    all.sort(function (a, b) {
      return String(b.dateISO).localeCompare(String(a.dateISO));
    });
    var newest = all[0];
    $all("[data-updated]").forEach(function (host) {
      host.innerHTML = 'آخر تحديث: <time datetime="' + esc(newest.dateISO) + '">' + esc(dateLabel(newest)) + "</time>";
    });
  }

  function renderYear() {
    $all("[data-year]").forEach(function (host) {
      host.textContent = String(new Date().getFullYear());
    });
  }

  /* ---------- مشاركة ---------- */
  function copyLink(button, text) {
    var done = function () {
      var original = button.textContent;
      button.textContent = "تم النسخ ✓";
      button.classList.add("is-done");
      window.setTimeout(function () {
        button.textContent = original;
        button.classList.remove("is-done");
      }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); done(); } catch (err) { /* ignore */ }
    document.body.removeChild(area);
  }

  function initShare() {
    document.addEventListener("click", function (event) {
      var button = event.target.closest ? event.target.closest("[data-share]") : null;
      if (!button) return;
      var story = button.closest(".story");
      var heading = story ? story.querySelector("h3") : null;
      var title = heading ? heading.textContent : document.title;
      var url = window.location.href.split("#")[0];
      var kind = button.dataset.share;

      if (kind === "wa") {
        window.open("https://wa.me/?text=" + encodeURIComponent(title + " — " + url), "_blank", "noopener");
      } else if (kind === "fb") {
        window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url), "_blank", "noopener");
      } else if (kind === "copy") {
        copyLink(button, url);
      }
    });
  }

  /* ---------- أيقونات ---------- */
  function icon(name) {
    var paths = {
      news: '<path d="M4 5h11a2 2 0 0 1 2 2v11a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5Z"/><path d="M8 9h6M8 12.5h6M8 16h4"/>',
      play: '<circle cx="12" cy="12" r="9"/><path d="M10.5 9.2v5.6l4.6-2.8-4.6-2.8Z"/>',
      archive: '<path d="M4 8h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z"/><path d="M3 5h18v3H3zM9.5 12h5"/>',
      users: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 7.2a2.8 2.8 0 0 1 0 5.4M17.5 19a4.6 4.6 0 0 0-2.2-3.9"/>'
    };
    return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || "") + "</svg>";
  }

  /* ---------- حركة الظهور ---------- */
  function initReveal(root) {
    var nodes = $all(".reveal", root);
    if (!nodes.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("is-in"); });
      return;
    }

    var viewport = window.innerHeight || 800;
    var pending = [];

    nodes.forEach(function (node) {
      if (node.classList.contains("is-in")) return;
      var box = node.getBoundingClientRect();
      if (box.top < viewport - 40) {
        node.classList.add("is-in");
      } else {
        node.classList.add("reveal--pending");
        pending.push(node);
      }
    });

    if (!pending.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        entry.target.classList.remove("reveal--pending");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -40px 0px", threshold: 0 });

    pending.forEach(function (node) { observer.observe(node); });
  }

  /* ---------- قائمة الموبايل ---------- */
  function initNav() {
    var toggle = $(".nav-toggle");
    var nav = $("#nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $all("a", nav).forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- الشريط المتحرك ---------- */
  function renderTicker() {
    var host = $("[data-ticker]");
    if (!host) return;
    var items = Array.isArray(DATA.ticker) ? DATA.ticker : [];
    if (items.length < 2) { host.hidden = true; return; }

    var track = items.map(function (it, i) {
      return '<a class="ticker-item' + (i === 0 ? " is-active" : "") + '" href="' + esc(it.href || "#") + '">' +
        '<span class="ticker-label">' + esc(it.label || "") + "</span>" +
        '<span class="ticker-text">' + esc(it.text || "") + "</span>" +
        '<span class="ticker-go" aria-hidden="true">←</span>' +
      "</a>";
    }).join("");

    var dots = items.map(function (it, i) {
      return '<button class="ticker-dot" type="button" aria-label="' + esc(it.label || "") +
        '" aria-current="' + (i === 0 ? "true" : "false") + '" data-tickdot="' + i + '"></button>';
    }).join("");

    host.innerHTML =
      '<div class="container">' +
        '<div class="ticker-track">' + track + "</div>" +
        '<div class="ticker-dots">' + dots + "</div>" +
      "</div>" +
      '<div class="ticker-line"><i></i></div>';
    host.hidden = false;

    var nodes = $all(".ticker-item", host);
    var buttons = $all(".ticker-dot", host);
    var bar = $(".ticker-line i", host);
    var idx = 0, timer = null, paused = false;
    var DELAY = 5200;

    function paint(i) {
      idx = ((i % nodes.length) + nodes.length) % nodes.length;
      nodes.forEach(function (n, k) {
        n.classList.toggle("is-active", k === idx);
        n.setAttribute("aria-hidden", k === idx ? "false" : "true");
      });
      buttons.forEach(function (b, k) {
        b.setAttribute("aria-current", k === idx ? "true" : "false");
      });
      if (bar) {
        bar.style.transition = "none";
        bar.style.width = "0%";
        if (!reduceMotion) {
          void bar.offsetWidth;
          bar.style.transition = "width " + DELAY + "ms linear";
          bar.style.width = "100%";
        }
      }
    }

    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
    function start() {
      stop();
      if (reduceMotion) return;
      timer = window.setInterval(function () { if (!paused) paint(idx + 1); }, DELAY);
    }

    host.addEventListener("mouseenter", function () { paused = true; });
    host.addEventListener("mouseleave", function () { paused = false; });
    host.addEventListener("focusin", function () { paused = true; });
    host.addEventListener("focusout", function () { paused = false; });
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        paint(Number(b.getAttribute("data-tickdot")));
        start();
      });
    });

    paint(0);
    start();
  }

  /* ---------- الركن الأكاديمي ---------- */
  function renderAcademic() {
    var acad = DATA.academic || {};
    var grades = Array.isArray(acad.grades) ? acad.grades : [];

    var intro = $("[data-academic-intro]");
    if (intro && acad.intro) intro.textContent = acad.intro;

    var grid = $("[data-academic-grades]");
    if (grid && grades.length) {
      grid.innerHTML = grades.map(function (g) {
        var subjects = (g.subjects || []).map(function (sub) {
          var latin = /^[A-Za-z0-9 ()]+$/.test(sub);
          return "<li" + (latin ? ' class="latin"' : "") + ">" + esc(sub) + "</li>";
        }).join("");
        var extra = Array.isArray(g.extra) && g.extra.length
          ? '<div class="grade-extra">' + g.extra.map(function (x) {
              return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.label) + "</a>";
            }).join("") + "</div>"
          : "";
        return '<article class="grade reveal' + (g.highlight ? " grade--hot" : "") + '">' +
          '<span class="grade-stage">' + esc(g.stage || "") + "</span>" +
          "<h3>" + esc(g.label) + "</h3>" +
          '<ul class="grade-subjects">' + subjects + "</ul>" +
          extra +
          '<a class="btn btn--outline" href="' + esc(g.url) + '" target="_blank" rel="noopener">كتب الصف كاملة ←</a>' +
        "</article>";
      }).join("");
    }

    var exams = $("[data-academic-exams]");
    if (exams && acad.exams) {
      exams.innerHTML =
        "<div><h2>" + esc(acad.exams.title) + "</h2><p>" + esc(acad.exams.desc) + "</p></div>" +
        '<div class="exam-links">' + (acad.exams.links || []).map(function (l) {
          return '<a class="exam-link" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
            "<b>" + esc(l.label) + "</b>" +
            (l.meta ? "<small>" + esc(l.meta) + "</small>" : "") +
          "</a>";
        }).join("") + "</div>";
    }

    var sources = $("[data-academic-sources]");
    if (sources) {
      sources.innerHTML = (acad.sources || []).map(function (src) {
        return '<a class="source reveal" href="' + esc(src.url) + '" target="_blank" rel="noopener">' +
          '<span class="source-tag' + (src.tag === "رسمي" ? " source-tag--official" : "") + '">' +
            esc(src.tag || "مصدر") + "</span>" +
          "<h3>" + esc(src.title) + "</h3>" +
          "<p>" + esc(src.desc) + "</p>" +
        "</a>";
      }).join("");
    }

    var note = $("[data-academic-note]");
    if (note && acad.note) note.textContent = acad.note;

    var teaser = $("[data-academic-teaser]");
    if (teaser) {
      teaser.innerHTML =
        '<div class="acad-stat"><b>' + grades.length + "</b><span>صفوف من أولى ابتدائي لتالتة إعدادي</span></div>" +
        '<div class="acad-stat"><b>186</b><span>نموذج استرشادي لتالتة إعدادي</span></div>' +
        '<div class="acad-stat"><b>' + (acad.sources || []).length + "</b><span>مصادر مذاكرة موثوقة</span></div>";
    }
  }

  /* ---------- حركة مرتبطة بالتمرير ---------- */
  function initMotion() {
    var parallax = $all("[data-parallax]");
    var swaps = $all("[data-swap]");
    if (reduceMotion || (!parallax.length && !swaps.length)) return;

    var ticking = false;

    function update() {
      ticking = false;
      var vh = window.innerHeight || 800;

      parallax.forEach(function (el) {
        var box = el.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        var p = (box.top + box.height / 2 - vh / 2) / vh;
        el.style.setProperty("--py", (p * -26).toFixed(2) + "px");
      });

      swaps.forEach(function (el) {
        var box = el.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        var p = Math.max(-1, Math.min(1, (box.top + box.height / 2 - vh / 2) / vh));
        $all(".swap-media, .swap-text", el).forEach(function (part) {
          part.style.setProperty("--sy", (p * -34).toFixed(2) + "px");
        });
      });
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ---------- تهنئة العام الجديد ---------- */
  function initNewYear() {
    var host = $("[data-ny]");
    if (!host) return;
    var KEY = "ny2027-dismissed";
    var dismissed = false;
    try { dismissed = !!window.localStorage.getItem(KEY); } catch (e) { dismissed = false; }
    if (dismissed) return;

    host.hidden = false;
    window.requestAnimationFrame(function () { host.classList.add("is-in"); });

    var audio = $("[data-ny-audio]", host);
    var playBtn = $("[data-ny-play]", host);
    var closeBtn = $("[data-ny-close]", host);

    if (playBtn && audio) {
      playBtn.addEventListener("click", function () {
        audio.volume = 0.75;
        var attempt = audio.play();
        playBtn.textContent = "بتشتغل ♪";
        playBtn.disabled = true;
        if (attempt && attempt.catch) {
          attempt.catch(function () {
            playBtn.textContent = "الموسيقى مش متاحة";
          });
        }
      });
      audio.addEventListener("error", function () {
        if (playBtn) playBtn.hidden = true;
      });
    }

    function dismiss() {
      host.classList.remove("is-in");
      window.setTimeout(function () { host.hidden = true; }, 320);
      try { window.localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      if (audio) { try { audio.pause(); } catch (e) {} }
      document.removeEventListener("keydown", onKey);
    }

    function onKey(event) {
      if (event.key === "Escape") dismiss();
    }

    if (closeBtn) closeBtn.addEventListener("click", dismiss);
    document.addEventListener("keydown", onKey);
  }

  /* ---------- التشغيل ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    renderHero();
    renderNewsList();
    renderArchiveList();
    renderArchivePreview();
    renderBulletins();
    renderSupervisors();
    renderHashtags();
    renderUpdated();
    renderYear();
    renderTicker();
    renderAcademic();
    initNewYear();
    initShare();
    initMotion();
    initSliders(document);
    initReveal(document);
  });
})();

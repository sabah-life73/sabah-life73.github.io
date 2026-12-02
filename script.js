// ظهور تدريجي للعناصر عند التمرير
(function () {
  var items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  // شبكة أمان: أي عنصر لم يُكشف بعد يظهر فورًا بتعطيل الحركة
  // (تفعّل لو تعذّر إكمال الانتقال، كوجود الصفحة داخل إطار أو تجمّد الزمن)
  var safety = setTimeout(function () {
    items.forEach(function (el) {
      if (el.classList.contains("in")) return;
      el.style.transition = "none";
      el.classList.add("in");
      // إجبار إعادة حساب القيمة النهائية
      void el.offsetWidth;
      el.style.transition = "";
    });
  }, 2500);

  if (!("IntersectionObserver" in window)) {
    clearTimeout(safety);
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  items.forEach(function (el) { io.observe(el); });

  // إن تغيّر حجم النافذة/الإطار، أكِّد ظهور كل ما أصبح ظاهرًا
  window.addEventListener("resize", function () {
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) {
        el.classList.add("in");
        io.unobserve(el);
      }
    });
  });
})();


// تصفّح تلقائي لصف المؤلفات على الجوال
// يعمل فقط عندما يكون الصف فعليًا قابلًا للسحب (شاشة صغيرة) وظاهرًا في الشاشة،
// ويتوقف عند أول تفاعل يدوي حتى لا يتحرك الكتاب أثناء القراءة أو الضغط عليه.
(function () {
  var track = document.querySelector(".cards");
  if (!track) return;

  var cards = track.querySelectorAll(".book-card");
  if (!cards.length) return;

  var PERIOD = 5000;

  var autoplayOff = prefersReduced(); // لمن يفضّل تقليل الحركة يبدأ موقوفًا
  var timer = null;
  var pressY = null;
  var lastScrollCheck = 0;

  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function isRTL() {
    return getComputedStyle(track).direction === "rtl";
  }

  // الصف قابل للسحب أفقيًا فقط على الشاشات الصغيرة
  function scrollable() {
    return track.scrollWidth - track.clientWidth > 4;
  }

  // هل الجزء الأكبر من الصف داخل الشاشة حاليًا؟
  function sectionVisible() {
    var r = track.getBoundingClientRect();
    var h = window.innerHeight || document.documentElement.clientHeight;
    if (!h || !r.height) return false;
    var shown = Math.min(r.bottom, h) - Math.max(r.top, 0);
    if (shown <= 0) return false;
    return shown >= Math.min(r.height, h) * 0.25;
  }

  // أي كتاب هو الأقرب إلى حافة البداية (اليمين في العربية)
  function nearestIndex() {
    var t = track.getBoundingClientRect();
    var rtl = isRTL();
    var best = 0;
    var bestDist = Infinity;
    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].getBoundingClientRect();
      var d = rtl ? Math.abs(r.right - t.right) : Math.abs(r.left - t.left);
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  }

  function goTo(i) {
    var card = cards[i];
    if (!card) return;
    var t = track.getBoundingClientRect();
    var r = card.getBoundingClientRect();
    var delta = isRTL() ? (r.right - t.right) : (r.left - t.left);
    if (Math.abs(delta) < 1) return;
    var behavior = (i === 0 || prefersReduced()) ? "auto" : "smooth";
    if (typeof track.scrollTo === "function") {
      track.scrollTo({ left: track.scrollLeft + delta, behavior: behavior });
    } else {
      track.scrollLeft += delta;
    }
  }

  // هل وصل الصف إلى نهايته؟ (على الشاشات التي يتسع فيها عرض بطاقتين فقط
  // يصبح آخر كتاب في موضع النهاية، فلا يمكن سحبه ليصير على حافة البداية)
  function atEnd() {
    var max = track.scrollWidth - track.clientWidth;
    if (max <= 0) return false;
    var end = isRTL() ? -max : max;
    return isRTL() ? (track.scrollLeft <= end + 2) : (track.scrollLeft >= end - 2);
  }

  // الكتاب التالي في الدور، مع العودة إلى الأول عند نهاية الصف
  function nextIndex() {
    if (atEnd()) return 0;
    var i = nearestIndex() + 1;
    return i >= cards.length ? 0 : i;
  }

  function sync() {
    // يعمل المؤقّت فقط عندما تكون النية مفعّلة والصف قابلًا للسحب وظاهرًا في الشاشة
    var run = !autoplayOff && scrollable() && sectionVisible();

    if (run && !timer) {
      timer = window.setInterval(function () {
        if (!sectionVisible()) return;
        goTo(nextIndex());
      }, PERIOD);
    } else if (!run && timer) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  // أول تفاعل يدوي يوقف الحركة حتى لا يتحرك الكتاب أثناء القراءة أو الضغط
  function stopForInteraction() {
    if (autoplayOff) return;
    autoplayOff = true;
    sync();
  }

  var works = document.getElementById("works") || track;

  // ضغطة أو سحب أفقي يوقفان الحركة، أمّا التمرير الرأسي للصفحة فلا
  works.addEventListener("pointerdown", function (e) {
    pressY = e.clientY;
  }, { passive: true });

  works.addEventListener("pointerup", function (e) {
    if (pressY === null) return;
    var moved = Math.abs(e.clientY - pressY);
    pressY = null;
    if (moved > 10) return;
    stopForInteraction();
  }, { passive: true });

  works.addEventListener("pointercancel", function () { pressY = null; }, { passive: true });

  works.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stopForInteraction();
  }, { passive: true });

  works.addEventListener("keydown", function (e) {
    if (e.key && e.key.indexOf("Arrow") === 0) stopForInteraction();
  });

  function onScroll() {
    var now = Date.now();
    if (now - lastScrollCheck < 120) return;
    lastScrollCheck = now;
    sync();
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", sync);
  window.addEventListener("load", sync);

  sync();
})();

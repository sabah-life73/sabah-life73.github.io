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

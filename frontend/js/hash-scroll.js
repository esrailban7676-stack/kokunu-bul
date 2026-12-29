const SETTLE_MS = 5000;

/** Başka sayfadan bir bölüme gelindiğinde, içerik yüklenip sayfa uzadıkça o bölümde kalır; kullanıcı kaydırınca bırakır. */
export function keepHashTarget() {
  const target = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1));
  if (!target) return;
  const observer = new ResizeObserver(() => target.scrollIntoView({ behavior: "instant" }));
  const stop = () => observer.disconnect();
  observer.observe(document.body);
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((name) =>
    window.addEventListener(name, stop, { once: true, passive: true })
  );
  window.setTimeout(stop, SETTLE_MS);
}

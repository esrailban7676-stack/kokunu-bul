/**
 * Attach a graceful ivory/gold fallback visual if a perfume image fails to load.
 * Preserves aspect ratio to avoid layout shift (CLS) and uses textContent only.
 */
export function applyImageFallback(img, perfume = {}) {
  if (!img) return img;
  img.addEventListener(
    "error",
    () => {
      if (img.dataset.fallbackApplied === "true") return;
      img.dataset.fallbackApplied = "true";

      const fallback = document.createElement("div");
      fallback.className = img.classList.contains("review-modal-thumb")
        ? "perfume-img-fallback is-thumb"
        : "perfume-img-fallback";
      fallback.setAttribute("role", "img");
      fallback.setAttribute(
        "aria-label",
        `${perfume.brand || "Kokunu Bul"} ${perfume.name || "Parfüm"} görseli`
      );

      const monogram = document.createElement("span");
      monogram.className = "fallback-monogram";
      const source = (perfume.name || perfume.brand || "KB").trim();
      monogram.textContent = source.slice(0, 2).toLocaleUpperCase("tr");

      fallback.appendChild(monogram);

      if (!img.classList.contains("review-modal-thumb")) {
        const label = document.createElement("span");
        label.className = "fallback-caption";
        label.textContent = perfume.brand || "Kokunu Bul";
        fallback.appendChild(label);
      }

      img.replaceWith(fallback);
    },
    { once: true }
  );
  return img;
}

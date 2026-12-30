/** Modüllerin dil yardımcıları. Ekrana yazılan metin kendiliğinden çevrilir; bunlar resim, tarih ve arama içindir. */
export const t = (text) => window.kokunuI18n?.t(text) ?? text;
export const toTurkish = (text) => window.kokunuI18n?.toTurkish(text) ?? text;
export const getLocale = () => window.kokunuI18n?.locale || "tr-TR";

/** Arapça kartlarda çizimi aynalar: metin sağa yaslanır, çubuklar sağdan dolar. */
export function mirrorForRtl(ctx, width) {
  if (document.documentElement.dir !== "rtl") return;
  const drawText = ctx.fillText.bind(ctx);
  const drawRect = ctx.fillRect.bind(ctx);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillText = (text, x, y) => drawText(text, width - x, y);
  ctx.fillRect = (x, y, w, h) => drawRect(width - x - w, y, w, h);
}

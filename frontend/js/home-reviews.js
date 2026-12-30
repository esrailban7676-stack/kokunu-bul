import { t } from "./i18n.js?v=39";
import { fetchLatestReviews } from "./api.js?v=39";
import { formatDay, make } from "./dom.js?v=39";
import { SKIN_LABELS, renderStarsText } from "./reviews-render.js?v=39";

function createReviewTile(review) {
  const { perfume } = review;
  const tile = make("a", "hr-card", "", { href: `${perfume.page_url}#yorumlar` });
  const head = make("div", "hr-head");
  const img = make("img", "", "", { src: perfume.image_url, alt: "", width: 72, height: 72, loading: "lazy" });
  const title = make("div");
  title.append(make("strong", "", perfume.name), make("span", "", perfume.brand));
  head.append(img, title);
  const stars = make("p", "hr-stars", renderStarsText(review.rating));
  stars.setAttribute("aria-label", `5 üzerinden ${review.rating}`);
  tile.append(
    head,
    stars,
    make("p", "hr-text", review.comment, { translate: false, dir: "auto" }),
    make("p", "hr-author", `${review.author_name}, ${t(SKIN_LABELS[review.skin_type].toLocaleLowerCase("tr"))}, ${formatDay(review.created_at)}`, { translate: false })
  );
  return tile;
}

const INVITE_UNDER = 3;

function createInvite(hasReviews) {
  const box = make("div", "hr-invite");
  const link = make("a", "hm-btn", "Kullandığın Parfümü Bul", { href: "/catalog.html" });
  const text = hasReviews
    ? "Sen de yaz: kullandığın bir parfümü bul, teninde kaç saat kaldığını anlat."
    : "Henüz yorum yok. İlk yorumu sen yaz: kullandığın bir parfümü bul, teninde kaç saat kaldığını anlat.";
  box.append(make("p", "", text), link);
  return box;
}

/** Yalnızca gerçek kullanıcı yorumları gösterilir; üçten azsa yorum yazmaya davet edilir. */
export async function loadHomeReviews() {
  const container = document.getElementById("homeReviews");
  if (!container) return;
  try {
    const { items } = await fetchLatestReviews(6);
    const invite = items.length < INVITE_UNDER ? [createInvite(items.length > 0)] : [];
    container.replaceChildren(...items.map(createReviewTile), ...invite);
  } catch (_err) {
    container.closest("section").hidden = true;
  }
}

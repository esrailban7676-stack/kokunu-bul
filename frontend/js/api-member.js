import { requestJson, sendJson } from "./api.js?v=30";

/** Üyelik gerektiren uç noktalar: yorumlarım, günlük, şifre yenileme ve yönetici paneli. */
export const fetchMyReviews = () => requestJson("/api/me/reviews");
export const updateMyReview = (id, payload) => sendJson(`/api/me/reviews/${id}`, payload, "PUT");
export const deleteMyReview = (id) => requestJson(`/api/me/reviews/${id}`, { method: "DELETE" });

export const fetchDiary = () => requestJson("/api/me/diary");
export const addDiaryEntry = (perfumeId) => sendJson("/api/me/diary", { perfume_id: perfumeId });
export const updateDiaryEntry = (id, payload) => sendJson(`/api/me/diary/${id}`, payload, "PUT");
export const deleteDiaryEntry = (id) => requestJson(`/api/me/diary/${id}`, { method: "DELETE" });

export const requestPasswordLink = (email) => sendJson("/api/auth/forgot", { email });
export const resetPassword = (token, newPassword) =>
  sendJson("/api/auth/reset", { token, new_password: newPassword });

export const sendVerifyLink = () => sendJson("/api/auth/verify/send", {});
export const verifyEmail = (token) => sendJson("/api/auth/verify", { token });

export const fetchAdminStats = () => requestJson("/api/admin/stats");
export const fetchAdminMessages = () => requestJson("/api/admin/messages");
export const deleteAdminMessage = (id) => requestJson(`/api/admin/messages/${id}`, { method: "DELETE" });
export const fetchAdminImages = () => requestJson("/api/admin/images");
export const uploadPerfumePhoto = (id, blob) => requestJson(`/api/admin/perfumes/${id}/photo`, {
  method: "POST", headers: { "Content-Type": "image/webp" }, body: blob, timeoutMs: 30000,
});
export const fetchAdminPerfumes = () => requestJson("/api/perfumes", { cache: "no-store" });
export const fetchAdminReviews = (page) => requestJson(`/api/admin/reviews?page=${page}`);
export const setReviewHidden = (id, hidden) => sendJson(`/api/admin/reviews/${id}`, { hidden }, "PUT");
export const savePerfume = (payload, id) =>
  id ? sendJson(`/api/admin/perfumes/${id}`, payload, "PUT") : sendJson("/api/admin/perfumes", payload);

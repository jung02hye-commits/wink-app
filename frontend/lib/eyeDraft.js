// 눈 상태 기록(2-5)을 쓰다가 사진 체크(2-6~2-8)로 다녀와도 답이 남아 있게 임시 저장
const KEY = "wink_eye_draft";

export function loadDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch (_) {
    return null;
  }
}

export function saveDraft(patch) {
  try {
    const cur = loadDraft() || {};
    sessionStorage.setItem(KEY, JSON.stringify({ ...cur, ...patch }));
  } catch (_) {}
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(KEY);
  } catch (_) {}
}

// 찍은 사진 미리보기 (새로고침 전까지만 유지)
let photoUrl = null;
export const setPhotoUrl = (u) => {
  photoUrl = u;
};
export const getPhotoUrl = () => photoUrl;

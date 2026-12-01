// UT 기록: 화면 이동과 주요 버튼 클릭을 백엔드에 남긴다 (마이윙크 › UT 도구에서 CSV로 내려받기)
const KEY = "wink_tester";

export function getTester() {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(KEY) || "";
  } catch (_) {
    return "";
  }
}

export function setTester(name) {
  try {
    localStorage.setItem(KEY, name);
  } catch (_) {}
}

export function track(name, detail = "") {
  if (typeof window === "undefined") return;
  const tester = getTester() || "미입력";
  fetch("/api/ut/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tester, name, path: window.location.pathname, detail: String(detail) }),
  }).catch(() => {});
}

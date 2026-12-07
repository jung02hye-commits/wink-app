// 백엔드 호출. 같은 도메인의 /api 로 보내면 next.config.mjs 의 rewrites 가 FastAPI 로 전달한다.
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    ...options,
  });
  if (!res.ok) {
    let msg = "요청에 실패했어요";
    try {
      const data = await res.json();
      msg = data.detail?.[0]?.msg || data.detail || msg;
    } catch (_) {}
    throw new Error(typeof msg === "string" ? msg : "요청에 실패했어요");
  }
  return res.json();
}

export const api = {
  get: (path) => request(path),
  post: (path, body = {}) => request(path, { method: "POST", body: JSON.stringify(body) }),
  put: (path, body = {}) => request(path, { method: "PUT", body: JSON.stringify(body) }),
};

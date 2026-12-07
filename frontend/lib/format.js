export const won = (n) => `${Number(n).toLocaleString("ko-KR")}원`;

export function hm(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}분`;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export function mdw(iso) {
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso);
  return `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")} (${WEEK[d.getDay()]})`;
}

export function md(iso) {
  if (!iso) return "";
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso);
  return `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")}`;
}

export function weekday(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return WEEK[d.getDay()];
}

export function hhmm(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// 착용 상태: 여유(~70%) · 곧 빼기(70~100%) · 초과(100%~)
export function wearState(minutes, recommendedHours = 8) {
  const ratio = minutes / (recommendedHours * 60);
  if (ratio >= 1) return { key: "over", label: "권장 시간 초과", color: "var(--red)", ratio };
  if (ratio >= 0.7) return { key: "soon", label: "곧 빼기", color: "var(--orange)", ratio };
  return { key: "ok", label: "여유", color: "var(--green)", ratio };
}

export const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

// 도수 표시: "-3.25" 또는 "-3.25 · 난시 -0.75 × 180°"
export function eyePower(x, side) {
  const s = x[`sph_${side}`];
  const c = x[`cyl_${side}`];
  const a = x[`axis_${side}`];
  return c ? `${s} · 난시 ${c} × ${a}°` : s;
}

export const powerLine = (x) => `L ${eyePower(x, "left")} / R ${eyePower(x, "right")}`;

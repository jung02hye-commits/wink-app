"use client";

// 찍은 사진(없으면 샘플 눈 그림) 위에 충혈 부위를 빨갛게 표시
export default function EyePhotoView({ url, level, height = 200 }) {
  const red = { 낮음: 0.18, 보통: 0.45, 높음: 0.75 }[level] ?? 0;
  return (
    <div style={{ position: "relative", height, borderRadius: 16, overflow: "hidden", background: "#f3e4dc" }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="촬영한 눈" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
          <rect width="400" height="200" fill="#f1d9cc" />
          <path d="M60 100c80-70 200-70 280 0-80 70-200 70-280 0z" fill="#fbf7f4" stroke="#7a4a35" strokeWidth="4" />
          <circle cx="200" cy="100" r="44" fill="#8A5B3A" />
          <circle cx="200" cy="100" r="30" fill="#A9744C" />
          <circle cx="200" cy="100" r="18" fill="#2A2C55" />
          <circle cx="212" cy="88" r="7" fill="#fff" />
        </svg>
      )}
      {level && (
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: `radial-gradient(ellipse 22% 26% at 22% 52%, rgba(240,40,70,${red}), transparent 70%),
                       radial-gradient(ellipse 22% 26% at 78% 50%, rgba(240,40,70,${red * 0.85}), transparent 70%)`,
        }} />
      )}
    </div>
  );
}

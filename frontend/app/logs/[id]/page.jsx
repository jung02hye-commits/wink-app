"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, LensThumb, Loading, TabBar } from "@/components/ui";
import { api } from "@/lib/api";
import { stars } from "@/lib/format";
import { track } from "@/lib/track";

// 렌즈 로그 상세 (Figma 3-5)
export default function LogDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [g, setG] = useState(null);
  useEffect(() => {
    api.get(`/logs/${id}`).then(setG);
  }, [id]);
  if (!g) return <Loading />;

  const good = g.rating >= 4;
  return (
    <div className="page">
      <BackHeader title="렌즈 로그" />
      <div className="pad">
        <div style={{ borderRadius: 16, background: "linear-gradient(135deg,#e8e6ff,#d6dbff)", height: 120, display: "grid", placeItems: "center" }}>
          <LensThumb src={g.product.image_lens} color={g.product.color_hex} size={100} />
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          <h2 style={{ fontSize: 21 }}>{g.product.name}</h2>
          <span className="badge">{g.repurchase ? "재구매 O" : "재구매 X"}</span>
        </div>
        <div className="row" style={{ marginTop: 4 }}><span className="stars" style={{ fontSize: 18 }}>{stars(g.rating)}</span><b style={{ color: "var(--blue)" }}>{g.rating.toFixed(1)}</b></div>

        <div className="soft section">
          <b className="small">내 로그</b>
          <div className="kv" style={{ marginTop: 6 }}><span>착용감</span><span>{g.comfort}</span></div>
          <div className="kv"><span>편하게 낀 시간</span><span>{g.comfy_hours}</span></div>
          <div className="kv"><span>불편했던 점</span><span style={{ color: g.issues.length ? "var(--red)" : undefined }}>{g.issues.length ? g.issues.join(" · ") : "없음"}</span></div>
          <div className="kv"><span>발색 · 스타일</span><span>{g.color_satisfaction}</span></div>
          <div className="kv"><span>재구매</span><span>{g.repurchase ? "또 살래요" : "안 살래요"}</span></div>
          {g.memo && <p className="small muted" style={{ marginTop: 8 }}>“{g.memo}”</p>}
        </div>

        <div className="card section">
          <b className="small">착용 기록</b>
          <div className="kv" style={{ marginTop: 6 }}><span>사용 기간</span><span>{g.period}</span></div>
          <div className="kv"><span>착용</span><span>{g.wear_count}회 · 평균 {g.avg_hours}시간</span></div>
          <div className="kv"><span>눈 상태</span><span>불편·아픔 {g.discomfort_count}회 / {g.wear_count}회</span></div>
        </div>

        <button className={`btn section ${good ? "primary" : "outline"}`}
          onClick={() => { track("click", `비슷한 색 · 다른 소재 렌즈 보기 · ${g.product.name}`); router.push(`/recommend?base=${g.id}`); }}>
          비슷한 색 · 다른 소재 렌즈 보기
        </button>
      </div>
      <TabBar />
    </div>
  );
}

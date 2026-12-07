"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BackHeader, LensThumb, Loading, TabBar } from "@/components/ui";
import { api } from "@/lib/api";
import { won } from "@/lib/format";
import { track } from "@/lib/track";

// 기록 기반 추천 (Figma 3-7)
export default function Recommend() {
  const [data, setData] = useState(null);
  useEffect(() => {
    const base = new URLSearchParams(window.location.search).get("base");
    api.get(`/recommendations${base ? `?base_log_id=${base}` : ""}`).then(setData);
  }, []);
  if (!data) return <Loading />;
  if (!data.base) return <div className="pad muted" style={{ paddingTop: 40 }}>렌즈 기록가 없어요</div>;
  const b = data.base;

  return (
    <div className="page">
      <BackHeader title="기록 기반 추천" />
      <div className="pad">
        <div className="soft">
          <div className="xs muted">‘{b.product.name}’ 기준</div>
          <div className="row" style={{ marginTop: 6, flexWrap: "wrap" }}>
            <span className="badge soft-blue">{b.product.color_family} 계열</span>
            <span className="badge">편안함 ★{b.rating}</span>
            <span className="badge">{b.comfy_hours} 착용</span>
            <span className="badge">{b.issues.length ? b.issues.join(" · ") : "건조함 없음"}</span>
          </div>
        </div>
        <div className="stack section">
          {data.items.map(({ product: p, similarity, reasons }) => (
            <Link key={p.id} href={`/products/${p.id}`} className="card" onClick={() => track("click", `추천 렌즈 · ${p.name}`)}>
              <div className="row">
                <LensThumb src={p.image_pack} color={p.color_hex} size={64} />
                <div>
                  <div className="bold">{p.name} · {p.cycle}</div>
                  <div className="xs muted">{won(p.price)} · ★{p.rating}</div>
                  <div className="row" style={{ marginTop: 4, flexWrap: "wrap" }}>
                    <span className="badge">함수율 {p.water_content}%</span>
                    <span className="badge">{p.material.includes("실리콘") ? "실리콘" : "하이드로겔"}</span>
                    <span className="badge soft-blue">색 유사 {similarity}%</span>
                  </div>
                </div>
              </div>
              {reasons.length > 0 && <p className="xs muted" style={{ marginTop: 10 }}>왜? {reasons.join(" · ")}</p>}
            </Link>
          ))}
        </div>
      </div>
      <TabBar />
    </div>
  );
}

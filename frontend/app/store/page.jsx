"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LensThumb, TabBar } from "@/components/ui";
import { api } from "@/lib/api";
import { won } from "@/lib/format";

const CYCLES = ["전체", "원데이", "2주", "한달"];
const SORTS = { recommend: "추천순", rating: "별점순", price: "낮은 가격순" };

export default function Store() {
  const [items, setItems] = useState(null);
  const [cycle, setCycle] = useState("전체");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("recommend");
  const [fit, setFit] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({ cycle, sort });
    if (q.trim()) params.set("q", q.trim());
    const t = setTimeout(() => api.get(`/products?${params}`).then(setItems).catch(() => setItems([])), 200);
    return () => clearTimeout(t);
  }, [cycle, q, sort]);

  return (
    <div className="page">
      <div className="topbar">
        <div className="header" style={{ paddingLeft: 20 }}><h1>스토어</h1><span className="small muted">장바구니</span></div>
      </div>
      <div className="pad">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="브랜드, 컬러, 상품명 검색"
          style={{ width: "100%", height: 46, borderRadius: 12, border: "1px solid var(--line)", padding: "0 14px", fontSize: 14 }}
        />
        <div className="chips scroll" style={{ marginTop: 14 }}>
          {CYCLES.map((c) => (
            <button key={c} className={`chip dark ${cycle === c ? "on" : ""}`} onClick={() => setCycle(c)}>{c}</button>
          ))}
        </div>
        <div className="soft" style={{ marginTop: 14, background: "var(--blue-soft)" }}>
          <div className="between">
            <span className="bold small">내 눈 정보 맞춤 보기</span>
            <button onClick={() => setFit(!fit)} aria-label="맞춤 보기"
              style={{ width: 44, height: 26, borderRadius: 13, background: fit ? "var(--blue)" : "var(--line)", position: "relative" }}>
              <i style={{ position: "absolute", top: 3, left: fit ? 21 : 3, width: 20, height: 20, borderRadius: 10, background: "#fff", transition: "left .15s" }} />
            </button>
          </div>
          {fit && <div className="xs muted" style={{ marginTop: 4 }}>-3.25 재고 있음 · 밝은 갈색 눈 · 건조함 잦음 → 함수율 50%↑</div>}
        </div>
        <div className="between" style={{ margin: "18px 0 12px" }}>
          <span className="small">상품 {items ? items.length : 0}개</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ border: "none", fontSize: 13, background: "none" }}>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="pgrid">
          {(items || [])
            .filter((p) => !fit || p.water_content >= 50 || p.color_family === "브라운")
            .map((p) => (
              <Link key={p.id} href={`/products/${p.id}`} className="pcard">
                <LensThumb src={p.image_pack} color={p.color_hex} size={160} fluid />
                <div className="brand">{p.brand} · {p.cycle}</div>
                <div className="name">{p.name}</div>
                <div className="price">{won(p.price)}</div>
                <div className="xs muted">★{p.rating} ({p.review_count.toLocaleString()})</div>
              </Link>
            ))}
        </div>
      </div>
      <TabBar />
    </div>
  );
}

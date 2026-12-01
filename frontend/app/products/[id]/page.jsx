"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import ReservationSheet from "@/components/ReservationSheet";
import { BackHeader, LensThumb, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { won } from "@/lib/format";
import { track } from "@/lib/track";

export default function ProductDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [open, setOpen] = useState(false);
  const [sph, setSph] = useState(null);

  useEffect(() => {
    api.get(`/products/${id}`).then(setP);
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("l") && qs.get("r")) setSph({ left: qs.get("l"), right: qs.get("r") });
    if (qs.get("reserve")) setOpen(true);
  }, [id]);

  if (!p) return <Loading />;

  return (
    <div className="page no-tab" style={{ paddingBottom: 100 }}>
      <BackHeader title="" right={<span className="small muted">공유 · 장바구니</span>} />
      {/* 상품 사진: 패키지 → 렌즈 (옆으로 넘기기) */}
      <div style={{ display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none" }}>
        {[p.image_pack, p.image_lens].filter(Boolean).map((src) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt={p.name} style={{ width: "100%", flexShrink: 0, aspectRatio: "1", objectFit: "cover", scrollSnapAlign: "start" }} />
        ))}
        {!p.image_pack && (
          <div style={{ width: "100%", background: "linear-gradient(135deg, #f3e9f2, #e3e6ff)", padding: "36px 0", display: "grid", placeItems: "center" }}>
            <LensThumb color={p.color_hex} size={220} />
          </div>
        )}
      </div>
      {p.image_pack && <div className="xs muted" style={{ textAlign: "center", marginTop: 6 }}>옆으로 넘겨서 렌즈 보기 ›</div>}
      <div className="pad" style={{ paddingTop: 18 }}>
        <div className="xs muted">{p.brand}</div>
        <h2 style={{ fontSize: 21, marginTop: 4 }}>{p.name} ({p.cycle}용)</h2>
        <div className="row" style={{ marginTop: 6 }}>
          <span style={{ fontSize: 20, fontWeight: 800 }}>{won(p.price)}</span>
          <span className="small muted">★{p.rating} ({p.review_count.toLocaleString()})</span>
        </div>

        <div className="soft section" style={{ background: "#e9f8f1" }}>
          <div className="bold small">👁 내 렌즈 기록 기준 적합도 {p.water_content >= 50 ? "높음" : "보통"}</div>
          <div className="xs" style={{ marginTop: 6, lineHeight: 1.7 }}>
            {p.water_content >= 50 ? `✓ 함수율 ${p.water_content}% — 건조함을 자주 기록한 유나님께 적합` : `△ 함수율 ${p.water_content}% — 오후에 건조할 수 있어요`}<br />
            {p.material.includes("실리콘") ? "✓ 실리콘 하이드로겔 — 8시간 이상 착용이 잦은 패턴" : "· 하이드로겔 — 짧은 착용에 무난해요"}
          </div>
        </div>

        <div className="section">
          <div className="section-title"><h2>제품 정보</h2></div>
          <div className="kv"><span>착용 주기</span><span>{p.cycle}</span></div>
          <div className="kv"><span>직경 / 그래픽 직경</span><span>{p.diameter} / {p.graphic_diameter}mm</span></div>
          <div className="kv"><span>함수율</span><span>{p.water_content}%</span></div>
          <div className="kv"><span>소재</span><span>{p.material}</span></div>
          <div className="kv"><span>산소투과율(Dk/t)</span><span>{p.dk}</span></div>
          <div className="kv"><span>도수</span><span>0.00 ~ -8.00</span></div>
        </div>

        <div className="section">
          <div className="section-title"><h2>리뷰 요약</h2><span className="more">{p.review_count.toLocaleString()}개 ›</span></div>
          {Object.entries(p.review_summary).map(([k, v]) => (
            <div key={k} style={{ marginBottom: 10 }}>
              <div className="between small"><span>{k}</span><b>{v}%</b></div>
              <div className="progress" style={{ margin: "6px 0 0" }}><i style={{ width: `${v}%`, background: "var(--blue)" }} /></div>
            </div>
          ))}
        </div>

        <div className="soft section xs muted" style={{ lineHeight: 1.7 }}>
          <b className="small" style={{ color: "var(--dark)" }}>예약 가이드</b><br />
          앱에서 예약 → 매장에서 도수 확인 · 결제 → 수령. 콘택트렌즈는 온라인 판매가 금지되어 매장에서 결제합니다.
        </div>
      </div>

      <div className="bottom-cta" style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430 }}>
        <button className="btn primary" onClick={() => { track("click", `도수 선택 후 픽업 예약 · ${p.name}`); setOpen(true); }}>
          도수 선택 후 픽업 예약
        </button>
      </div>

      {open && <ReservationSheet open={open} onClose={() => setOpen(false)} product={p} defaultSph={sph} />}
    </div>
  );
}

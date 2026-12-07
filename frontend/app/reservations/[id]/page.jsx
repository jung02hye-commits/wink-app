"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LensThumb, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { mdw, powerLine } from "@/lib/format";
import { track } from "@/lib/track";

// 예약 완료 (Figma 1-4 / 3-10)
export default function ReservationDone() {
  const { id } = useParams();
  const [r, setR] = useState(null);
  useEffect(() => {
    api.get(`/reservations/${id}`).then(setR);
  }, [id]);
  if (!r) return <Loading />;

  return (
    <div className="page no-tab pad" style={{ paddingTop: 60 }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, background: "var(--blue)", color: "#fff", fontSize: 30, display: "grid", placeItems: "center", margin: "0 auto" }}>✓</div>
        <h2 style={{ fontSize: 22, marginTop: 18 }}>픽업 예약이 완료됐어요</h2>
        <p className="small muted" style={{ marginTop: 6 }}>{mdw(r.pickup_date)}에 {r.store.name}에서 받을 수 있어요</p>
      </div>
      <div className="card section">
        <div className="row" style={{ marginBottom: 12 }}>
          <LensThumb src={r.product.image_lens} color={r.product.color_hex} size={48} />
          <div>
            <div className="small bold">{r.product.name} · {r.product.cycle}용</div>
            <div className="xs muted">{r.quantity}쌍 · 매장 결제</div>
          </div>
        </div>
        <div className="kv"><span>도수</span><span>{powerLine(r)}</span></div>
        <div className="kv"><span>매장</span><span>{r.store.name}</span></div>
        <div className="kv"><span>픽업 날짜</span><span>{mdw(r.pickup_date)}</span></div>
      </div>
      <div className="soft section xs muted" style={{ lineHeight: 1.7 }}>
        받은 렌즈는 <b style={{ color: "var(--dark)" }}>기록 › 보관함</b>에 자동으로 등록돼요. 개봉하면 교체일을 알려 드려요.
      </div>
      <div className="stack section">
        {r.lens_id && r.lens_status === "미개봉" && (
          <Link className="btn blue" href={`/lenses/${r.lens_id}`} onClick={() => track("click", "예약 완료 · 렌즈 받았어요 · 바로 개봉하기")}>
            렌즈 받았어요 · 바로 개봉하기
          </Link>
        )}
        <Link className="btn primary" href="/record?tab=box">보관함에서 보기</Link>
        <Link className="btn outline" href="/home">홈으로</Link>
      </div>
    </div>
  );
}

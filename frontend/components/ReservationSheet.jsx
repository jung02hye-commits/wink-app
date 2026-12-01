"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LensThumb, Sheet } from "@/components/ui";
import { api } from "@/lib/api";
import { mdw, won } from "@/lib/format";
import { track } from "@/lib/track";

// 픽업 예약 시트 (Figma 1-3 / 3-9 / R-3) + 도수 선택(1-3a)
export default function ReservationSheet({ open, onClose, product, defaultSph }) {
  const router = useRouter();
  const [stores, setStores] = useState([]);
  const [dates, setDates] = useState([]);
  const [options, setOptions] = useState([]);
  const [left, setLeft] = useState(defaultSph?.left || "");
  const [right, setRight] = useState(defaultSph?.right || "");
  const [qty, setQty] = useState(1);
  const [storeIdx, setStoreIdx] = useState(0);
  const [date, setDate] = useState("");
  const [picking, setPicking] = useState(null); // "L" | "R"
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([api.get("/stores"), api.get("/pickup-dates"), api.get("/sph-options")]).then(([s, d, o]) => {
      setStores(s);
      setDates(d);
      setDate((cur) => cur || d[0]);
      setOptions(o);
    });
  }, [open]);

  const submit = async () => {
    setError("");
    if (!left || !right) {
      setError("왼쪽 · 오른쪽 도수를 모두 선택해 주세요");
      return;
    }
    setBusy(true);
    track("click", `예약하기 · ${product.name} L${left} R${right}`);
    try {
      const r = await api.post("/reservations", {
        product_id: product.id,
        store_id: stores[storeIdx].id,
        sph_left: left,
        sph_right: right,
        quantity: qty,
        pickup_date: date,
      });
      router.push(`/reservations/${r.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const optionOf = (v) => options.find((o) => o.value === v);

  return (
    <>
      <Sheet open={open && !picking} onClose={onClose}>
        <h3>픽업 예약</h3>
        <div className="row">
          <LensThumb src={product.image_lens} color={product.color_hex} size={48} />
          <div>
            <div className="small bold">{product.name} · {product.cycle}용</div>
            <div className="xs muted">{won(product.price)} · 매장 결제</div>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div className="between" style={{ marginBottom: 8 }}>
            <span className="small bold">도수 선택</span>
            <span className="xs muted">근시도수 (SPH)</span>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            {[["L", "왼쪽 (L)", left], ["R", "오른쪽 (R)", right]].map(([k, label, v]) => (
              <button key={k} className="sph-field" onClick={() => { track("click", `도수 선택 열기 ${k}`); setPicking(k); }}>
                <span className="side">{label}</span>
                {v ? (
                  <>
                    <span className="val">{v}</span>
                    {optionOf(v)?.instant ? <span className="tag-instant">바로드림</span> : optionOf(v) && <span className="tag-order">주문 후 3일</span>}
                  </>
                ) : (
                  <span className="ph">도수를 선택해 주세요</span>
                )}
                <span className="chev">⌄</span>
              </button>
            ))}
          </div>
        </div>

        <div className="soft" style={{ marginTop: 12, padding: "12px 16px" }}>
          <div className="kv">
            <span>수량</span>
            <span className="row">
              {qty}쌍 (2개입)
              <button className="chip" style={{ height: 26, padding: "0 9px" }} onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <button className="chip" style={{ height: 26, padding: "0 9px" }} onClick={() => setQty(Math.min(10, qty + 1))}>+</button>
            </span>
          </div>
          <div className="kv">
            <span>매장</span>
            <span className="row">
              {stores[storeIdx]?.name}
              <button className="chip" style={{ height: 26, padding: "0 10px", fontSize: 12 }}
                onClick={() => setStoreIdx((storeIdx + 1) % Math.max(stores.length, 1))}>변경</button>
            </span>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div className="small bold">픽업 날짜</div>
          <div className="xs muted" style={{ margin: "4px 0 10px" }}>가장 빨리 받을 수 있는 날짜를 추천해요</div>
          <div className="dates">
            {dates.map((d, i) => (
              <div key={d} style={{ textAlign: "center" }}>
                <button className={`date-chip ${date === d ? "on" : ""}`} onClick={() => setDate(d)}>{mdw(d)}</button>
                {i === 0 && <div className="xs" style={{ color: "var(--blue)", marginTop: 4 }}>추천</div>}
              </div>
            ))}
          </div>
        </div>

        <div className="soft xs muted" style={{ marginTop: 16, padding: "10px 14px" }}>결제는 매장에서 도수 확인 후 진행돼요.</div>
        {error && <div className="xs" style={{ color: "var(--red)", marginTop: 10 }}>{error}</div>}
        <button className="btn primary" style={{ marginTop: 14 }} onClick={submit} disabled={busy}>예약하기</button>
      </Sheet>

      {/* 1-3a 도수 선택 */}
      <Sheet open={open && !!picking} onClose={() => setPicking(null)}>
        <h3>도수 선택 · {picking === "L" ? "왼쪽 (L)" : "오른쪽 (R)"}</h3>
        <div className="dropdown">
          <div className="dd-head"><span>근시도수 (SPH)</span><span>⌃</span></div>
          <div className="dd-list">
            {options.map((o) => {
              const sel = (picking === "L" ? left : right) === o.value;
              return (
                <button key={o.value} className={`dd-item ${sel ? "sel" : ""}`}
                  onClick={() => {
                    track("click", `도수 선택 ${picking} ${o.value}`);
                    if (picking === "L") setLeft(o.value);
                    else setRight(o.value);
                    setPicking(null);
                  }}>
                  {o.value}
                  {o.instant ? <span className="tag-instant">바로드림</span> : <span className="tag-order">주문 후 3일</span>}
                </button>
              );
            })}
          </div>
        </div>
        <p className="xs muted" style={{ marginTop: 10 }}>바로드림: 오늘 매장에서 바로 받을 수 있는 도수예요.</p>
      </Sheet>
    </>
  );
}

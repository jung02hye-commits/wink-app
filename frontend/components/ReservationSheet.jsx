"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LensThumb, Sheet } from "@/components/ui";
import { api } from "@/lib/api";
import { mdw, won } from "@/lib/format";
import { track } from "@/lib/track";

const KINDS = {
  sph: "근시도수 (SPH)",
  cyl: "난시 원주 (CYL)",
  axis: "난시 축 (AXIS)",
};
const EYES = { left: "왼쪽 (L)", right: "오른쪽 (R)" };
const EMPTY = { sph_left: "", sph_right: "", cyl_left: "", cyl_right: "", axis_left: "", axis_right: "" };

// 픽업 예약 시트 (Figma 1-3 / 3-9 / R-3) + 도수 선택(1-3a)
// 도수는 '내 눈 정보'에 저장된 값으로 미리 채우고, 바뀌었을 때만 수정한다.
export default function ReservationSheet({ open, onClose, product, defaultSph }) {
  const router = useRouter();
  const [stores, setStores] = useState([]);
  const [dates, setDates] = useState([]);
  const [options, setOptions] = useState({ sph: [], cyl: [], axis: [] });
  const [saved, setSaved] = useState(null); // 내 눈 정보
  const [power, setPower] = useState(EMPTY);
  const [toric, setToric] = useState(false); // 난시 있음
  const [saveToInfo, setSaveToInfo] = useState(true);
  const [qty, setQty] = useState(1);
  const [storeIdx, setStoreIdx] = useState(0);
  const [date, setDate] = useState("");
  const [picking, setPicking] = useState(null); // { eye: "left"|"right", kind: "sph"|"cyl"|"axis" }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([api.get("/stores"), api.get("/pickup-dates"), api.get("/power-options"), api.get("/eye-info")]).then(
      ([s, d, o, info]) => {
        setStores(s);
        setDates(d);
        setDate((cur) => cur || d[0]);
        setOptions(o);
        setSaved(info);
        const base = { ...EMPTY };
        for (const k of Object.keys(EMPTY)) base[k] = info[k] || "";
        // 같은 렌즈 다시 받기 등에서 넘어온 도수가 있으면 그 값을 우선
        if (defaultSph?.left) base.sph_left = defaultSph.left;
        if (defaultSph?.right) base.sph_right = defaultSph.right;
        setPower(base);
        setToric(!!(info.cyl_left || info.cyl_right));
      }
    );
  }, [open, defaultSph]);

  const set = (k, v) => setPower((p) => ({ ...p, [k]: v }));

  // 예약에 실제로 쓰일 값 (난시를 끄면 원주 · 축은 비움)
  const finalPower = toric ? power : { ...power, cyl_left: "", cyl_right: "", axis_left: "", axis_right: "" };
  const changed = saved && Object.keys(EMPTY).some((k) => (finalPower[k] || "") !== (saved[k] || ""));

  const submit = async () => {
    setError("");
    if (!power.sph_left || !power.sph_right) {
      setError("왼쪽 · 오른쪽 근시도수를 모두 선택해 주세요");
      return;
    }
    if (toric) {
      for (const eye of ["left", "right"]) {
        const c = power[`cyl_${eye}`];
        const a = power[`axis_${eye}`];
        if ((c && !a) || (!c && a)) {
          setError(`${EYES[eye]} 난시는 원주와 축을 모두 선택해 주세요`);
          return;
        }
      }
    }
    setBusy(true);
    track("click", `예약하기 · ${product.name} · L${finalPower.sph_left} R${finalPower.sph_right}${toric ? " · 난시" : ""}${changed ? " · 도수 변경" : ""}`);
    try {
      const r = await api.post("/reservations", {
        product_id: product.id,
        store_id: stores[storeIdx].id,
        sph_left: finalPower.sph_left,
        sph_right: finalPower.sph_right,
        cyl_left: finalPower.cyl_left || null,
        cyl_right: finalPower.cyl_right || null,
        axis_left: finalPower.axis_left || null,
        axis_right: finalPower.axis_right || null,
        quantity: qty,
        pickup_date: date,
        save_to_eye_info: !!(changed && saveToInfo),
      });
      router.push(`/reservations/${r.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const optionOf = (kind, v) => options[kind]?.find((o) => o.value === v);
  const label = (kind, v) => (kind === "axis" ? `${v}°` : v);

  const field = (eye, kind, small = false) => {
    const v = power[`${kind}_${eye}`];
    const o = optionOf(kind, v);
    return (
      <button key={`${eye}-${kind}`} className="sph-field" style={small ? { height: 46, padding: "0 12px" } : undefined}
        onClick={() => { track("click", `도수 선택 열기 · ${EYES[eye]} ${KINDS[kind]}`); setPicking({ eye, kind }); }}>
        <span className="side" style={small ? { width: "auto", marginRight: 4 } : undefined}>
          {kind === "sph" ? EYES[eye] : kind === "cyl" ? "원주" : "축"}
        </span>
        {v ? (
          <>
            <span className="val">{label(kind, v)}</span>
            {kind !== "axis" && (o?.instant ? <span className="tag-instant">바로드림</span> : o && <span className="tag-order">주문 후 3일</span>)}
          </>
        ) : (
          <span className="ph">{small ? "선택" : "도수를 선택해 주세요"}</span>
        )}
        <span className="chev">⌄</span>
      </button>
    );
  };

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
          <div className="between" style={{ marginBottom: 6 }}>
            <span className="small bold">도수 선택</span>
            <button className={`chip ${toric ? "on" : ""}`} style={{ height: 28, padding: "0 10px", fontSize: 12 }}
              onClick={() => { track("click", `난시 ${toric ? "끄기" : "켜기"}`); setToric(!toric); }}>
              {toric ? "✓ 난시 있어요" : "+ 난시 있어요"}
            </button>
          </div>
          <p className="xs muted" style={{ marginBottom: 10 }}>
            {defaultSph ? "지난번과 같은 도수로 채웠어요." : "내 눈 정보에 저장된 도수로 채웠어요."} 바뀌었을 때만 눌러서 수정하세요.
          </p>
          <div className="stack" style={{ gap: 8 }}>
            {["left", "right"].map((eye) => (
              <div key={eye} className="stack" style={{ gap: 6 }}>
                {field(eye, "sph")}
                {toric && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, paddingLeft: 12 }}>
                    {field(eye, "cyl", true)}
                    {field(eye, "axis", true)}
                  </div>
                )}
              </div>
            ))}
          </div>
          {changed && (
            <label className="row xs" style={{ marginTop: 10, color: "var(--gray)" }}>
              <input type="checkbox" checked={saveToInfo} onChange={(e) => setSaveToInfo(e.target.checked)} />
              바꾼 도수를 내 눈 정보에도 저장하기
            </label>
          )}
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
        {picking && (
          <>
            <h3>도수 선택 · {EYES[picking.eye]}</h3>
            <div className="dropdown">
              <div className="dd-head"><span>{KINDS[picking.kind]}</span><span>⌃</span></div>
              <div className="dd-list">
                {picking.kind === "cyl" && (
                  <button className="dd-item" onClick={() => { set(`cyl_${picking.eye}`, ""); set(`axis_${picking.eye}`, ""); setPicking(null); }}>
                    난시 없음
                  </button>
                )}
                {options[picking.kind].map((o) => {
                  const key = `${picking.kind}_${picking.eye}`;
                  const sel = power[key] === o.value;
                  return (
                    <button key={o.value} className={`dd-item ${sel ? "sel" : ""}`}
                      onClick={() => {
                        track("click", `도수 선택 · ${EYES[picking.eye]} ${KINDS[picking.kind]} ${o.value}`);
                        set(key, o.value);
                        // 원주를 고르면 축 선택으로 바로 이어서
                        if (picking.kind === "cyl" && !power[`axis_${picking.eye}`]) setPicking({ eye: picking.eye, kind: "axis" });
                        else setPicking(null);
                      }}>
                      {label(picking.kind, o.value)}
                      {picking.kind !== "axis" && (o.instant ? <span className="tag-instant">바로드림</span> : <span className="tag-order">주문 후 3일</span>)}
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="xs muted" style={{ marginTop: 10 }}>
              {picking.kind === "sph" ? "바로드림: 오늘 매장에서 바로 받을 수 있는 도수예요." :
                picking.kind === "cyl" ? "난시 원주(CYL)는 안경원 처방전의 CYL 값을 골라 주세요." :
                  "난시 축(AXIS)은 처방전의 AXIS 값이에요. 원주와 함께 맞춰야 해요."}
            </p>
          </>
        )}
      </Sheet>
    </>
  );
}

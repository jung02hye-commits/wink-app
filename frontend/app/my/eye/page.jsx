"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, Loading, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { track } from "@/lib/track";

const EYES = [["left", "왼쪽 (L)"], ["right", "오른쪽 (R)"]];

// 마이윙크 › 내 눈 정보 (예약할 때 도수 기본값)
export default function EyeInfoEdit() {
  const router = useRouter();
  const [info, setInfo] = useState(null);
  const [opts, setOpts] = useState(null);
  const [toric, setToric] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    Promise.all([api.get("/eye-info"), api.get("/power-options")]).then(([i, o]) => {
      setInfo(i);
      setOpts(o);
      setToric(!!(i.cyl_left || i.cyl_right));
    });
  }, []);

  if (!info || !opts) return <Loading />;

  const set = (k, v) => setInfo({ ...info, [k]: v });
  const select = (k, list, suffix = "", allowEmpty = false) => (
    <select value={info[k] || ""} onChange={(e) => set(k, e.target.value)}
      style={{ height: 46, borderRadius: 10, border: "1px solid var(--line)", padding: "0 10px", fontSize: 15, background: "#fff", width: "100%" }}>
      {allowEmpty && <option value="">없음</option>}
      {!allowEmpty && !info[k] && <option value="">선택</option>}
      {list.map((o) => <option key={o.value} value={o.value}>{o.value}{suffix}</option>)}
    </select>
  );

  const save = async () => {
    for (const [eye, label] of EYES) {
      if (toric && !!info[`cyl_${eye}`] !== !!info[`axis_${eye}`]) {
        setToast(`${label} 난시는 원주와 축을 모두 골라 주세요`);
        return;
      }
    }
    const body = {
      sph_left: info.sph_left, sph_right: info.sph_right,
      cyl_left: toric ? info.cyl_left || null : null, cyl_right: toric ? info.cyl_right || null : null,
      axis_left: toric ? info.axis_left || null : null, axis_right: toric ? info.axis_right || null : null,
    };
    track("click", `내 눈 정보 저장 · L${body.sph_left} R${body.sph_right}${toric ? " · 난시" : ""}`);
    await api.put("/eye-info", body);
    router.push("/my");
  };

  return (
    <div className="page no-tab">
      <BackHeader title="내 눈 정보" />
      <div className="pad">
        <p className="small muted">저장한 도수는 픽업 예약할 때 자동으로 채워져요.</p>
        <div className="between section">
          <b>도수</b>
          <button className={`chip ${toric ? "on" : ""}`} style={{ height: 30, fontSize: 13 }} onClick={() => setToric(!toric)}>
            {toric ? "✓ 난시 있어요" : "+ 난시 있어요"}
          </button>
        </div>
        {EYES.map(([eye, label]) => (
          <div key={eye} className="card" style={{ marginTop: 10 }}>
            <div className="small bold" style={{ marginBottom: 8 }}>{label}</div>
            <div className="xs muted" style={{ marginBottom: 4 }}>근시도수 (SPH)</div>
            {select(`sph_${eye}`, opts.sph)}
            {toric && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                <div><div className="xs muted" style={{ marginBottom: 4 }}>난시 원주 (CYL)</div>{select(`cyl_${eye}`, opts.cyl, "", true)}</div>
                <div><div className="xs muted" style={{ marginBottom: 4 }}>난시 축 (AXIS)</div>{select(`axis_${eye}`, opts.axis, "°", true)}</div>
              </div>
            )}
          </div>
        ))}
        <div className="card section">
          <div className="kv"><span>눈 색 · 톤</span><span>{info.eye_color} · {info.tone}</span></div>
          <div className="kv"><span>착용 기록</span><span>{info.note}</span></div>
        </div>
        <button className="btn primary section" onClick={save}>저장</button>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

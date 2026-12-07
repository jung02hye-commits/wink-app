"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, EyeIcon, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/eyeDraft";
import { hm } from "@/lib/format";
import { track } from "@/lib/track";

const FEELINGS = ["편안", "괜찮음", "보통", "불편", "아픔"];
const SYMPTOMS = ["건조함", "뻑뻑함", "충혈", "이물감", "가려움", "흐릿함", "없음"];

// 착용 종료 → 눈 상태 기록 (Figma 2-5)
// UT 개선: 메모까지 먼저 저장하고, 저장한 뒤에 사진 체크(2-6 ~ 2-8)를 제안한다.
export default function EyeCheck() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState(null);
  const [minutes, setMinutes] = useState(undefined);
  const [feeling, setFeeling] = useState("");
  const [symptoms, setSymptoms] = useState([]);
  const [memo, setMemo] = useState("");
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get("session");
    const d = loadDraft() || {};
    // 이미 저장한 기록이거나 다른 착용 기록이면 새로 시작
    const stale = d.saved || (sid && d.sessionId && String(d.sessionId) !== sid);
    if (stale) clearDraft();
    const draft = stale ? {} : d;
    setSessionId(sid ? Number(sid) : draft.sessionId || null);
    setFeeling(draft.feeling || "");
    setSymptoms(draft.symptoms || []);
    setMemo(draft.memo || "");
    setReady(true);
    api.get("/wear/history?days=1").then((h) => {
      const s = h.days[0]?.sessions?.slice(-1)[0];
      if (s && s.ended_at) setMinutes(Math.round((new Date(s.ended_at) - new Date(s.started_at)) / 60000));
    });
  }, []);

  // 답할 때마다 임시 저장
  useEffect(() => {
    if (ready && !saved) saveDraft({ sessionId, feeling, symptoms, memo });
  }, [ready, saved, sessionId, feeling, symptoms, memo]);

  const toggle = (s) => {
    if (s === "없음") return setSymptoms(symptoms.includes("없음") ? [] : ["없음"]);
    const next = symptoms.filter((x) => x !== "없음");
    setSymptoms(next.includes(s) ? next.filter((x) => x !== s) : [...next, s]);
  };

  const save = async () => {
    track("click", `눈 상태 저장 · ${feeling} · ${symptoms.join(",")}${memo ? " · 메모 있음" : ""}`);
    try {
      await api.post("/eye-checks", {
        session_id: sessionId,
        feeling,
        symptoms: symptoms.filter((s) => s !== "없음"),
        memo,
      });
      // 사진 분석이 증상을 참고할 수 있게 답은 남겨 두고 '저장됨' 표시
      saveDraft({ sessionId, feeling, symptoms, memo, saved: true });
      setSaved(true);
    } catch (e) {
      setToast(e.message);
    }
  };

  const goHome = () => {
    clearDraft();
    router.replace("/home");
  };

  const over = minutes ? minutes - 480 : 0;

  // 저장 완료 → 사진 체크 제안
  if (saved) {
    const worry = ["불편", "아픔"].includes(feeling) || symptoms.some((s) => ["충혈", "건조함", "뻑뻑함", "이물감"].includes(s));
    return (
      <div className="page no-tab">
        <BackHeader title="착용 종료" onBack={goHome} />
        <div className="pad" style={{ textAlign: "center", paddingTop: 24 }}>
          <div style={{ display: "grid", placeItems: "center" }}><EyeIcon state="rest" size={72} /></div>
          <h2 style={{ fontSize: 21, marginTop: 16 }}>오늘 눈 상태를 기록했어요</h2>
          <p className="small muted" style={{ marginTop: 6 }}>
            {feeling}{symptoms.filter((s) => s !== "없음").length ? ` · ${symptoms.filter((s) => s !== "없음").join(" · ")}` : ""}
            {memo ? ` · “${memo.slice(0, 20)}${memo.length > 20 ? "…" : ""}”` : ""}
          </p>

          <div className="card section" style={{ textAlign: "left", borderColor: "var(--blue)" }}>
            <div className="row">
              <span style={{ fontSize: 26 }}>📷</span>
              <div>
                <div className="bold small">{worry ? "사진으로 충혈도도 확인해 볼까요?" : "사진으로 눈 상태도 확인해 볼까요?"}</div>
                <div className="xs muted">사진 한 장으로 충혈 · 건조 징후를 보고 맞춤 안약을 알려 드려요 (선택)</div>
              </div>
            </div>
            <button className="btn blue" style={{ marginTop: 14 }} onClick={() => { track("click", "저장 후 · 사진으로 눈 체크"); router.push("/eye-photo"); }}>
              사진으로 눈 체크하기
            </button>
          </div>
          <button className="btn outline section" onClick={() => { track("click", "저장 후 · 홈으로"); goHome(); }}>괜찮아요, 홈으로</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page no-tab">
      <BackHeader title="착용 종료" onBack={goHome} />
      <div className="pad">
        {minutes !== undefined && (
          <div className="soft small">
            오늘 <b>{hm(minutes)}</b> 착용
            {over > 0 ? ` · 권장보다 ${hm(over)} 더 꼈어요` : " · 권장 시간 안에 뺐어요 👍"}
          </div>
        )}
        <div className="q">
          <div className="q-title">Q1. 지금 눈 느낌은? <span className="req">필수</span></div>
          <div className="chips">
            {FEELINGS.map((f) => <button key={f} className={`chip ${feeling === f ? "on" : ""}`} onClick={() => setFeeling(f)}>{f}</button>)}
          </div>
        </div>
        <div className="q">
          <div className="q-title">Q2. 느껴지는 증상 (여러 개) <span className="opt">선택</span></div>
          <div className="chips">
            {SYMPTOMS.map((s) => <button key={s} className={`chip ${symptoms.includes(s) ? "on" : ""}`} onClick={() => toggle(s)}>{s}</button>)}
          </div>
        </div>
        <div className="q">
          <div className="q-title">Q3. 메모 <span className="opt">선택</span></div>
          <textarea className="textarea" value={memo} maxLength={300} onChange={(e) => setMemo(e.target.value)} placeholder="예) 오후부터 뻑뻑했어요" />
        </div>
        <p className="xs muted" style={{ marginTop: 14 }}>📷 저장하고 나면 사진으로 충혈도를 확인할 수 있어요.</p>
        <button className="btn primary" style={{ marginTop: 12 }} disabled={!feeling} onClick={save}>저장</button>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

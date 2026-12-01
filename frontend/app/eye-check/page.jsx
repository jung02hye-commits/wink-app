"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/eyeDraft";
import { hm } from "@/lib/format";
import { track } from "@/lib/track";

const FEELINGS = ["편안", "괜찮음", "보통", "불편", "아픔"];
const SYMPTOMS = ["건조함", "뻑뻑함", "충혈", "이물감", "가려움", "흐릿함", "없음"];
const LEVEL_COLOR = { 낮음: "var(--green)", 보통: "var(--orange)", 높음: "var(--red)" };

// 착용 종료 → 눈 상태 기록 (Figma 2-5) — Q3 사진 체크는 2-6 ~ 2-8로 이어진다
export default function EyeCheck() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState(null);
  const [minutes, setMinutes] = useState(undefined);
  const [feeling, setFeeling] = useState("");
  const [symptoms, setSymptoms] = useState([]);
  const [memo, setMemo] = useState("");
  const [photo, setPhoto] = useState(null);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get("session");
    const d = loadDraft() || {};
    if (sid && d.sessionId && String(d.sessionId) !== sid) clearDraft(); // 다른 착용 기록이면 새로 시작
    const draft = sid && d.sessionId && String(d.sessionId) !== sid ? {} : d;
    setSessionId(sid ? Number(sid) : draft.sessionId || null);
    setFeeling(draft.feeling || "");
    setSymptoms(draft.symptoms || []);
    setMemo(draft.memo || "");
    setPhoto(draft.photo || null);
    setReady(true);
    api.get("/wear/history?days=1").then((h) => {
      const s = h.days[0]?.sessions?.slice(-1)[0];
      if (s && s.ended_at) setMinutes(Math.round((new Date(s.ended_at) - new Date(s.started_at)) / 60000));
    });
  }, []);

  // 답할 때마다 임시 저장 (사진 체크 다녀와도 유지)
  useEffect(() => {
    if (ready) saveDraft({ sessionId, feeling, symptoms, memo });
  }, [ready, sessionId, feeling, symptoms, memo]);

  const toggle = (s) => {
    if (s === "없음") return setSymptoms(symptoms.includes("없음") ? [] : ["없음"]);
    const next = symptoms.filter((x) => x !== "없음");
    setSymptoms(next.includes(s) ? next.filter((x) => x !== s) : [...next, s]);
  };

  const save = async () => {
    track("click", `눈 상태 저장 · ${feeling} · ${symptoms.join(",")}${photo ? ` · 사진 ${photo.score}` : ""}`);
    try {
      await api.post("/eye-checks", {
        session_id: sessionId,
        feeling,
        symptoms: symptoms.filter((s) => s !== "없음"),
        memo,
      });
      clearDraft();
      router.replace("/home");
    } catch (e) {
      setToast(e.message);
    }
  };

  const over = minutes ? minutes - 480 : 0;

  return (
    <div className="page no-tab">
      <BackHeader title="착용 종료" onBack={() => router.push("/home")} />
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
          <div className="q-title">Q3. 사진으로 눈 체크 <span className="opt">선택</span></div>
          {photo ? (
            <div className="list-item">
              <span style={{ fontSize: 22 }}>📷</span>
              <div>
                <div className="small bold">충혈도 <span style={{ color: LEVEL_COLOR[photo.level] }}>{photo.score} · {photo.level}</span></div>
                <div className="xs muted">사진 체크 완료</div>
              </div>
              <div className="row" style={{ marginLeft: "auto" }}>
                <button className="chip" style={{ height: 30, fontSize: 12 }} onClick={() => router.push(`/eye-analysis/${photo.id}`)}>결과</button>
                <button className="chip" style={{ height: 30, fontSize: 12 }} onClick={() => router.push(`/eye-drops?photo=${photo.id}`)}>안약</button>
              </div>
            </div>
          ) : (
            <button className="list-item" onClick={() => { track("click", "Q3 사진으로 눈 체크"); router.push("/eye-photo"); }}>
              <span style={{ fontSize: 22 }}>📷</span>
              <div><div className="small bold">사진 한 장으로 충혈도를 확인해요</div><div className="xs muted">AI가 충혈 · 건조 징후를 분석해 맞춤 안약을 알려 드려요</div></div>
              <span className="chev">›</span>
            </button>
          )}
        </div>
        <div className="q">
          <div className="q-title">Q4. 메모 <span className="opt">선택</span></div>
          <textarea className="textarea" value={memo} maxLength={300} onChange={(e) => setMemo(e.target.value)} placeholder="예) 오후부터 뻑뻑했어요" />
        </div>
        <button className="btn primary section" disabled={!feeling} onClick={save}>저장</button>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

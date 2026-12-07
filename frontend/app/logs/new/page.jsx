"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, LensThumb, Loading, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { md } from "@/lib/format";
import { track } from "@/lib/track";

const COMFORT = ["편했어요", "보통이에요", "불편했어요"];
const HOURS = ["4시간 미만", "4~6시간", "6~8시간", "8시간 이상"];
const ISSUES = ["건조함", "뻑뻑함", "이물감", "흐릿함", "충혈", "없었어요"];
const COLOR = ["만족", "보통", "아쉬움"];

// 렌즈 기록 쓰기 (Figma 3-2) — 필수 6문항을 모두 탭으로 답한다
export default function NewLog() {
  const router = useRouter();
  const [target, setTarget] = useState(undefined);
  const [rating, setRating] = useState(0);
  const [comfort, setComfort] = useState("");
  const [hours, setHours] = useState("");
  const [issues, setIssues] = useState(null);
  const [color, setColor] = useState("");
  const [rep, setRep] = useState(null);
  const [memo, setMemo] = useState("");
  const [toast, setToast] = useState("");
  const [startedAt] = useState(Date.now());

  useEffect(() => {
    api.get("/logs/target").then((t) => {
      setTarget(t);
      if (t?.summary.frequent_symptoms.length) setIssues(t.summary.frequent_symptoms.filter((s) => ISSUES.includes(s)));
    });
  }, []);

  if (target === undefined) return <Loading />;
  if (target === null) {
    return (
      <div className="page no-tab">
        <BackHeader title="렌즈 기록 쓰기" />
        <div className="pad" style={{ textAlign: "center", paddingTop: 60 }}>
          <p className="muted">기록을 남길 렌즈가 없어요</p>
          <Link className="btn primary section" href="/record?tab=log">렌즈 기록 보기</Link>
        </div>
      </div>
    );
  }

  const { lens, summary } = target;
  const answered = [rating > 0, !!comfort, !!hours, issues !== null && issues.length > 0, !!color, rep !== null].filter(Boolean).length;

  const toggleIssue = (s) => {
    const cur = issues || [];
    if (s === "없었어요") return setIssues(cur.includes(s) ? [] : ["없었어요"]);
    const next = cur.filter((x) => x !== "없었어요");
    setIssues(next.includes(s) ? next.filter((x) => x !== s) : [...next, s]);
  };

  const save = async () => {
    const secs = Math.round((Date.now() - startedAt) / 1000);
    track("click", `로그 저장 · ${lens.product.name} · ★${rating} · 작성 ${secs}초`);
    try {
      await api.post("/logs", {
        lens_id: lens.id,
        rating,
        comfort,
        comfy_hours: hours,
        issues: (issues || []).filter((s) => s !== "없었어요"),
        color_satisfaction: color,
        repurchase: rep,
        memo,
      });
      router.replace("/record?tab=log");
    } catch (e) {
      setToast(e.message);
    }
  };

  const Choice = ({ list, value, onPick }) => (
    <div className="chips">
      {list.map((v) => <button key={v} className={`chip ${value === v ? "on" : ""}`} onClick={() => onPick(v)}>{v}</button>)}
    </div>
  );

  return (
    <div className="page no-tab" style={{ paddingBottom: 0 }}>
      <BackHeader title="렌즈 기록 쓰기" right={<span className="small muted">임시 저장</span>} />
      <div className="pad">
        <div className="row">
          <LensThumb src={lens.product.image_lens} color={lens.product.color_hex} size={56} />
          <div>
            <div className="bold">{lens.product.name} · {lens.product.cycle}</div>
            <div className="xs muted">{lens.opened_at ? `${md(lens.opened_at)} – ${md(lens.replace_at)}` : ""}</div>
          </div>
          <span className="badge" style={{ marginLeft: "auto" }}>{lens.status === "사용 중" ? "교체일" : "사용 완료"}</span>
        </div>

        <div className="card section">
          <div className="between"><b className="small">착용 기록 요약</b><span className="badge soft-blue">자동</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", textAlign: "center", marginTop: 12 }}>
            <div><div className="bold" style={{ fontSize: 20 }}>{summary.wear_days}일</div><div className="xs muted">착용한 날</div></div>
            <div><div className="bold" style={{ fontSize: 20 }}>{summary.avg_hours}시간</div><div className="xs muted">평균 착용</div></div>
            <div><div className="bold" style={{ fontSize: 20 }}>{summary.discomfort_count}회</div><div className="xs muted">불편 기록</div></div>
          </div>
        </div>

        <div className="q">
          <div className="q-title">이 렌즈, 전체적으로 어땠나요? <span className="req">필수</span></div>
          <div className="star-input">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} className={n <= rating ? "on" : ""} onClick={() => setRating(n)}>★</button>)}
          </div>
          <div className="xs muted">{rating ? `${rating}점` : "별을 눌러 선택해요"}</div>
        </div>
        <div className="q"><div className="q-title">착용감은 어땠나요? <span className="req">필수</span></div><Choice list={COMFORT} value={comfort} onPick={setComfort} /></div>
        <div className="q"><div className="q-title">편하게 낄 수 있었던 시간은? <span className="req">필수</span></div><Choice list={HOURS} value={hours} onPick={setHours} /></div>
        <div className="q">
          <div className="q-title">불편했던 점 (여러 개) <span className="req">필수</span></div>
          {summary.frequent_symptoms.length > 0 && <p className="xs muted" style={{ marginTop: -6, marginBottom: 10 }}>착용 기록에서 자주 남긴 증상을 미리 골라 뒀어요</p>}
          <div className="chips">
            {ISSUES.map((s) => <button key={s} className={`chip ${(issues || []).includes(s) ? "on" : ""}`} onClick={() => toggleIssue(s)}>{s}</button>)}
          </div>
        </div>
        <div className="q"><div className="q-title">발색 · 스타일은 마음에 들었나요? <span className="req">필수</span></div><Choice list={COLOR} value={color} onPick={setColor} /></div>
        <div className="q">
          <div className="q-title">다시 구매할 건가요? <span className="req">필수</span></div>
          <div className="chips">
            <button className={`chip ${rep === true ? "on" : ""}`} onClick={() => setRep(true)}>재구매할래요</button>
            <button className={`chip ${rep === false ? "on" : ""}`} onClick={() => setRep(false)}>안 살래요</button>
          </div>
        </div>
        <div className="q">
          <div className="q-title">한 줄 메모 <span className="opt">선택</span></div>
          <textarea className="textarea" maxLength={100} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예) 색은 예쁜데 오후엔 건조했어요" />
          <div className="xs muted" style={{ textAlign: "right" }}>{memo.length} / 100</div>
        </div>
      </div>
      <div className="bottom-cta" style={{ marginTop: 20 }}>
        <div className="between xs muted" style={{ marginBottom: 8 }}>
          <span>필수 6개 중 {answered}개 완료</span>
          <div className="progress" style={{ width: 120, margin: 0 }}><i style={{ width: `${(answered / 6) * 100}%`, background: "var(--blue)" }} /></div>
        </div>
        <button className="btn primary" disabled={answered < 6} onClick={save}>기록 저장</button>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

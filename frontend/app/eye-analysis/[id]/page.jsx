"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import EyePhotoView from "@/components/EyePhotoView";
import { BackHeader, Loading, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { getPhotoUrl, saveDraft } from "@/lib/eyeDraft";
import { hhmm, md } from "@/lib/format";
import { track } from "@/lib/track";

const LEVEL_COLOR = { 낮음: "var(--green)", 보통: "var(--orange)", 높음: "var(--red)" };

// 2-7 AI 눈 상태 분석 (UT용 가짜 결과)
export default function EyeAnalysis() {
  const { id } = useParams();
  const router = useRouter();
  const [r, setR] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    api.get(`/eye-photos/${id}`).then(setR);
  }, [id]);

  if (!r) return <Loading />;

  const save = async () => {
    track("click", `사진 기록에 저장 · 충혈도 ${r.score}`);
    const s = await api.post(`/eye-photos/${r.id}/save`);
    setR(s);
    saveDraft({ photo: { id: r.id, score: r.score, level: r.level } });
    setToast("사진 기록에 저장했어요");
  };

  const maxScore = 100;

  return (
    <div className="page no-tab">
      <BackHeader title="눈 상태 분석" />
      <div className="pad">
        <div className="between xs muted" style={{ marginBottom: 8 }}>
          <span>{md(r.created_at)} {hhmm(r.created_at)} · {r.side}</span>
          <span className="badge">참고용 AI 분석</span>
        </div>
        <EyePhotoView url={getPhotoUrl()} level={r.level} height={190} />
        <p className="xs muted" style={{ marginTop: 6 }}>빨간 영역 = 충혈이 보이는 부위</p>

        <div className="card section">
          <div className="between">
            <b>충혈도</b>
            <span><b style={{ fontSize: 26, color: LEVEL_COLOR[r.level] }}>{r.score}</b><span className="muted small"> / 100</span></span>
          </div>
          <div className="meter"><i style={{ left: `${r.score}%` }} /></div>
          <div className="between xs muted"><span>낮음</span><span>보통</span><span>높음</span></div>
        </div>

        <div className="card section">
          <b className="small">항목별</b>
          <div className="kv" style={{ marginTop: 6 }}><span>충혈</span><span>{r.redness}</span></div>
          <div className="kv"><span>건조 징후</span><span>{r.dryness}</span></div>
          <div className="kv"><span>붓기</span><span>{r.swelling}</span></div>
        </div>

        <div className="card section">
          <b className="small">지난 기록과 비교</b>
          <div style={{ display: "flex", gap: 18, alignItems: "flex-end", height: 110, marginTop: 10, paddingLeft: 8 }}>
            {r.history.map((h, i) => (
              <div key={i} style={{ textAlign: "center", fontSize: 11, color: "var(--gray)" }}>
                <div>{h.score}</div>
                <div style={{ width: 26, height: (h.score / maxScore) * 80, borderRadius: 6, margin: "4px auto",
                  background: h.score >= 70 ? "var(--red)" : h.score >= 40 ? "var(--orange)" : "var(--green)" }} />
                <div style={{ fontWeight: h.label === "오늘" ? 700 : 400, color: h.label === "오늘" ? "var(--dark)" : undefined }}>{h.label}</div>
              </div>
            ))}
          </div>
          <p className="xs muted" style={{ marginTop: 8 }}>권장 시간을 넘긴 날 충혈도가 높게 나타나요.</p>
        </div>

        <div className="soft xs muted section" style={{ lineHeight: 1.7 }}>
          이 결과는 의료 진단이 아니에요. 통증 · 시야 흐림이 있거나 충혈이 계속되면 안과를 방문하세요.
        </div>

        <div className="stack section">
          <button className="btn primary" onClick={() => { track("click", "증상 맞춤 안약 보기"); router.push(`/eye-drops?photo=${r.id}`); }}>
            증상 맞춤 안약 보기
          </button>
          <button className="btn outline" disabled={r.saved} onClick={save}>{r.saved ? "✓ 사진 기록에 저장됨" : "사진 기록에 저장"}</button>
          <button className="btn outline" style={{ border: "none", color: "var(--gray)" }}
            onClick={() => { saveDraft({ photo: { id: r.id, score: r.score, level: r.level } }); router.push("/eye-check"); }}>
            눈 상태 기록으로 돌아가기
          </button>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

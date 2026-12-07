"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import EyePhotoView from "@/components/EyePhotoView";
import { BackHeader, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { loadDraft, setPhotoUrl } from "@/lib/eyeDraft";
import { track } from "@/lib/track";

// 2-6 눈 사진 촬영 (UT용: 폰 카메라/갤러리로 찍되 분석은 가짜)
export default function EyePhoto() {
  const router = useRouter();
  const camRef = useRef(null);
  const galRef = useRef(null);
  const [url, setUrl] = useState(null);
  const [useSample, setUseSample] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const u = URL.createObjectURL(f);
    setUrl(u);
    setUseSample(false);
    track("click", "눈 사진 촬영 완료");
  };

  const analyze = async () => {
    setBusy(true);
    track("click", `눈 사진 분석하기 · ${useSample ? "샘플" : "촬영"}`);
    const draft = loadDraft() || {};
    try {
      // 분석하는 척 잠깐 기다림
      await new Promise((r) => setTimeout(r, 1600));
      const res = await api.post("/eye-photos", {
        symptoms: draft.symptoms || [],
        feeling: draft.feeling || null,
        has_photo: !useSample,
      });
      setPhotoUrl(useSample ? null : url);
      router.replace(`/eye-analysis/${res.id}`);
    } catch (e) {
      setToast(e.message);
      setBusy(false);
    }
  };

  const ready = url || useSample;

  return (
    <div className="page no-tab">
      <BackHeader title="눈 사진 촬영" />
      <div className="pad">
        {!ready ? (
          <div style={{ position: "relative", height: 320, borderRadius: 20, background: "#1b1c30", display: "grid", placeItems: "center", overflow: "hidden" }}>
            {/* 얼굴 위치 가이드: 얼굴 윤곽 + 두 눈 */}
            <svg width="300" height="280" viewBox="0 0 300 280">
              <ellipse cx="150" cy="150" rx="112" ry="132" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="6 6" opacity="0.45" />
              {[96, 204].map((cx) => (
                <g key={cx}>
                  <path d={`M${cx - 44} 128c26-28 62-28 88 0-26 28-62 28-88 0z`} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="7 5" />
                  <circle cx={cx} cy="128" r="15" fill="none" stroke="#fff" strokeWidth="2" opacity="0.7" />
                </g>
              ))}
              <path d="M150 150v30M138 196c8 6 16 6 24 0" fill="none" stroke="#fff" strokeWidth="2" opacity="0.3" strokeLinecap="round" />
            </svg>
            <div className="xs" style={{ position: "absolute", top: 14, left: 0, right: 0, textAlign: "center", color: "#fff", opacity: 0.85 }}>
              얼굴을 가운데 두고 두 눈을 점선에 맞춰 주세요
            </div>
            <div className="xs" style={{ position: "absolute", bottom: 14, color: "#8ee6c4", fontWeight: 700 }}>● 휴대폰은 얼굴에서 한 뼘 거리</div>
          </div>
        ) : (
          <div style={{ position: "relative" }}>
            <EyePhotoView url={useSample ? null : url} height={300} />
            {busy && (
              <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: "rgba(27,28,48,.55)", color: "#fff", display: "grid", placeItems: "center" }}>
                <div style={{ textAlign: "center" }}>
                  <div className="scan-line" />
                  <b>AI가 눈 상태를 분석하고 있어요…</b>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="soft xs" style={{ marginTop: 14, lineHeight: 1.8 }}>
          ① 렌즈를 뺀 상태로 &nbsp;② 밝은 곳에서 &nbsp;③ 얼굴 정면이 화면 가운데 오게 하고 두 눈을 크게 떠 주세요
        </div>

        {/* 폰에서는 카메라가 열리고, 노트북에서는 파일 선택이 열려요 */}
        <input ref={camRef} type="file" accept="image/*" capture="user" hidden onChange={onFile} />
        <input ref={galRef} type="file" accept="image/*" hidden onChange={onFile} />

        {!ready ? (
          <div className="stack section">
            <button className="btn primary" onClick={() => { track("click", "카메라 열기"); camRef.current?.click(); }}>📷 촬영하기</button>
            <button className="btn outline" onClick={() => galRef.current?.click()}>갤러리에서 선택</button>
            <button className="btn outline" style={{ borderStyle: "dashed", color: "var(--gray)" }}
              onClick={() => { track("click", "샘플 사진 사용"); setUseSample(true); }}>
              샘플 사진으로 체크 (UT용)
            </button>
          </div>
        ) : (
          <div className="stack section">
            <button className="btn primary" disabled={busy} onClick={analyze}>{busy ? "분석 중…" : "이 사진으로 분석하기"}</button>
            <button className="btn outline" disabled={busy} onClick={() => { setUrl(null); setUseSample(false); }}>다시 찍기</button>
          </div>
        )}
        <p className="xs muted" style={{ marginTop: 12 }}>사진은 이 기기 안에서만 보여 주고 서버에 올리지 않아요.</p>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

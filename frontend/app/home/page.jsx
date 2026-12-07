"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { EyeIcon, LensThumb, Loading, TabBar, Toast, useNow } from "@/components/ui";
import { api } from "@/lib/api";
import { hm, won, wearState } from "@/lib/format";
import { track } from "@/lib/track";

const TOP_TABS = ["추천", "신상", "베스트", "매장 혜택", "브랜드"];

export default function Home() {
  const router = useRouter();
  const [home, setHome] = useState(null);
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState("추천");
  const [toast, setToast] = useState("");
  const now = useNow(30000);

  const load = useCallback(async () => {
    const [h, p] = await Promise.all([api.get("/home"), api.get("/products")]);
    setHome(h);
    setProducts(p);
  }, []);

  useEffect(() => {
    load().catch((e) => setToast(e.message));
  }, [load]);

  const endWear = async () => {
    track("click", "홈 위젯 · 착용 종료");
    try {
      const s = await api.post("/wear/end");
      router.push(`/eye-check?session=${s.id}`);
    } catch (e) {
      setToast(e.message);
    }
  };

  if (!home) return <Loading />;

  const wear = home.wear;
  const minutes = wear ? Math.max(0, Math.floor((now - new Date(wear.started_at).getTime()) / 60000)) : 0;
  const st = wear ? wearState(minutes, wear.recommended_hours) : null;
  const left = wear ? wear.recommended_hours * 60 - minutes : 0;
  const recommended = products.filter((p) => p.color_family === "브라운").slice(0, 4);
  const best = products.filter((p) => p.best_rank).sort((a, b) => a.best_rank - b.best_rank);
  const fresh = products.filter((p) => p.is_new);
  const dDay = home.in_use?.d_day;

  return (
    <div className="page">
      <div className="topbar">
        <div className="header" style={{ paddingLeft: 20 }}>
          <span className="logo">WINC</span>
          <span className="store-pick">{home.store_name} ▾</span>
          <Link href="/store" className="icon-btn" aria-label="검색">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B1C30" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" strokeLinecap="round" /></svg>
          </Link>
        </div>
        <div className="toptabs">
          {TOP_TABS.map((t) => (
            <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
      </div>

      <div className="pad">
        {/* 메인 배너 */}
        <Link href="/store" onClick={() => track("click", "홈 메인 배너")}
          style={{ display: "block", position: "relative", marginTop: 16, borderRadius: 18, overflow: "hidden", aspectRatio: "676 / 346", background: "#e3e6ff" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/banner.jpg" alt="WINC 신상 컬러 렌즈" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          <div style={{ position: "absolute", left: 18, top: 18, color: "var(--navy)" }}>
            <div className="xs" style={{ fontWeight: 700, color: "var(--blue)" }}>이번 주 신상</div>
            <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.35, marginTop: 4 }}>눈에 맞춘<br />데일리 컬러 렌즈</div>
            <div className="xs" style={{ marginTop: 6, opacity: 0.8 }}>매장 픽업 예약 시 렌즈통 증정</div>
          </div>
        </Link>

        {/* 픽업 완료 알림 → 방금 받은 렌즈 바로 개봉 */}
        {home.new_lens && (
          <Link href={`/lenses/${home.new_lens.id}`} className="card between"
            style={{ marginTop: 16, borderColor: "var(--blue)", background: "var(--blue-soft)" }}
            onClick={() => track("click", `홈 · 방금 받은 렌즈 개봉하기 · ${home.new_lens.product.name}`)}>
            <div className="row">
              <LensThumb src={home.new_lens.product.image_lens} color={home.new_lens.product.color_hex} size={48} />
              <div>
                <div className="xs" style={{ color: "var(--blue)", fontWeight: 700 }}>🔔 픽업 완료</div>
                <div className="bold small">{home.new_lens.product.name}을 받았어요</div>
                <div className="xs muted">개봉하면 교체일을 알려 드려요</div>
              </div>
            </div>
            <span className="btn blue sm" style={{ width: "auto", padding: "0 12px", whiteSpace: "nowrap" }}>개봉하기</span>
          </Link>
        )}

        {/* 내 렌즈 보관함 */}
        <Link href="/record?tab=box" className="soft between" style={{ marginTop: 16 }}>
          <div className="row">
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "#fff", display: "grid", placeItems: "center", fontSize: 18 }}>📦</div>
            <div>
              <div className="bold">내 렌즈 보관함</div>
              <div className="row xs muted" style={{ marginTop: 2 }}>
                <span className="badge soft-blue">사용 중 {home.counts["사용 중"]}</span>
                <span className="badge">미개봉 {home.counts["미개봉"]}</span>
              </div>
            </div>
          </div>
          <span className="muted">›</span>
        </Link>

        {/* 내 렌즈 관리 */}
        <div className="card section">
          <div className="between" style={{ marginBottom: 12 }}>
            <span className="bold">내 렌즈 관리</span>
            <span className="xs muted">{home.in_use ? `${home.in_use.product.name} · ${wear ? "착용 중" : "사용 중"}` : "사용 중인 렌즈 없음"}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button className="soft" style={{ textAlign: "center", background: "var(--blue-soft)" }}
              onClick={() => { track("click", "홈 · 착용 시작"); router.push(wear ? "/wear/timer" : "/wear/start"); }}>
              <div style={{ fontSize: 20 }}>👁</div>
              <div className="bold" style={{ marginTop: 4 }}>{wear ? "착용 타이머" : "착용 시작"}</div>
              <div className="xs muted">착용 · 눈 상태</div>
            </button>
            <button className="soft" style={{ textAlign: "center", background: "var(--blue-soft)" }}
              onClick={() => { track("click", "홈 · 로그 작성"); router.push("/logs/new"); }}>
              <div style={{ fontSize: 20 }}>✎</div>
              <div className="bold" style={{ marginTop: 4 }}>렌즈 기록 쓰기</div>
              <div className="xs muted">다 쓴 렌즈 · 재구매</div>
            </button>
          </div>
        </div>

        {/* 착용 위젯 */}
        <div className="section">
          {wear ? (
            <div className={`wear-card ${st.key}`}>
              <div className="row">
                <EyeIcon state={st.key} size={52} />
                <div>
                  <div className="bold" style={{ fontSize: 17 }}>{st.label} · 착용 {hm(minutes)}</div>
                  <div className="xs muted" style={{ marginTop: 2 }}>
                    {wear.lens.product.name} · {left > 0 ? `권장 ${wear.recommended_hours}시간까지 ${hm(left)}` : `권장보다 ${hm(-left)} 더 꼈어요`}
                  </div>
                </div>
              </div>
              <div className="progress"><i style={{ width: `${Math.min(100, st.ratio * 100)}%`, background: st.color }} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className="btn primary sm" onClick={endWear}>착용 종료</button>
                <Link className="btn outline sm" href="/wear/timer">타이머 보기</Link>
              </div>
            </div>
          ) : (
            <div className="wear-card idle">
              <div className="row">
                <EyeIcon state="rest" size={52} />
                <div>
                  <div className="bold" style={{ fontSize: 17 }}>착용 중인 렌즈가 없어요</div>
                  <div className="xs muted" style={{ marginTop: 2 }}>렌즈를 끼면 착용 시간을 챙겨 드려요</div>
                </div>
              </div>
              <button className="btn blue sm" style={{ marginTop: 14 }} onClick={() => { track("click", "홈 위젯 · 착용 시작"); router.push("/wear/start"); }}>착용 시작</button>
            </div>
          )}
        </div>

        {/* 교체 임박 → 재픽업 */}
        {home.in_use && dDay !== null && dDay <= 7 && (
          <div className="soft section between">
            <div>
              <div className="bold small">{home.in_use.product.name} 교체까지 D-{Math.max(dDay, 0)}</div>
              <div className="xs muted">같은 도수 · 같은 매장으로 바로 예약</div>
            </div>
            <Link className="btn outline sm" style={{ width: "auto", padding: "0 14px" }} href={`/products/${home.in_use.product.id}?reserve=1&l=${home.in_use.sph_left}&r=${home.in_use.sph_right}`}>다시 픽업 ›</Link>
          </div>
        )}

        {/* 바로가기 */}
        <div className="section" style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", textAlign: "center" }}>
          {[["📋", "예약 가이드", "/store"], ["🎁", "매장 혜택", "/store"], ["👁", "내 눈 정보", "/my"],
            ["📊", "주간 리포트", "/record?tab=calendar"], ["💧", "안약", "/eye-drops"]].map(([icon, label, href]) => (
            <Link key={label} href={href} className="xs" onClick={() => track("click", `홈 바로가기 · ${label}`)}>
              <div style={{ width: 48, height: 48, borderRadius: 16, background: "var(--bg-soft)", display: "grid", placeItems: "center", fontSize: 20, margin: "0 auto 6px" }}>{icon}</div>
              {label}
            </Link>
          ))}
        </div>

        {/* 맞춤 추천 */}
        <div className="section">
          <div className="section-title"><h2>{home.user_name}님 눈에 맞춘 추천</h2><Link href="/store">전체 ›</Link></div>
          <p className="xs muted" style={{ marginTop: -6, marginBottom: 12 }}>내 눈 정보(밝은 갈색 · 웜톤) + 착용 기록(건조함 잦음) 기준</p>
          <div className="hscroll">
            {recommended.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </div>

        <div className="section">
          <div className="section-title"><h2>실시간 베스트</h2></div>
          <div className="stack">
            {best.map((p) => (
              <Link key={p.id} href={`/products/${p.id}`} className="row">
                <b style={{ width: 18, color: "var(--blue)" }}>{p.best_rank}</b>
                <LensThumb src={p.image_lens} color={p.color_hex} size={56} />
                <div>
                  <div className="small" style={{ fontWeight: 500 }}>{p.name}</div>
                  <div className="xs muted">★{p.rating} · 리뷰 {p.review_count.toLocaleString()}</div>
                  <div className="small bold">{won(p.price)}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="soft section">
          <div className="bold small">OO안경 신촌점 단독 혜택</div>
          <div className="xs muted" style={{ marginTop: 4 }}>픽업 예약 시 렌즈통 증정 · 2+1 이벤트</div>
        </div>

        <div className="section">
          <div className="section-title"><h2>이번 주 신상</h2></div>
          <div className="hscroll">{fresh.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>

        <p className="xs muted" style={{ margin: "32px 0 8px" }}>(주)윙크컴퍼니 · 사업자 정보 · 이용약관 · 개인정보처리방침</p>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
      <TabBar />
    </div>
  );
}

function ProductCard({ p }) {
  return (
    <Link href={`/products/${p.id}`} className="pcard">
      <LensThumb src={p.image_pack} color={p.color_hex} size={136} />
      <div className="brand">{p.brand}</div>
      <div className="name">{p.name}</div>
      <div className="price">{won(p.price)}</div>
      <div className="xs muted">★{p.rating} ({p.review_count.toLocaleString()})</div>
    </Link>
  );
}

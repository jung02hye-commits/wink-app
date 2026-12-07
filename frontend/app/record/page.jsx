"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LensThumb, Loading, TabBar } from "@/components/ui";
import { api } from "@/lib/api";
import { hm, hhmm, md, mdw, stars, weekday, powerLine } from "@/lib/format";
import { track } from "@/lib/track";

const TABS = [["box", "보관함"], ["calendar", "착용 캘린더"], ["log", "렌즈 기록"]];

export default function Record() {
  const [tab, setTab] = useState(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    setTab(TABS.some(([k]) => k === t) ? t : "box");
  }, []);

  const change = (k) => {
    setTab(k);
    window.history.replaceState(null, "", `/record?tab=${k}`);
  };

  return (
    <div className="page">
      <div className="topbar">
        <div className="header" style={{ paddingLeft: 20 }}><h1>기록</h1></div>
        <div className="segtabs">
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? "on" : ""} onClick={() => change(k)}>{label}</button>
          ))}
        </div>
      </div>
      {tab === "box" && <Box />}
      {tab === "calendar" && <Calendar />}
      {tab === "log" && <Logs />}
      <TabBar />
    </div>
  );
}

function Box() {
  const [lenses, setLenses] = useState(null);
  const [filter, setFilter] = useState("전체");
  useEffect(() => {
    api.get("/lenses").then(setLenses);
  }, []);
  if (!lenses) return <Loading />;
  const count = (s) => lenses.filter((l) => l.status === s).length;
  const shown = filter === "전체" ? lenses : lenses.filter((l) => l.status === filter);

  return (
    <div className="pad" style={{ paddingTop: 16 }}>
      <div className="chips">
        {["전체", "사용 중", "미개봉", "사용 완료"].map((s) => (
          <button key={s} className={`chip ${filter === s ? "on" : ""}`} onClick={() => setFilter(s)}>
            {s}{s !== "전체" && ` ${count(s)}`}
          </button>
        ))}
      </div>
      <p className="xs muted" style={{ margin: "14px 0 10px" }}>윙크에서 픽업한 렌즈는 자동으로 등록돼요</p>
      <div className="stack">
        {shown.map((l) => (
          <Link key={l.id} href={`/lenses/${l.id}`} className="list-item"
            style={l.is_new ? { borderColor: "var(--blue)", background: "var(--blue-soft)" } : undefined}>
            <LensThumb src={l.product.image_lens} color={l.product.color_hex} size={52} />
            <div style={{ minWidth: 0 }}>
              <div className="row">
                <span className="bold small">{l.product.name}</span>
                <span className={`badge ${l.status === "사용 중" ? "soft-blue" : ""}`}>{l.status}</span>
                {l.is_new && <span className="badge blue">NEW · 방금 받음</span>}
              </div>
              <div className="xs muted" style={{ marginTop: 3 }}>
                {l.product.cycle} · {powerLine(l)} · {l.quantity}{l.product.cycle === "원데이" ? "쌍" : "쌍"}
              </div>
              <div className="xs muted">
                {l.status === "사용 중" && l.d_day !== null ? `교체까지 D-${Math.max(l.d_day, 0)} · ${md(l.replace_at)} 교체` :
                  l.pickup_date ? `${md(l.pickup_date)} 픽업${l.store ? ` · ${l.store.name}` : ""}` : ""}
              </div>
              {l.is_new && <div className="xs bold" style={{ color: "var(--blue)", marginTop: 2 }}>눌러서 개봉하기 ›</div>}
            </div>
            <span className="chev">›</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

const FEEL_COLOR = { 편안: "#34C38F", 괜찮음: "#8ED9B9", 보통: "#F5C04A", 불편: "#F5A623", 아픔: "#F0506E" };

function Calendar() {
  const [data, setData] = useState(null);
  const [sel, setSel] = useState(null);
  useEffect(() => {
    api.get("/wear/history?days=7").then((d) => {
      setData(d);
      const worn = d.days.filter((x) => x.minutes > 0);
      setSel(worn.length ? worn[worn.length - 1].date : d.days[d.days.length - 1].date);
    });
  }, []);
  if (!data) return <Loading />;
  const max = Math.max(10 * 60, ...data.days.map((d) => d.minutes));
  const day = data.days.find((d) => d.date === sel);

  return (
    <div className="pad" style={{ paddingTop: 16 }}>
      <div className="between"><b>최근 7일</b><span className="xs muted">막대 = 착용 시간 · 색 = 눈 상태</span></div>
      <div className="bars">
        {data.days.map((d) => (
          <button key={d.date} className={`bar ${sel === d.date ? "sel" : ""}`} onClick={() => setSel(d.date)}>
            <span className="xs" style={{ color: d.over ? "var(--red)" : "var(--gray)" }}>{d.minutes ? `${(d.minutes / 60).toFixed(1)}` : "-"}</span>
            <i style={{ height: `${Math.max(4, (d.minutes / max) * 110)}px`, background: d.feeling ? FEEL_COLOR[d.feeling] : "var(--line)", outline: sel === d.date ? "2px solid var(--dark)" : "none" }} />
            <b style={{ fontWeight: sel === d.date ? 700 : 400 }}>{weekday(d.date)}</b>
          </button>
        ))}
      </div>
      <div className="legend" style={{ marginTop: 12 }}>
        {Object.entries(FEEL_COLOR).map(([k, c]) => <span key={k} style={{ "--c": c }}>{k}</span>)}
      </div>

      {day && (
        <div className="card section">
          <div className="bold">{mdw(day.date)}</div>
          {day.sessions.length === 0 ? (
            <p className="small muted" style={{ marginTop: 8 }}>착용 기록이 없어요</p>
          ) : (
            <>
              <div className="kv" style={{ marginTop: 8 }}><span>렌즈</span><span>{day.sessions[0].lens}</span></div>
              {day.sessions.map((s, i) => (
                <div key={i} className="kv"><span>착용</span><span>{hhmm(s.started_at)} – {s.ended_at ? hhmm(s.ended_at) : "착용 중"}</span></div>
              ))}
              <div className="kv"><span>권장 대비</span>
                <span style={{ color: day.over ? "var(--red)" : "var(--green)" }}>{day.over ? `+${hm(day.minutes - 480)} 초과` : "권장 시간 이내"}</span>
              </div>
              {day.feeling && (
                <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>
                  <span className="badge" style={{ background: FEEL_COLOR[day.feeling], color: "#fff" }}>{day.feeling}</span>
                  {day.symptoms.map((s) => <span key={s} className="badge red">{s}</span>)}
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className="soft section">
        <div className="bold small">이번 주 요약</div>
        <div className="small" style={{ marginTop: 6 }}>
          평균 {data.summary.avg_hours}시간 · 권장 초과 {data.summary.over_days}일 · 불편 기록 {data.summary.discomfort}회
        </div>
      </div>
    </div>
  );
}

const SORTS = [["latest", "최신순"], ["rating_desc", "별점 높은순"], ["rating_asc", "별점 낮은순"]];

function Logs() {
  const [logs, setLogs] = useState(null);
  const [filter, setFilter] = useState("전체");
  const [sort, setSort] = useState("latest");
  const [sortOpen, setSortOpen] = useState(false);

  useEffect(() => {
    api.get(`/logs?filter=${encodeURIComponent(filter)}&sort=${sort}`).then(setLogs);
  }, [filter, sort]);

  return (
    <div className="pad" style={{ paddingTop: 16 }}>
      <div className="between">
        <b>사용한 렌즈 {logs ? logs.length : 0}개</b>
        <div style={{ position: "relative" }}>
          <button className="small" onClick={() => setSortOpen(!sortOpen)}>{SORTS.find(([k]) => k === sort)[1]} ▾</button>
          {sortOpen && (
            <div className="card" style={{ position: "absolute", right: 0, top: 28, zIndex: 5, padding: 6, width: 130, boxShadow: "0 8px 24px rgba(0,0,0,.1)" }}>
              {SORTS.map(([k, label]) => (
                <button key={k} className="small" style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", fontWeight: sort === k ? 700 : 400, color: sort === k ? "var(--blue)" : undefined }}
                  onClick={() => { track("click", `정렬 · ${label}`); setSort(k); setSortOpen(false); }}>{label}</button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="chips" style={{ marginTop: 12 }}>
        {["전체", "재구매 O", "재구매 X"].map((f) => (
          <button key={f} className={`chip ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>
      <div className="stack" style={{ marginTop: 14 }}>
        {!logs ? <Loading /> : logs.map((g) => (
          <Link key={g.id} href={`/logs/${g.id}`} className="list-item">
            <LensThumb src={g.product.image_lens} color={g.product.color_hex} size={52} />
            <div style={{ minWidth: 0 }}>
              <div className="row">
                <span className="bold small">{g.product.name}</span>
                <span className="badge">{g.repurchase ? "재구매 O" : "재구매 X"}</span>
              </div>
              <div className="stars small">{stars(g.rating)}</div>
              <div className="xs muted">{g.period}</div>
              <div className="xs" style={{ fontWeight: 500 }}>{g.issues.length ? g.issues.join(" · ") : "불편 없음"}</div>
            </div>
            <span className="chev">›</span>
          </Link>
        ))}
      </div>
      <Link className="btn primary" style={{ marginTop: 16 }} href="/logs/new" onClick={() => track("click", "렌즈 기록 · 로그 작성")}>렌즈 기록 쓰기</Link>
    </div>
  );
}

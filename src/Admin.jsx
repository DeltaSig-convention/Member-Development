/* HQ Admin — mockup of the staff page for managing what members see.
   Edits here update the member dashboard in this browser immediately.
   In production each item is a Salesforce record (Events__c for featured
   programs, challenges and announcements; Portal_Forms__c for reward
   requests) and this page reads and writes them through the connector. */
import { useMemo, useState } from "react";
import {
  LayoutDashboard, Star, Zap, Megaphone, Gift, Inbox, Plus, Pencil, Copy, Trash2, X, Eye, ArrowLeft,
  Shield, RotateCcw, Users, Calendar, CheckCircle2, Clock, ExternalLink, Bell,
} from "lucide-react";
import { BRAND, PILLARS, PROGRAMS, TIERS, BADGES, REWARD_DROPS, TIER_PERKS } from "./config/program.js";
import { buildMemberSummary, audienceContext, matchesAudience, contentKind, isLiveOn } from "./lib/engine.js";
import { SOURCES } from "./lib/loadMember.js";

const h = (x) => ({ fontFamily: "'Montserrat',sans-serif", fontWeight: 600, ...x });
const hB = (x) => ({ fontFamily: "'Montserrat',sans-serif", fontWeight: 700, ...x });
const bd = (x) => ({ fontFamily: "'Lato',sans-serif", fontWeight: 400, ...x });
const fmt = (d) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—");
const addDays = (d, n) => new Date(new Date(`${d}T12:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);
const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const PILLAR = Object.fromEntries(PILLARS.map((p) => [p.key, p]));
const TIER = Object.fromEntries(TIERS.map((t) => [t.key, t]));

const PROGRAM_OPTIONS = [
  ["", "—"],
  [PROGRAMS.careerAccelerator, "Career Accelerator"],
  [PROGRAMS.cei, "Civic Engagement Institute"],
  [PROGRAMS.leadershipInstitute, "Leadership Institute"],
  [PROGRAMS.dayOfService, "Day of Service"],
  ["convention", "Convention"],
];
const programLabel = (v) => PROGRAM_OPTIONS.find(([k]) => k === v)?.[1] || v;

/* Known chapters (from the data loaded in this test site). */
const CHAPTERS = [...new Map(SOURCES.map((s) => [s.raw.contact.chapterId, s.raw.contact.chapterName])).entries()];

function audienceText(a = {}) {
  const parts = [{ all: "Everyone", undergrad: "Undergraduates", alumni: "Alumni" }[a.status || "all"]];
  if (a.notAttended) parts.push(`who haven't attended ${programLabel(a.notAttended)}`);
  if (a.attended) parts.push(`who attended ${programLabel(a.attended)}`);
  if (a.minTier) parts.push(`${TIER[a.minTier]?.label}+`);
  if (a.chapters?.length) parts.push(`in ${a.chapters.map((id) => CHAPTERS.find(([k]) => k === id)?.[1] || "1 chapter").join(", ")}`);
  return parts.join(" ");
}

export default function Admin({ content, setContent, resetContent, T, dark, today, onExit, onPreview }) {
  const [section, setSection] = useState("overview");
  const [editing, setEditing] = useState(null); // { kind, item, isNew }
  const [asOf, setAsOf] = useState(today);
  const [previewMember, setPreviewMember] = useState("quincy");

  const card = { background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, padding: 18 };
  const input = { ...bd({ fontSize: 13, color: T.text }), width: "100%", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 6, padding: "8px 10px", colorScheme: dark ? "dark" : "light", boxSizing: "border-box" };
  const btn = (primary) => ({ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 7, cursor: "pointer", border: primary ? "none" : `1px solid ${T.border}`, background: primary ? BRAND.nile : "transparent", color: primary ? "#fff" : T.text, ...h({ fontSize: 12 }) });
  const iconBtn = { background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 6, color: T.textSec, display: "inline-flex" };

  /* Every loaded member, scored once per date, for reach counts. */
  const people = useMemo(() => SOURCES.map((s) => {
    const opts = { today: asOf, content };
    const sum = buildMemberSummary(s.raw, opts);
    return { key: s.key, label: s.label, group: s.group, raw: s.raw, ctx: audienceContext(s.raw, opts), lifetime: sum.xp.lifetime, sum };
  }), [asOf, content]);
  const roster = people.filter((p) => p.group.startsWith("Beta Mu"));

  const statusOf = (start, end) => (asOf < start ? "Scheduled" : asOf > end ? "Ended" : "Live");
  const chip = (s) => {
    const c = { Live: BRAND.nileLight, Scheduled: BRAND.gold, Ended: T.textMuted, Requested: BRAND.gold, Approved: BRAND.nileLight, Completed: T.textMuted, Cancelled: "#d9534f" }[s] || T.textMuted;
    return <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 10, background: `${c}22`, color: c, ...h({ fontSize: 10, letterSpacing: "0.03em" }) }}>{s}</span>;
  };
  const kindChip = (aud) => {
    const k = contentKind(aud);
    const c = k === "org" ? BRAND.gold : "#a983c4";
    return <span style={{ padding: "2px 7px", borderRadius: 4, border: `1px dashed ${c}88`, color: c, ...h({ fontSize: 9, textTransform: "uppercase" }) }}>{k === "org" ? "Org-wide" : "Targeted"}</span>;
  };
  const reach = (aud) => {
    const n = roster.filter((p) => matchesAudience(aud, p.ctx, p.lifetime)).length;
    return `${n} of ${roster.length}`;
  };

  /* ── save helpers ── */
  const save = (kind, item, isNew) => {
    setContent((c) => {
      if (kind === "featured") {
        const list = isNew ? [...c.featured, item] : c.featured.map((x) => (x.id === item.id ? item : x));
        // Only one default at a time.
        return { ...c, featured: item.fallback ? list.map((x) => (x.id === item.id ? x : { ...x, fallback: false })) : list };
      }
      if (kind === "announcement") return { ...c, announcements: isNew ? [...c.announcements, item] : c.announcements.map((x) => (x.id === item.id ? item : x)) };
      if (kind === "timed") return { ...c, challenges: { ...c.challenges, timed: isNew ? [...c.challenges.timed, item] : c.challenges.timed.map((x) => (x.id === item.id ? item : x)) } };
      if (kind === "anchor") return { ...c, challenges: { ...c.challenges, anchor: item } };
      if (kind === "reward") return { ...c, rewards: isNew ? [...c.rewards, item] : c.rewards.map((x) => (x.id === item.id ? item : x)) };
      return c;
    });
    setEditing(null);
  };
  const remove = (kind, id) => setContent((c) => {
    if (kind === "featured") return { ...c, featured: c.featured.filter((x) => x.id !== id) };
    if (kind === "announcement") return { ...c, announcements: c.announcements.filter((x) => x.id !== id) };
    if (kind === "timed") return { ...c, challenges: { ...c.challenges, timed: c.challenges.timed.filter((x) => x.id !== id) } };
    if (kind === "reward") return { ...c, rewards: c.rewards.filter((x) => x.id !== id) };
    return c;
  });
  const setRequest = (id, status) => setContent((c) => ({ ...c, requests: c.requests.map((r) => (r.id === id ? { ...r, status, updated: asOf } : r)) }));

  const blank = {
    featured: () => ({ id: uid("featured"), priority: 2, show: [asOf, addDays(asOf, 60)], audience: { status: "all" }, eyebrow: "Featured program", title: "", sub: "", url: "", cta: "Learn more" }),
    announcement: () => ({ id: uid("announcement"), priority: 1, show: [asOf, addDays(asOf, 30)], audience: { status: "all" }, title: "", body: "", cta: "Learn more", url: "" }),
    timed: () => ({ id: uid("challenge"), title: "", desc: "", pillar: "career", need: 2, xp: 50, start: addDays(asOf, 21), end: addDays(asOf, 51), audience: { status: "all" } }),
    reward: () => ({ id: uid("reward"), name: "", cost: 500, cat: "Members-only gear", cash: 0 }),
  };

  const openRequests = content.requests.filter((r) => r.status === "Requested").length;
  const NAV = [
    ["overview", "Overview", LayoutDashboard],
    ["featured", "Featured programs", Star],
    ["challenges", "Challenges", Zap],
    ["announcements", "Announcements", Megaphone],
    ["rewards", "Rewards", Gift],
    ["requests", "Reward requests", Inbox, openRequests],
  ];

  /* ── shared table ── */
  const Table = ({ cols, rows, empty }) => (
    <div style={{ ...card, padding: 0, overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
        <thead><tr>{cols.map((c) => <th key={c} style={{ textAlign: "left", padding: "10px 14px", borderBottom: `1px solid ${T.border}`, ...h({ fontSize: 10, color: T.textMuted, letterSpacing: "0.05em", textTransform: "uppercase" }) }}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows : <tr><td colSpan={cols.length} style={{ padding: 24, textAlign: "center", ...bd({ fontSize: 13, color: T.textMuted }) }}>{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
  const td = (children, extra = {}) => <td style={{ padding: "11px 14px", borderBottom: `1px solid ${T.borderLight}`, verticalAlign: "middle", ...bd({ fontSize: 13, color: T.text }), ...extra }}>{children}</td>;
  const actionsCell = (kind, item, canDelete = true) => td(
    <div style={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
      <button title="Edit" style={iconBtn} onClick={() => setEditing({ kind, item, isNew: false })}><Pencil size={14} /></button>
      {kind !== "anchor" && <button title="Duplicate" style={iconBtn} onClick={() => setEditing({ kind, item: { ...item, id: uid(kind), title: item.title ? `${item.title} (copy)` : item.title, name: item.name ? `${item.name} (copy)` : item.name, fallback: false }, isNew: true })}><Copy size={14} /></button>}
      {canDelete && <button title="Delete" style={iconBtn} onClick={() => remove(kind, item.id)}><Trash2 size={14} /></button>}
    </div>, { width: 110 });
  const pageHead = (title, sub, kind) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
      <div><p style={hB({ fontSize: 22, color: T.text })}>{title}</p><p style={bd({ fontSize: 13, color: T.textSec, marginTop: 4, maxWidth: 640 })}>{sub}</p></div>
      {kind && <button style={btn(true)} onClick={() => setEditing({ kind, item: blank[kind](), isNew: true })}><Plus size={14} /> New</button>}
    </div>
  );

  /* ── Overview: what's live, plus a 12-month timeline ── */
  const Overview = () => {
    const start = new Date(`${asOf.slice(0, 7)}-01T12:00:00Z`);
    const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1)));
    const span = [months[0].getTime(), Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 12, 1)];
    const pct = (d) => Math.max(0, Math.min(100, ((new Date(`${d}T12:00:00Z`).getTime() - span[0]) / (span[1] - span[0])) * 100));
    const a = content.challenges.anchor;
    const rows = [
      ...content.announcements.map((x) => ({ kind: "announcement", item: x, label: x.title || "Untitled", from: x.show[0], to: x.show[1], color: "#e0a84f", Icon: Megaphone })),
      ...content.featured.map((x) => ({ kind: "featured", item: x, label: x.title || "Untitled", from: x.show[0], to: x.show[1], color: BRAND.nileLight, Icon: Star })),
      ...(a ? [{ kind: "anchor", item: a, label: a.title, from: a.showFrom, to: a.end, hot: [a.start, a.end], color: BRAND.gold, Icon: Zap }] : []),
      ...content.challenges.timed.map((x) => ({ kind: "timed", item: x, label: x.title || "Untitled", from: addDays(x.start, -(content.challenges.previewDays || 21)), to: x.end, hot: [x.start, x.end], color: PILLAR[x.pillar]?.color || BRAND.gold, Icon: Zap })),
    ].filter((r) => r.to >= months[0].toISOString().slice(0, 10));
    const live = rows.filter((r) => statusOf(r.from, r.to) === "Live").length;
    const soon = rows.filter((r) => r.from > asOf && r.from <= addDays(asOf, 60)).length;
    const budget = content.rewards.reduce((s, r) => s + (r.cash || 0) * (r.limit || 0), 0);
    const tile = (label, value, sub, onClick) => (
      <div onClick={onClick} style={{ ...card, cursor: onClick ? "pointer" : "default" }}>
        <p style={bd({ fontSize: 11, color: T.textMuted })}>{label}</p>
        <p style={hB({ fontSize: 26, color: T.text, marginTop: 2 })}>{value}</p>
        <p style={bd({ fontSize: 11, color: T.textSec })}>{sub}</p>
      </div>
    );
    return (
      <>
        {pageHead("Overview", "Everything members see that HQ schedules: featured programs, challenges and announcements. Personal content (Up Next, badges, XP) updates itself from Salesforce.")}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 18 }}>
          {tile("Live on " + fmt(asOf), live, "items members can see")}
          {tile("Starting in 60 days", soon, "scheduled items")}
          {tile("Open reward requests", openRequests, "waiting on fulfillment", () => setSection("requests"))}
          {tile("Max rewards cost / year", `$${budget.toLocaleString()}`, "limited items, if all redeemed", () => setSection("rewards"))}
        </div>
        <div style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <p style={h({ fontSize: 14, color: T.text })}>Next 12 months</p>
            <div style={{ display: "flex", gap: 14 }}>
              {[["Announcement", "#e0a84f"], ["Featured", BRAND.nileLight], ["Challenge", BRAND.gold]].map(([l, c]) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 5, ...bd({ fontSize: 11, color: T.textSec }) }}><span style={{ width: 10, height: 10, borderRadius: 2, background: c }} />{l}</span>)}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", alignItems: "center" }}>
            <div />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", borderBottom: `1px solid ${T.border}`, paddingBottom: 6 }}>
              {months.map((d) => <span key={d.toISOString()} style={h({ fontSize: 10, color: T.textMuted, textAlign: "center" })}>{d.toLocaleString("en-US", { month: "short", timeZone: "UTC" })}</span>)}
            </div>
            {rows.map((r) => (
              <div key={r.kind + r.item.id} style={{ display: "contents" }}>
                <button onClick={() => setEditing({ kind: r.kind, item: r.item, isNew: false })} style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 8px 8px 0", background: "none", border: "none", cursor: "pointer", textAlign: "left", minWidth: 0 }}>
                  <r.Icon size={13} color={r.color} style={{ flexShrink: 0 }} />
                  <span style={{ ...bd({ fontSize: 12, color: T.text }), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.label}</span>
                </button>
                <div style={{ position: "relative", height: 28, borderBottom: `1px solid ${T.borderLight}` }}>
                  <div style={{ position: "absolute", top: 9, height: 10, left: `${pct(r.from)}%`, width: `${Math.max(0.8, pct(r.to) - pct(r.from))}%`, background: `${r.color}55`, borderRadius: 5 }} />
                  {r.hot && <div style={{ position: "absolute", top: 9, height: 10, left: `${pct(r.hot[0])}%`, width: `${Math.max(0.8, pct(r.hot[1]) - pct(r.hot[0]))}%`, background: r.color, borderRadius: 5 }} />}
                  <div style={{ position: "absolute", top: 0, bottom: 0, left: `${pct(asOf)}%`, width: 1, background: "#d9534f" }} />
                </div>
              </div>
            ))}
          </div>
          <p style={bd({ fontSize: 11, color: T.textMuted, marginTop: 10 })}>Light bar = when the card shows on the dashboard. Solid bar = the challenge itself. Red line = {fmt(asOf)}. Click a row to edit.</p>
        </div>
      </>
    );
  };

  /* ── list pages ── */
  const Featured = () => (
    <>
      {pageHead("Featured programs", "One card on each member's Home. Members see the highest-priority program that's showing and matches them; the default shows when nothing else does.", "featured")}
      <Table cols={["Program", "Who sees it", "Shows", "Status", "Beta Mu reach", ""]} empty="No featured programs" rows={[...content.featured].sort((a, b) => a.priority - b.priority).map((f) => (
        <tr key={f.id}>
          {td(<><p style={h({ fontSize: 13, color: T.text })}>{f.title || "Untitled"} {f.fallback && <span style={bd({ fontSize: 10, color: BRAND.gold })}>· default</span>}</p><p style={bd({ fontSize: 11, color: T.textMuted })}>Priority {f.priority}</p></>)}
          {td(<><div style={{ marginBottom: 3 }}>{kindChip(f.audience)}</div><span style={bd({ fontSize: 12, color: T.textSec })}>{audienceText(f.audience)}</span></>)}
          {td(<span style={bd({ fontSize: 12 })}>{fmt(f.show[0])} – {fmt(f.show[1])}</span>)}
          {td(chip(statusOf(f.show[0], f.show[1])))}
          {td(reach(f.audience))}
          {actionsCell("featured", f)}
        </tr>
      ))} />
    </>
  );
  const Challenges = () => {
    const a = content.challenges.anchor;
    return (
      <>
        {pageHead("Challenges", "The annual anchor (Convince the World Week) plus timed challenges. A timed challenge appears 21 days before it starts. Progress counts actions members log inside the challenge dates.", "timed")}
        {a && (
          <div style={{ ...card, borderTop: `3px solid ${BRAND.gold}`, marginBottom: 16, display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
            <Zap size={20} color={BRAND.gold} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <p style={h({ fontSize: 10, color: BRAND.gold, letterSpacing: "0.06em" })}>ANNUAL ANCHOR</p>
              <p style={hB({ fontSize: 16, color: T.text })}>{a.title}</p>
              <p style={bd({ fontSize: 12, color: T.textSec })}>{fmt(a.start)} – {fmt(a.end)} · shows from {fmt(a.showFrom)} · {a.tiers.map((t) => `${t.label} +${t.xp}`).join(" · ")}</p>
            </div>
            {chip(statusOf(a.start, a.end))}
            <button style={btn(false)} onClick={() => setEditing({ kind: "anchor", item: a, isNew: false })}><Pencil size={13} /> Edit</button>
          </div>
        )}
        <Table cols={["Challenge", "Who sees it", "Dates", "Status", "Reward", ""]} empty="No timed challenges" rows={[...content.challenges.timed].sort((x, y) => (x.start < y.start ? -1 : 1)).map((c) => (
          <tr key={c.id}>
            {td(<><p style={h({ fontSize: 13, color: T.text })}>{c.title || "Untitled"}</p><p style={bd({ fontSize: 11, color: T.textMuted })}>{c.desc}</p></>)}
            {td(<><div style={{ marginBottom: 3 }}>{kindChip(c.audience)}</div><span style={bd({ fontSize: 12, color: T.textSec })}>{audienceText(c.audience)}</span></>)}
            {td(<span style={bd({ fontSize: 12 })}>{fmt(c.start)} – {fmt(c.end)}</span>)}
            {td(chip(statusOf(c.start, c.end)))}
            {td(<span style={{ color: PILLAR[c.pillar]?.color }}>{c.need} {PILLAR[c.pillar]?.label} actions · +{c.xp} XP</span>)}
            {actionsCell("timed", c)}
          </tr>
        ))} />
      </>
    );
  };
  const Announcements = () => (
    <>
      {pageHead("Announcements", "Big updates shown as a banner at the top of Home: registration opening, Convention news, deadlines. Every live announcement that matches a member shows, highest priority first.", "announcement")}
      <Table cols={["Announcement", "Who sees it", "Shows", "Status", "Beta Mu reach", ""]} empty="No announcements" rows={content.announcements.map((x) => (
        <tr key={x.id}>
          {td(<><p style={h({ fontSize: 13, color: T.text })}>{x.title || "Untitled"}</p><p style={{ ...bd({ fontSize: 11, color: T.textMuted }), maxWidth: 360, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.body}</p></>)}
          {td(<><div style={{ marginBottom: 3 }}>{kindChip(x.audience)}</div><span style={bd({ fontSize: 12, color: T.textSec })}>{audienceText(x.audience)}</span></>)}
          {td(<span style={bd({ fontSize: 12 })}>{fmt(x.show[0])} – {fmt(x.show[1])}</span>)}
          {td(chip(statusOf(x.show[0], x.show[1])))}
          {td(reach(x.audience))}
          {actionsCell("announcement", x)}
        </tr>
      ))} />
    </>
  );
  const Rewards = () => {
    const total = content.rewards.reduce((s, r) => s + (r.cash || 0) * (r.limit || 0), 0);
    return (
      <>
        {pageHead("Rewards", "The points catalog. Limits cap how many exist per program year; drops set when limited items release; tier locks reserve items for higher tiers.", "reward")}
        <div style={{ ...card, marginBottom: 14, display: "flex", gap: 16, flexWrap: "wrap" }}>
          <p style={h({ fontSize: 12, color: T.textSec, width: "100%" })}>Tier perks (automatic, never cost points)</p>
          {TIER_PERKS.map((p) => <div key={p.tier} style={{ flex: "1 1 180px" }}><p style={h({ fontSize: 12, color: TIER[p.tier].color })}>{TIER[p.tier].label} · {TIER[p.tier].min.toLocaleString()} XP</p><p style={bd({ fontSize: 12, color: T.textSec })}>{p.perk}</p></div>)}
        </div>
        <Table cols={["Reward", "Points", "Limit / yr", "Drop", "Tier", "Cash cost", "Max / yr", ""]} empty="No rewards" rows={content.rewards.map((r) => (
          <tr key={r.id}>
            {td(<><p style={h({ fontSize: 13, color: T.text })}>{r.name || "Untitled"}</p><p style={bd({ fontSize: 11, color: T.textMuted })}>{r.cat}</p></>)}
            {td(r.cost.toLocaleString())}
            {td(r.limit || "—")}
            {td(REWARD_DROPS.find((d) => d.key === r.drop)?.label.replace(" drop", "") || "—")}
            {td(r.minTier ? TIER[r.minTier].label : "—")}
            {td(r.cash != null ? `$${r.cash}` : "—")}
            {td(r.limit && r.cash ? `$${(r.limit * r.cash).toLocaleString()}` : "—")}
            {actionsCell("reward", r)}
          </tr>
        ))} />
        <p style={bd({ fontSize: 12, color: T.textSec, marginTop: 10 })}>If every limited item is redeemed: <strong>${total.toLocaleString()}</strong> a year in cash cost. Unlimited items depend on how many points members spend.</p>
      </>
    );
  };
  const Requests = () => (
    <>
      {pageHead("Reward requests", "Requests members send from the Rewards screen. Points are held until a request is completed; cancelling returns them. Fulfillment: Andrew Thomas, Membership Experience.")}
      <Table cols={["Member", "Reward", "Points", "Requested", "Status", ""]} empty="No requests yet. Redeem a reward from the member dashboard to see one arrive here." rows={[...content.requests].reverse().map((r) => (
        <tr key={r.id}>
          {td(<><p style={h({ fontSize: 13, color: T.text })}>{r.member}</p><p style={bd({ fontSize: 11, color: T.textMuted })}>{r.chapter}</p></>)}
          {td(r.reward)}
          {td(r.points.toLocaleString())}
          {td(fmt(r.date))}
          {td(chip(r.status))}
          {td(
            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              {r.status === "Requested" && <button style={btn(true)} onClick={() => setRequest(r.id, "Approved")}>Approve</button>}
              {r.status === "Approved" && <button style={btn(true)} onClick={() => setRequest(r.id, "Completed")}><CheckCircle2 size={13} /> Mark delivered</button>}
              {(r.status === "Requested" || r.status === "Approved") && <button style={btn(false)} onClick={() => setRequest(r.id, "Cancelled")}>Cancel</button>}
            </div>, { width: 220 },
          )}
        </tr>
      ))} />
    </>
  );

  /* ── editor drawer ── */
  const Editor = () => {
    const { kind, isNew } = editing;
    const [it, setIt] = useState(editing.item);
    const set = (patch) => setIt((x) => ({ ...x, ...patch }));
    const setAud = (patch) => setIt((x) => { const a = { ...(x.audience || {}), ...patch }; for (const k of Object.keys(a)) if (a[k] === "" || a[k] == null || (Array.isArray(a[k]) && !a[k].length)) delete a[k]; return { ...x, audience: a }; });
    const field = (label, el, help) => (
      <label style={{ display: "block", marginBottom: 12 }}>
        <span style={{ display: "block", marginBottom: 4, ...h({ fontSize: 11, color: T.textSec }) }}>{label}</span>
        {el}
        {help && <span style={{ display: "block", marginTop: 3, ...bd({ fontSize: 11, color: T.textMuted }) }}>{help}</span>}
      </label>
    );
    const text = (k, ph, area) => area
      ? <textarea value={it[k] || ""} placeholder={ph} onChange={(e) => set({ [k]: e.target.value })} rows={3} style={{ ...input, resize: "vertical" }} />
      : <input value={it[k] ?? ""} placeholder={ph} onChange={(e) => set({ [k]: e.target.value })} style={input} />;
    const num = (k) => <input type="number" value={it[k] ?? ""} onChange={(e) => set({ [k]: e.target.value === "" ? null : Number(e.target.value) })} style={input} />;
    const date = (val, on) => <input type="date" value={val || ""} onChange={(e) => on(e.target.value)} style={input} />;
    const select = (val, on, opts) => <select value={val ?? ""} onChange={(e) => on(e.target.value)} style={input}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
    const two = (a, b) => <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{a}{b}</div>;
    const aud = it.audience || {};
    const hasAudience = kind !== "reward";
    const titleKey = kind === "reward" ? "name" : "title";
    const valid = (it[titleKey] || "").trim() && (!it.show || it.show[0] <= it.show[1]) && (!it.start || it.start <= it.end);

    const audienceFields = hasAudience && (
      <div style={{ padding: 12, borderRadius: 8, background: T.surface, border: `1px solid ${T.borderLight}`, marginBottom: 12 }}>
        <p style={h({ fontSize: 12, color: T.text, marginBottom: 8 })}><Users size={12} style={{ verticalAlign: -1 }} /> Who sees it</p>
        {two(
          field("Members", select(aud.status || "all", (v) => setAud({ status: v }), [["all", "Everyone"], ["undergrad", "Undergraduates"], ["alumni", "Alumni"]])),
          field("Minimum tier", select(aud.minTier || "", (v) => setAud({ minTier: v }), [["", "Any tier"], ...TIERS.filter((t) => t.min > 0).map((t) => [t.key, `${t.label} and up`])])),
        )}
        {two(
          field("Hide from people who attended", select(aud.notAttended || "", (v) => setAud({ notAttended: v }), PROGRAM_OPTIONS)),
          field("Only people who attended", select(aud.attended || "", (v) => setAud({ attended: v }), PROGRAM_OPTIONS)),
        )}
        {field("Only these chapters", select(aud.chapters?.[0] || "", (v) => setAud({ chapters: v ? [v] : [] }), [["", "All chapters"], ...CHAPTERS]), "Production: pick any number of chapters.")}
        <p style={bd({ fontSize: 12, color: T.textSec })}>{kindChip(aud)} <span style={{ marginLeft: 6 }}>{audienceText(aud)} · Beta Mu reach {reach(aud)}</span></p>
      </div>
    );

    /* live preview of the card as members see it */
    const preview = (() => {
      if (kind === "featured") return (
        <div style={{ background: T.heroGrad, borderRadius: 10, padding: 18 }}>
          <p style={h({ fontSize: 10, color: BRAND.gold, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 })}>{it.eyebrow || "Featured program"}</p>
          <p style={hB({ fontSize: 17, color: "#fff", marginBottom: 6 })}>{it.title || "Program title"}</p>
          <p style={bd({ fontSize: 12, color: "rgba(255,255,255,0.75)", marginBottom: 12, lineHeight: 1.5 })}>{it.sub || "One or two sentences on why a member should go."}</p>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 6, background: BRAND.gold, color: BRAND.sphinx, ...h({ fontSize: 12 }) }}>{it.cta || "Learn more"} <ExternalLink size={11} /></span>
        </div>
      );
      if (kind === "announcement") return (
        <div style={{ ...card, borderLeft: `3px solid ${BRAND.gold}`, display: "flex", gap: 12 }}>
          <Bell size={16} color={BRAND.gold} style={{ flexShrink: 0, marginTop: 2 }} />
          <div><p style={h({ fontSize: 13, color: T.text })}>{it.title || "Announcement title"}</p><p style={bd({ fontSize: 12, color: T.textSec, margin: "3px 0 6px" })}>{it.body || "A sentence or two of detail."}</p><span style={h({ fontSize: 11, color: BRAND.gold })}>{it.cta || "Learn more"} →</span></div>
        </div>
      );
      if (kind === "timed") return (
        <div style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><div><p style={h({ fontSize: 12, color: T.text })}>{it.title || "Challenge title"}</p><p style={bd({ fontSize: 11, color: T.textSec })}>{it.desc || "Complete 2 actions…"}</p></div><span style={h({ fontSize: 11, color: PILLAR[it.pillar]?.color })}>+{it.xp || 0} XP</span></div>
          <div style={{ height: 4, background: T.borderLight, borderRadius: 2, margin: "8px 0 4px" }} /><p style={bd({ fontSize: 10, color: T.textMuted })}>Starts {fmt(it.start)} · shows from {fmt(addDays(it.start || asOf, -21))}</p>
        </div>
      );
      return null;
    })();

    return (
      <div onClick={() => setEditing(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", justifyContent: "flex-end" }}>
        <div onClick={(e) => e.stopPropagation()} style={{ width: "min(560px, 100%)", height: "100%", overflowY: "auto", background: T.card, borderLeft: `1px solid ${T.border}`, padding: 24, boxSizing: "border-box" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <p style={hB({ fontSize: 18, color: T.text })}>{isNew ? "New" : "Edit"} {{ featured: "featured program", announcement: "announcement", timed: "challenge", anchor: "annual challenge", reward: "reward" }[kind]}</p>
            <button style={iconBtn} onClick={() => setEditing(null)} aria-label="Close"><X size={18} /></button>
          </div>

          {kind === "featured" && <>
            {field("Title", text("title", "e.g. Civic Engagement Institute"))}
            {field("Label above the title", text("eyebrow", "Featured program · Recommended for you"))}
            {field("Description", text("sub", "Why a member should go, in one or two sentences", true))}
            {two(field("Button text", text("cta", "Learn more")), field("Button link", text("url", "https://")))}
            {two(field("Show from", date(it.show[0], (v) => set({ show: [v, it.show[1]] }))), field("Show until", date(it.show[1], (v) => set({ show: [it.show[0], v] }))))}
            {two(
              field("Priority", num("priority"), "1 wins over 2"),
              field("Unlocks badge", select(it.unlocks || "", (v) => set({ unlocks: v || undefined }), [["", "—"], ...BADGES.filter((b) => b.level === 3).map((b) => [b.id, b.name])])),
            )}
            <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, ...bd({ fontSize: 12, color: T.textSec }) }}><input type="checkbox" checked={!!it.fallback} onChange={(e) => set({ fallback: e.target.checked })} /> Default: show when nothing else matches</label>
          </>}

          {kind === "announcement" && <>
            {field("Title", text("title", "e.g. Convention 2027 registration is open"))}
            {field("Details", text("body", "A sentence or two", true))}
            {two(field("Button text", text("cta", "Learn more")), field("Button link", text("url", "https://")))}
            {two(field("Show from", date(it.show[0], (v) => set({ show: [v, it.show[1]] }))), field("Show until", date(it.show[1], (v) => set({ show: [it.show[0], v] }))))}
            {field("Priority", num("priority"), "1 shows first when several are live")}
          </>}

          {kind === "timed" && <>
            {field("Title", text("title", "e.g. Winter Break Career Push"))}
            {field("Description", text("desc", "e.g. Complete 2 career actions before classes start"))}
            {two(field("Pillar", select(it.pillar, (v) => set({ pillar: v }), PILLARS.map((p) => [p.key, p.label]))), field("Actions needed", num("need")))}
            {two(field("Starts", date(it.start, (v) => set({ start: v }))), field("Ends", date(it.end, (v) => set({ end: v }))))}
            {field("Bonus XP", num("xp"), "Awarded once when the member completes the challenge")}
          </>}

          {kind === "anchor" && <>
            {field("Title", text("title"))}
            {field("Description", text("desc", "", true))}
            {two(field("Week starts", date(it.start, (v) => set({ start: v }))), field("Week ends", date(it.end, (v) => set({ end: v }))))}
            {field("Show the card from", date(it.showFrom, (v) => set({ showFrom: v })), "Members see the challenge coming from this date")}
            <p style={h({ fontSize: 11, color: T.textSec, marginBottom: 6 })}>Tiers</p>
            {it.tiers.map((t, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
                <input value={t.label} onChange={(e) => set({ tiers: it.tiers.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} style={input} />
                <input type="number" value={t.need} title="Pillars needed" onChange={(e) => set({ tiers: it.tiers.map((x, j) => (j === i ? { ...x, need: Number(e.target.value), req: `${e.target.value} pillar${e.target.value === "1" ? "" : "s"}` } : x)) })} style={input} />
                <input type="number" value={t.xp} title="XP" onChange={(e) => set({ tiers: it.tiers.map((x, j) => (j === i ? { ...x, xp: Number(e.target.value) } : x)) })} style={input} />
              </div>
            ))}
            <p style={bd({ fontSize: 11, color: T.textMuted, marginBottom: 12 })}>Name · pillars needed · XP</p>
          </>}

          {kind === "reward" && <>
            {field("Reward", text("name", "e.g. Pyramid pin set"))}
            {two(field("Category", select(it.cat, (v) => set({ cat: v }), ["Members-only gear", "Access", "Experiences", "Career", "Influence", "Dues", "Legacy"].map((c) => [c, c]))), field("Points", num("cost")))}
            {two(field("Limit per year", num("limit"), "Blank = unlimited"), field("Cash cost each ($)", num("cash")))}
            {two(
              field("Released in", select(it.drop || "", (v) => set({ drop: v || undefined }), [["", "Always open"], ...REWARD_DROPS.map((d) => [d.key, `${d.label} (${d.when})`])])),
              field("Tier required", select(it.minTier || "", (v) => set({ minTier: v || undefined }), [["", "Any tier"], ...TIERS.filter((t) => t.min > 0).map((t) => [t.key, `${t.label} and up`])])),
            )}
          </>}

          {audienceFields}

          {preview && <>
            <p style={h({ fontSize: 11, color: T.textSec, margin: "6px 0 8px" })}><Eye size={12} style={{ verticalAlign: -1 }} /> How members see it</p>
            <div style={{ marginBottom: 18 }}>{preview}</div>
          </>}

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", position: "sticky", bottom: -24, background: T.card, padding: "12px 0", borderTop: `1px solid ${T.borderLight}` }}>
            <button style={btn(false)} onClick={() => setEditing(null)}>Cancel</button>
            <button style={{ ...btn(true), opacity: valid ? 1 : 0.4, cursor: valid ? "pointer" : "not-allowed" }} disabled={!valid} onClick={() => save(kind, it, isNew)}>{isNew ? "Publish" : "Save changes"}</button>
          </div>
        </div>
      </div>
    );
  };

  const VIEWS = { overview: Overview, featured: Featured, challenges: Challenges, announcements: Announcements, rewards: Rewards, requests: Requests };
  const View = VIEWS[section];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.text }}>
      <header style={{ background: BRAND.sphinx, padding: "0 20px", display: "flex", alignItems: "center", gap: 10, height: 52, position: "sticky", top: 0, zIndex: 50 }}>
        <Shield size={18} color={BRAND.gold} />
        <span style={hB({ fontSize: 15, color: "#fff" })}>Delta Sigma Phi</span>
        <span style={h({ fontSize: 13, color: "rgba(255,255,255,0.35)" })}>▴</span>
        <span style={h({ fontSize: 13, color: "rgba(255,255,255,0.85)" })}>Member Development</span>
        <span style={{ marginLeft: 6, padding: "3px 8px", borderRadius: 4, background: BRAND.gold, color: BRAND.sphinx, ...h({ fontSize: 10, letterSpacing: "0.05em" }) }}>HQ ADMIN</span>
        <button onClick={onExit} style={{ marginLeft: "auto", ...btn(false), color: "#fff", borderColor: "rgba(255,255,255,0.25)" }}><ArrowLeft size={13} /> Member dashboard</button>
      </header>
      <div style={{ display: "flex" }}>
        <nav style={{ width: 220, flexShrink: 0, borderRight: `1px solid ${T.border}`, background: T.card, minHeight: "calc(100vh - 52px)", padding: "16px 0", position: "sticky", top: 52, alignSelf: "flex-start" }}>
          {NAV.map(([k, l, Ic, badge]) => (
            <button key={k} onClick={() => setSection(k)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 20px", border: "none", cursor: "pointer", textAlign: "left", background: section === k ? `${BRAND.nile}22` : "transparent", borderRight: section === k ? `2px solid ${BRAND.nileLight}` : "2px solid transparent", color: section === k ? BRAND.nileLight : T.textSec, ...h({ fontSize: 13 }) }}>
              <Ic size={15} /> {l}{badge ? <span style={{ marginLeft: "auto", minWidth: 18, padding: "1px 6px", borderRadius: 9, background: BRAND.gold, color: BRAND.sphinx, textAlign: "center", ...h({ fontSize: 10 }) }}>{badge}</span> : null}
            </button>
          ))}
          <div style={{ margin: "20px 20px 0", paddingTop: 16, borderTop: `1px solid ${T.borderLight}` }}>
            <p style={h({ fontSize: 10, color: T.textMuted, letterSpacing: "0.06em", marginBottom: 8 })}>AS OF</p>
            <input type="date" value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)} style={input} />
            <p style={h({ fontSize: 10, color: T.textMuted, letterSpacing: "0.06em", margin: "16px 0 8px" })}>PREVIEW AS A MEMBER</p>
            <select value={previewMember} onChange={(e) => setPreviewMember(e.target.value)} style={input}>
              {[...new Set(SOURCES.map((s) => s.group))].map((g) => <optgroup key={g} label={g}>{SOURCES.filter((s) => s.group === g).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</optgroup>)}
            </select>
            <button onClick={() => onPreview(previewMember, asOf)} style={{ ...btn(true), width: "100%", justifyContent: "center", marginTop: 8 }}><Eye size={13} /> Open their dashboard</button>
            <button onClick={resetContent} style={{ ...btn(false), width: "100%", justifyContent: "center", marginTop: 16 }}><RotateCcw size={13} /> Reset demo content</button>
            <p style={bd({ fontSize: 10, color: T.textMuted, marginTop: 8, lineHeight: 1.5 })}>Mockup: changes save in this browser only. In production they save to Salesforce.</p>
          </div>
        </nav>
        <main style={{ flex: 1, minWidth: 0, padding: "24px 28px 60px", maxWidth: 1180 }}>
          {View()}
        </main>
      </div>
      {editing && <Editor />}
    </div>
  );
}

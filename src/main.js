import { SHEET_URL } from "./config.js";
import { loadAll } from "./data.js";

document.getElementById("sheet-link").href = SHEET_URL;

// Abbreviations used in the tracker. Those marked inline get a hover
// definition wherever they appear; all are listed under Reference.
const GLOSSARY = [
  ["AMI", "Area median income, the benchmark HUD uses to set income limits. The pilot serves homeowners at or below 80% of AMI.", true],
  ["ARPA", "American Rescue Plan Act of 2021, the federal pandemic relief law that paid for Pennsylvania's Whole-Home Repairs program.", true],
  ["CDBG", "Community Development Block Grant, HUD's flexible grant to States and local governments.", true],
  ["CDFI", "Community development financial institution, a mission lender certified by the Treasury's CDFI Fund.", true],
  ["CR", "Continuing resolution, a stopgap law that keeps agencies funded at current levels until full-year spending bills pass.", true],
  ["CRS", "Congressional Research Service, Congress's nonpartisan research office.", true],
  ["FY27, FY28", "Federal fiscal years 2027 and 2028. FY27 runs from Oct 1, 2026 to Sept 30, 2027.", false],
  ["HOME", "HOME Investment Partnerships program, HUD's affordable housing block grant.", true],
  ["HUD", "U.S. Department of Housing and Urban Development, which would run the pilot.", false],
  ["MilCon-VA", "The Military Construction and Veterans Affairs spending bill.", true],
  ["NOFO", "Notice of funding opportunity, the announcement that opens applications and sets the deadline.", true],
  ["OIG", "Office of Inspector General, HUD's independent auditor.", true],
  ["RRP", "EPA's Renovation, Repair and Painting rule. Firms doing work that disturbs lead paint must be certified under it.", true],
  ["SHOP", "Self-Help Homeownership Opportunity Program, a HUD grant for sweat-equity homeownership.", true],
  ["TA", "Technical assistance: training and hands-on help for grantees and the providers working with them.", true],
  ["THUD", "The Transportation, Housing and Urban Development spending bill, which funds HUD each year.", true],
];

// Draws the whole page from the Sheet's tabs (D.updates, D.questions, D.dates,
// D.readiness, D.baseline, D.watch, D.status), each an array of rows keyed by header text.
// Main tabs: Updates, Plan ahead (two sub-tabs), Reference (four sub-tabs, starting with Key dates).
function init(D) {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const isIso = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
  const pd = iso => { const [y,m,d] = iso.split("-").map(Number); return new Date(y, m-1, d); };
  const fmt = (iso, o = {month:"short", day:"numeric", year:"numeric"}) => isIso(iso) ? pd(iso).toLocaleDateString("en-US", o) : esc(iso);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  const daysTo = iso => Math.round((pd(iso) - pd(today)) / 864e5);
  const links = (label = "", urls = "") => {
    const us = urls.split(/\s*;\s*/).filter(u => /^https?:/.test(u)), ls = label.split(/\s*;\s*/).filter(Boolean);
    if (!us.length) return ls.map(esc).join(", ");
    return us.map((u, i) => `<a href="${esc(u)}">${esc(ls[i] || new URL(u).hostname.replace(/^www\./, ""))}</a>`).join(", ");
  };

  // Escape text, then mark known abbreviations with their meaning.
  const gloss = Object.fromEntries(GLOSSARY.map(([t, d]) => [t, d]));
  const abbrRe = new RegExp(`\\b(${GLOSSARY.filter(g => g[2]).map(g => g[0]).join("|")})\\b`, "g");
  const ab = s => esc(s).replace(abbrRe, t => `<abbr title="${esc(gloss[t])}">${t}</abbr>`);

  const readiness = D.readiness || [];
  const status = (D.status || [])[0] || {};
  const checked = status["Last checked"] || "";
  const checkedLine = isIso(checked) ? `Last checked ${fmt(checked)}.` : "";
  if (isIso(checked)) document.getElementById("checked").textContent = `, last checked ${pd(checked).toLocaleDateString("en-US", {month:"short", day:"numeric", year:"numeric"})}`;

  // A "Why it matters" cell may end with "Readiness: Step A; Step B." naming related checklist steps.
  const splitWhy = (w = "") => {
    const m = w.match(/\s*Readiness:\s*([^.]*)\.?\s*$/);
    return m ? [w.slice(0, m.index), m[1].split(/\s*;\s*/).filter(Boolean)] : [w, []];
  };
  const isNew = r => isIso(r["Date"]) && daysTo(r["Date"]) <= 0 && daysTo(r["Date"]) >= -7;
  // An "Update" cell may carry dated follow-ups: "... Later check (2026-12-11): newer fact."
  // They are shown as separate notes so a reader sees what changed after the original report.
  const splitChecks = (t = "") => {
    const parts = t.split(/\s*Later check(?:\s*\((\d{4}-\d{2}-\d{2})\))?:\s*/);
    const notes = [];
    for (let i = 1; i < parts.length; i += 2) notes.push({date: parts[i] || "", text: parts[i + 1] || ""});
    return [parts[0], notes];
  };

  const qStatus = name => (D.questions.find(q => q["Open question"] === name) || {})["Status"] || "Open";

  // header: finding, figures, route
  const funded = qStatus("Funding amount") === "Answered";
  const office = qStatus("Which HUD office runs it") === "Answered";
  const guidance = qStatus("Application and award criteria") === "Answered";
  // Fixed wording (no Sheet text), so innerHTML is safe here; the links point into the tracker.
  document.getElementById("lede").innerHTML = funded
    ? `Congress has funded the pilot. HUD's funding notice will open applications to States and local governments, with nonprofit repair providers taking part as their subrecipients. This tracker <a href="#updates">checks daily for the notice and its deadlines</a> and lists <a href="#readiness">what you can prepare now</a>.`
    : `Nothing to apply for yet. Congress created the pilot on July 11, 2026 but hasn't funded it. Once it does, HUD can invite States and local governments to apply, with nonprofit repair providers taking part as their subrecipients. This tracker <a href="#updates">checks daily for that funding</a> and lists <a href="#readiness">what you can prepare now</a>.`;

  const updates = [...D.updates].sort((a, b) => b["Date"].localeCompare(a["Date"]));
  const upcoming = [...D.dates].filter(r => r["Date"] && r["Date"] >= today).sort((a, b) => a["Date"].localeCompare(b["Date"]));
  const nextDate = upcoming[0];
  const when = iso => { const n = daysTo(iso); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n <= 90 ? `In ${n} days` : String(pd(iso).getFullYear()); };
  document.getElementById("figs").innerHTML = `<p class="figs-h">Upcoming Key Dates</p>
    <div class="figrow">${upcoming.slice(0, 3).map((r, i) => `<a class="fig ${i === 0 ? "alert" : ""}" href="#dates" data-date="${esc(r["Date"])}" title="${esc(r["Event"])}"><b>${fmt(r["Date"], {month:"short", day:"numeric"})}</b><span>${when(r["Date"])}: ${esc(r["Event"])}</span></a>`).join("") || `<div class="fig"><span>No upcoming dates</span></div>`}</div>`;

  const stops = [
    {t:"Law signed", d:"July 11, 2026 (P.L. 119-101)", done:true},
    {t:"Congress funds it", d:funded ? "Appropriated" : "Not yet. FY27 HUD runs on stopgaps", done:funded},
    {t:"HUD sets up the program", d:!office ? "Names an office and writes guidance. Not announced yet." : guidance ? "Office named and guidance published" : "Office named; guidance not yet published", done:office},
    {t:"Funding notice (NOFO)", d:"States and local governments apply", done:false},
    {t:"2 to 10 grantees picked", d:"At most one per State, each year", done:false},
    {t:"Pilot ends", d:"October 1, 2031", done:false},
  ];
  const cur = stops.findIndex(s => !s.done);
  const route = document.getElementById("route");
  route.innerHTML = `<span class="done-line"></span>` + stops.map((s, i) => `
    <li class="stop ${s.done ? "done" : ""} ${i === cur ? "now" : ""}"><span class="dot"></span>
      <h3>${s.t}</h3><p>${s.d}</p>${i === cur ? `<span class="here">The pilot is here</span>` : ""}</li>`).join("");
  const sizeLine = () => { const el = route.querySelectorAll(".stop")[cur]; route.querySelector(".done-line").style.width = el ? el.offsetLeft + "px" : "0"; };
  const ro = new ResizeObserver(sizeLine); ro.observe(route);

  // views
  const F = {pri:"", level:"", cat:"", q:""};
  const uniq = k => [...new Set(D.updates.map(r => r[k]).filter(Boolean))].sort();
  const opt = (k, key) => `<option value="">All</option>` + uniq(k).map(v => `<option ${F[key] === v ? "selected" : ""}>${esc(v)}</option>`).join("");
  const stepLinks = steps => steps.map(s => `<a href="#readiness">${esc(s)}</a>`).join(", ");

  function vUpdates() {
    const q = F.q.toLowerCase();
    const rows = updates.filter(r => (!F.pri || r["Priority"] === F.pri) && (!F.level || r["Level"] === F.level) && (!F.cat || r["Category"] === F.cat) && (!q || Object.values(r).join(" ").toLowerCase().includes(q)));
    const newN = updates.filter(isNew).length;
    return `<div class="tools">
      <div class="seg" role="group" aria-label="Priority">${["", "Act", "Watch", "FYI"].map(p => `<button type="button" data-pri="${p}" aria-pressed="${F.pri === p}">${p || "All"}</button>`).join("")}</div>
      <label class="f">Level<select id="f-level" data-k="level">${opt("Level", "level")}</select></label>
      <label class="f">Category<select id="f-cat" data-k="cat">${opt("Category", "cat")}</select></label>
      <label class="f grow">Search<input id="f-q" type="search" data-k="q" value="${esc(F.q)}" placeholder="NOFO, Pennsylvania, CR"></label>
    </div>
    <p class="count">${rows.length} of ${updates.length} updates${newN ? `, ${newN} new this week` : ""}. ${checkedLine} <b>Act</b> means a funding notice, deadline, comment period or funding figure that needs a response.</p>
    <ol class="list">${rows.map(r => {
      const [why, steps] = splitWhy(r["Why it matters for practitioners"]);
      const [text, checks] = splitChecks(r["Update"]);
      return `<li class="item">
      <div class="when">${fmt(r["Date"], {month:"short", day:"numeric"})}<small>${isIso(r["Date"]) ? pd(r["Date"]).getFullYear() : ""}</small></div>
      <div>
        <div class="tags">${isNew(r) ? `<span class="new">New</span>` : ""}${checks.length ? `<span class="upd">Updated</span>` : ""}<span class="pri pri-${esc(r["Priority"].toLowerCase())}">${esc(r["Priority"])}</span><span>${esc(r["Level"])}</span><span>${esc(r["Category"])}</span></div>
        <p>${ab(text)}</p>
        ${checks.map(c => `<p class="fix"><b>Later check${c.date ? ` \u00b7 ${fmt(c.date, {month:"short", day:"numeric"})}` : ""}:</b> ${ab(c.text)}</p>`).join("")}
        ${why ? `<p class="why"><b>For practitioners:</b> ${ab(why)}</p>` : ""}
        <p class="meta">Source: ${links(r["Source"], r["Source URL"])}${r["Open question affected"] ? ` · Affects: <a href="#questions">${esc(r["Open question affected"])}</a>` : ""}${steps.length ? ` · Readiness: ${stepLinks(steps)}` : ""}</p>
      </div></li>`;
    }).join("") || `<li class="item"><div></div><p>No updates match these filters.</p></li>`}</ol>`;
  }

  function vDates() {
    const rows = [...D.dates].sort((a, b) => !a["Date"] ? 1 : !b["Date"] ? -1 : a["Date"].localeCompare(b["Date"]));
    return `${nextDate ? `<p class="next"><b>Next: ${fmt(nextDate["Date"])}</b>, ${ab(nextDate["Event"])}</p>` : ""}
    <ol class="list">${rows.map(r => {
      const past = r["Date"] && r["Date"] < today;
      const st = r["Status"] || "";
      return `<li class="item ${past ? "past" : ""}"${isIso(r["Date"]) ? ` id="date-${r["Date"]}"` : ""}>
        <div class="when">${r["Date"] ? fmt(r["Date"], {month:"short", day:"numeric"}) : "Not set"}<small>${isIso(r["Date"]) ? pd(r["Date"]).getFullYear() : ""}</small></div>
        <div><span class="ev">${ab(r["Event"])}</span><span class="state ${st === "Upcoming" ? "up" : st === "TBD" ? "tbd" : ""}">${esc(st)}</span>
        ${r["Why it matters for practitioners"] ? `<p class="why"><b>For practitioners:</b> ${ab(r["Why it matters for practitioners"])}</p>` : ""}
        ${r["Source"] ? `<p class="meta">Source: ${links(r["Source"], r["Source URL"])}</p>` : ""}</div></li>`;
    }).join("")}</ol>`;
  }

  function vQuestions() {
    const qs = D.questions;
    const c = s => qs.filter(q => q["Status"] === s).length;
    return `<p class="intro">What nonprofit repair providers and their state and local partners still need to know, with the best current answer. ${c("Open")} open, ${c("Partial")} partly answered, ${c("Answered")} answered.</p>
    <div class="tally">${qs.map(q => `<i class="${esc(q["Status"].toLowerCase())}" title="${esc(q["Open question"])}"></i>`).join("")}</div>
    <div class="qs">${qs.map(q => `<article class="q">
      <span class="qstat ${esc(q["Status"].toLowerCase())}">${esc(q["Status"])}</span> <span class="meta">· updated ${fmt(q["Last updated"], {month:"short", day:"numeric"})}</span>
      <h3>${ab(q["Open question"])}</h3><p>${ab(q["Current answer"])}</p>
      ${q["Source"] || q["Source URL"] ? `<p class="meta">Source: ${links(q["Source"], q["Source URL"])}</p>` : ""}</article>`).join("")}</div>`;
  }

  function vReadiness() {
    if (!readiness.length) return `<p class="intro">The readiness checklist couldn't be loaded right now. It is also in the Google Sheet's Readiness tab.</p>`;
    const related = step => updates.filter(u => splitWhy(u["Why it matters for practitioners"])[1].includes(step));
    return `<p class="intro">What nonprofit repair providers, intermediaries and statewide networks, and the State and local governments that would apply can have ready before HUD issues a funding notice. Each step follows what the law requires and will change once HUD publishes guidance.</p>
    <ol class="steps">${readiness.map(r => {
      const rel = related(r["Step"]);
      return `<li class="step"><div>
        <h3>${esc(r["Step"])}</h3>
        <div class="cols"><div><h4>What Sec. 202 says</h4><p>${ab(r["What Sec. 202 says"])}</p></div>
        <div class="ready"><h4>What to have ready</h4><p>${ab(r["What to have ready"])}</p></div></div>
        ${r["Source"] || r["Source URL"] ? `<p class="meta">Source: ${links(r["Source"], r["Source URL"])}</p>` : ""}
        ${rel.length ? `<details class="rel"><summary>Related updates (${rel.length})</summary><ul>${rel.map(u => `<li><b>${fmt(u["Date"])}</b> ${ab(splitChecks(u["Update"])[0])}</li>`).join("")}</ul></details>` : ""}
      </div></li>`;
    }).join("")}</ol>`;
  }

  const vLaw = () => `<p class="intro">Plain-language summary of Sec. 202 as enacted, codified at 42 U.S.C. 19502.</p>
    <dl class="law">${D.baseline.map(r => `<dt>${esc(r["Topic"])}</dt><dd>${ab(r["What Sec. 202 says"])}<span>${esc(r["Citation"])}</span></dd>`).join("")}</dl>`;

  const vTerms = () => `<p class="intro">Abbreviations used in this tracker. Underlined ones also show their meaning when you hover over them.</p>
    <dl class="law">${GLOSSARY.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("")}</dl>`;

  const vSources = () => `<p class="intro">A daily check searches these sources and updates the Sheet. ${checkedLine}</p>
    <ul class="list watch">${D.watch.map(r => `<li><b>${esc(r["Source"])}</b><span>${esc(r["What to watch"])}</span>${links(r["Link"], r["Source URL"])}</li>`).join("")}</ul>`;

  const V = {updates:vUpdates, dates:vDates, questions:vQuestions, readiness:vReadiness, law:vLaw, terms:vTerms, sources:vSources};
  // Main tabs and the sub-tabs inside them. Each sub-tab has its own #name, so links and bookmarks still work.
  const GROUPS = {
    updates: [["updates", "Updates"]],
    prepare: [["readiness", "Readiness checklist", "Readiness"], ["questions", "Open questions"]],
    reference: [["dates", "Key dates", "Dates"], ["law", "What the law says", "The law"], ["terms", "Abbreviations", "Terms"], ["sources", "Sources we watch", "Sources"]],
  };
  const ALIAS = {prepare:"readiness", plan:"readiness", reference:"dates", watch:"sources", glossary:"terms"};
  const groupOf = t => Object.keys(GROUPS).find(g => GROUPS[g].some(([k]) => k === t));
  const app = document.getElementById("app");
  const tab = () => { const h = location.hash.slice(1); return V[h] ? h : ALIAS[h] || "updates"; };
  const subnav = (g, t) => GROUPS[g].length < 2 ? "" : `<div class="subnav" role="navigation" aria-label="Sections in this tab">${GROUPS[g].map(([k, label, short]) => `<a href="#${k}" aria-current="${k === t ? "page" : "false"}">${short ? `<span class="full">${label}</span><span class="short">${short}</span>` : label}</a>`).join("")}</div>`;
  let focusDate = null;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function render() {
    const t = tab(), g = groupOf(t);
    document.querySelectorAll("nav a[data-tab]").forEach(a => a.setAttribute("aria-current", a.dataset.tab === g ? "page" : "false"));
    app.innerHTML = subnav(g, t) + V[t]();
    if (t === "dates" && focusDate) {
      const el = document.getElementById("date-" + focusDate);
      if (el) { el.classList.add("hl"); el.scrollIntoView({block:"center", behavior: reduce ? "auto" : "smooth"}); }
      focusDate = null;
    }
  }
  // The hero's key dates open the Key dates tab and highlight that date.
  document.getElementById("figs").addEventListener("click", e => {
    const a = e.target.closest("a[data-date]"); if (!a) return;
    focusDate = a.dataset.date;
    if (location.hash === "#dates") { e.preventDefault(); render(); }
  });
  app.addEventListener("click", e => { const b = e.target.closest("[data-pri]"); if (b) { F.pri = b.dataset.pri; render(); } });
  app.addEventListener("input", e => {
    const k = e.target.dataset.k; if (!k) return;
    F[k] = e.target.value; const pos = e.target.selectionStart; render();
    if (k === "q") { const i = document.getElementById("f-q"); i.focus(); i.setSelectionRange(pos, pos); }
  });
  addEventListener("hashchange", render);
  render(); sizeLine();
}

async function start() {
  const app = document.getElementById("app");
  const lede = document.getElementById("lede");
  app.innerHTML = `<p class="loading">Loading the latest updates&hellip;</p>`;
  lede.textContent = "Loading the latest updates…";
  try {
    const { data, stale } = await loadAll();
    init(data);
    if (stale) {
      const s = document.getElementById("status");
      const when = new Date(data.fetchedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
      s.textContent = `Showing a saved copy from ${when}. The live Sheet couldn't be reached.`;
      s.hidden = false;
    }
  } catch (err) {
    console.error(err);
    lede.textContent = "";
    app.innerHTML = `<p class="error">The tracker couldn't load right now. <a href="${SHEET_URL}" target="_blank" rel="noopener">Open the Google Sheet</a> instead, or try again later.</p>`;
  }
}

start();

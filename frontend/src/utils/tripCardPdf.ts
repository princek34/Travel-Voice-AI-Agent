import { Itinerary } from "../types/itinerary";

export interface TripCardNotes {
  destination: string;
  tagline: string;
  quick_tips: string[];
  packing_checklist: string[];
  budget_saver_tip: string;
  best_time_note: string;
  stay_summary?: {
    cheapest?: string;
    comfort?: string;
    luxury?: string;
  };
  generated_by?: string;
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHttpUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

export function buildTripCardHtml(itinerary: Itinerary, notes: TripCardNotes | null): string {
  const dest = escapeHtml(itinerary.destination);
  const currency = escapeHtml(itinerary.currency || "INR");
  const totalBudget = Number(itinerary.total_estimated_cost || 0);
  const heroUrl = safeHttpUrl(itinerary.image_url);
  const tagline = escapeHtml(
    notes?.tagline || `A curated ${itinerary.total_days}-day visual travel card for ${itinerary.destination}.`
  );
  const bestTime = escapeHtml(notes?.best_time_note || "Verify local seasonal weather before departure");

  const breakdown = itinerary.budget_breakdown;
  const budgetRows = breakdown
    ? [
        { label: "Accommodation", val: breakdown.accommodation, color: "#f59e0b" },
        { label: "Flights & Transit", val: breakdown.flights_and_transit, color: "#38bdf8" },
        { label: "Dining & Food", val: breakdown.dining_and_food, color: "#fb923c" },
        { label: "Activities & Entry", val: breakdown.activities_and_tickets, color: "#34d399" },
        { label: "Buffer (5%)", val: breakdown.emergency_buffer, color: "#a78bfa" },
      ].filter((r) => r.val > 0)
    : [];
  const maxBar = Math.max(1, ...budgetRows.map((r) => r.val));

  const landmarks = (itinerary.top_landmarks || [])
    .filter((lm) => safeHttpUrl(lm.image_url))
    .slice(0, 6);

  const daysHtml = (itinerary.days || [])
    .map((day) => {
      const actsHtml = (day.activities || [])
        .map((a) => {
          const img = safeHttpUrl(a.image_url);
          const costLabel = a.estimated_cost ? `${currency} ${Number(a.estimated_cost).toLocaleString()}` : "Free";
          return `
            <div class="act-card">
              ${
                img
                  ? `<img class="act-img" src="${escapeHtml(img)}" alt="${escapeHtml(a.title)}" />`
                  : `<div class="act-img act-placeholder">${escapeHtml((a.category || "SIGHT").toUpperCase())}</div>`
              }
              <div class="act-body">
                <div class="act-meta">
                  <span class="slot-pill">${escapeHtml(a.start_time || a.time_slot)}</span>
                  <span class="cost-pill">${costLabel}</span>
                </div>
                <div class="act-title">${escapeHtml(a.title)}</div>
                ${a.description ? `<div class="act-desc">${escapeHtml(a.description.slice(0, 125))}${a.description.length > 125 ? "…" : ""}</div>` : ""}
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <section class="day-card">
          <div class="day-header">
            <div class="day-badge">DAY ${day.day_number}</div>
            <div class="day-title-wrap">
              <div class="day-theme">${escapeHtml(day.theme)}</div>
              ${day.weather_summary ? `<div class="day-wx">${escapeHtml(day.weather_summary)}</div>` : ""}
            </div>
            <div class="day-cost">Est. ${currency} ${Number(day.day_estimated_cost || 0).toLocaleString()}</div>
          </div>
          <div class="act-grid">${actsHtml}</div>
        </section>
      `;
    })
    .join("");

  const tipsHtml = (notes?.quick_tips || [])
    .map((t) => `<li>${escapeHtml(t)}</li>`)
    .join("");

  const packHtml = (notes?.packing_checklist || [])
    .map((p) => `<div class="check-item"><span class="box">☐</span><span>${escapeHtml(p)}</span></div>`)
    .join("");

  const stay = notes?.stay_summary;
  const sourcesText =
    itinerary.data_sources && itinerary.data_sources.length > 0
      ? itinerary.data_sources.map((s) => `${escapeHtml(s.tool)}: ${escapeHtml(s.source_name)}${s.is_live ? " (Live)" : " (Est.)"}`).join(" • ")
      : "Curated Reference Estimates — verify live prices & bookings before travel";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${dest} — Visual Trip Card (Voyager AI)</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body {
    margin: 0;
    font-family: "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
    background: #0b0f17;
    color: #f8fafc;
    line-height: 1.4;
  }
  .page {
    max-width: 900px;
    margin: 0 auto;
    padding: 18px;
    background: #0b0f17;
  }
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 14px;
    margin-bottom: 14px;
    border-radius: 12px;
    background: #131a26;
    border: 1px solid #263248;
  }
  .toolbar button {
    background: linear-gradient(135deg, #06b6d4, #0ea5e9);
    color: #0b0f17;
    border: none;
    border-radius: 8px;
    padding: 8px 16px;
    font-weight: 700;
    cursor: pointer;
    font-size: 13px;
  }
  .hero {
    position: relative;
    height: 220px;
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid #2c3a52;
    background: linear-gradient(135deg, #0f172a 0%, #78350f 55%, #0e7490 100%);
    margin-bottom: 14px;
  }
  .hero img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .hero-overlay {
    position: absolute; inset: 0;
    background: linear-gradient(to top, rgba(11,15,23,0.92) 8%, rgba(11,15,23,0.38) 65%, rgba(11,15,23,0.18) 100%);
    padding: 18px 22px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .brand-pill {
    display: inline-flex; align-items: center; gap: 6px;
    width: fit-content;
    font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
    background: rgba(11,15,23,0.75); color: #fbbf24;
    border: 1px solid rgba(251,191,36,0.45);
    padding: 4px 10px; border-radius: 999px;
  }
  .hero h1 { margin: 0; font-size: 32px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; }
  .hero p { margin: 4px 0 0; font-size: 13px; color: #e2e8f0; max-width: 680px; }
  .kpi-row {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;
    margin-bottom: 14px;
  }
  .kpi {
    background: #131a26; border: 1px solid #263248; border-radius: 12px;
    padding: 10px 12px;
  }
  .kpi-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.7px; color: #94a3b8; }
  .kpi-val { font-size: 15px; font-weight: 800; color: #f8fafc; margin-top: 2px; }
  .grid-2 { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 12px; margin-bottom: 14px; }
  .card {
    background: #131a26; border: 1px solid #263248; border-radius: 14px;
    padding: 13px 15px;
    break-inside: avoid; page-break-inside: avoid;
  }
  .card-title {
    font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px;
    color: #fbbf24; margin: 0 0 10px; display: flex; align-items: center; gap: 6px;
  }
  .bar-row { margin-bottom: 7px; }
  .bar-head { display: flex; justify-content: space-between; font-size: 11px; color: #cbd5e1; margin-bottom: 3px; }
  .bar-track { height: 7px; border-radius: 99px; background: #1e293b; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 99px; }
  .stay-pill {
    padding: 7px 10px; border-radius: 9px; margin-bottom: 7px;
    font-size: 11px; border: 1px solid #263248; background: #0f1623;
  }
  .stay-pill strong { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
  .landmark-strip {
    display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px;
    margin-bottom: 14px;
    break-inside: avoid; page-break-inside: avoid;
  }
  .lm-card {
    position: relative; height: 92px; border-radius: 10px; overflow: hidden;
    border: 1px solid #2c3a52; background: #1e293b;
  }
  .lm-card img { width: 100%; height: 100%; object-fit: cover; }
  .lm-cap {
    position: absolute; inset-x: 0; bottom: 0;
    padding: 14px 6px 5px;
    background: linear-gradient(to top, rgba(11,15,23,0.92), transparent);
  }
  .lm-tag { font-size: 8px; color: #fbbf24; font-weight: 700; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lm-name { font-size: 10px; color: #fff; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .day-card {
    background: #131a26; border: 1px solid #263248; border-radius: 14px;
    padding: 12px 14px; margin-bottom: 12px;
    break-inside: avoid; page-break-inside: avoid;
  }
  .day-header {
    display: flex; align-items: center; gap: 10px;
    padding-bottom: 9px; margin-bottom: 10px;
    border-bottom: 1px solid #223047;
  }
  .day-badge {
    background: linear-gradient(135deg, #06b6d4, #0284c7);
    color: #0b0f17; font-size: 11px; font-weight: 800;
    padding: 5px 10px; border-radius: 8px; white-space: nowrap;
  }
  .day-title-wrap { flex: 1; min-width: 0; }
  .day-theme { font-size: 14px; font-weight: 700; color: #fff; }
  .day-wx { font-size: 11px; color: #94a3b8; }
  .day-cost {
    font-size: 11px; font-weight: 700; color: #34d399;
    background: rgba(16,185,129,0.12); border: 1px solid rgba(16,185,129,0.35);
    padding: 4px 9px; border-radius: 8px; white-space: nowrap;
  }
  .act-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
  .act-card {
    background: #0f1623; border: 1px solid #233046; border-radius: 10px;
    overflow: hidden;
  }
  .act-img { width: 100%; height: 84px; object-fit: cover; display: block; }
  .act-placeholder {
    display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #1e293b, #334155);
    color: #38bdf8; font-size: 10px; font-weight: 700; letter-spacing: 1px;
  }
  .act-body { padding: 8px; }
  .act-meta { display: flex; justify-content: space-between; align-items: center; gap: 4px; margin-bottom: 4px; }
  .slot-pill { font-size: 9px; font-weight: 700; color: #fbbf24; background: rgba(251,191,36,0.14); padding: 2px 6px; border-radius: 5px; }
  .cost-pill { font-size: 9px; font-weight: 700; color: #34d399; }
  .act-title { font-size: 11.5px; font-weight: 700; color: #f8fafc; margin-bottom: 3px; }
  .act-desc { font-size: 10px; color: #94a3b8; line-height: 1.35; }
  .tips-list { margin: 0; padding-left: 16px; font-size: 11px; color: #cbd5e1; }
  .tips-list li { margin-bottom: 5px; }
  .pack-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 5px; font-size: 11px; color: #e2e8f0; }
  .check-item { display: flex; align-items: center; gap: 6px; background: #0f1623; border: 1px solid #233046; border-radius: 7px; padding: 5px 8px; }
  .box { color: #38bdf8; font-weight: 700; }
  .saver {
    margin-top: 9px; padding: 8px 10px; border-radius: 9px;
    background: rgba(16,185,129,0.12); border: 1px solid rgba(16,185,129,0.35);
    font-size: 11px; color: #a7f3d0;
  }
  .footer {
    margin-top: 10px; padding: 10px 14px; border-radius: 10px;
    background: #131a26; border: 1px solid #263248;
    font-size: 9.5px; color: #94a3b8; display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  }
  .footer a { color: #38bdf8; text-decoration: none; margin-left: 8px; }
  @media print {
    .toolbar { display: none !important; }
    body, .page { background: #0b0f17 !important; padding: 0; margin: 0; max-width: 100%; }
  }
</style>
</head>
<body>
  <div class="page">
    <div class="toolbar">
      <div style="font-size:12px;color:#cbd5e1;">
        <strong>Voyager AI Visual Trip Card</strong> — Choose <em>"Save as PDF"</em> in the print dialog (enable <em>Background graphics</em> for best look).
      </div>
      <button onclick="window.print()">Download / Save PDF</button>
    </div>

    <header class="hero">
      ${heroUrl ? `<img src="${escapeHtml(heroUrl)}" alt="${dest}" />` : ""}
      <div class="hero-overlay">
        <div class="brand-pill">Voyager AI • Visual Travel Card • v${itinerary.version}</div>
        <div>
          <h1>${dest}</h1>
          <p>${tagline}</p>
        </div>
      </div>
    </header>

    <div class="kpi-row">
      <div class="kpi">
        <div class="kpi-label">Duration</div>
        <div class="kpi-val">${itinerary.total_days} Days</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Est. Total Budget</div>
        <div class="kpi-val" style="color:#38bdf8;">${currency} ${totalBudget.toLocaleString()}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Daily Avg</div>
        <div class="kpi-val" style="color:#34d399;">${currency} ${Math.round(totalBudget / Math.max(1, itinerary.total_days)).toLocaleString()}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Best Time / Weather</div>
        <div class="kpi-val" style="font-size:11px;font-weight:600;color:#fbbf24;">${bestTime}</div>
      </div>
    </div>

    ${
      landmarks.length > 0
        ? `
      <div class="landmark-strip">
        ${landmarks
          .map(
            (lm) => `
          <div class="lm-card">
            <img src="${escapeHtml(safeHttpUrl(lm.image_url) || "")}" alt="${escapeHtml(lm.name)}" />
            <div class="lm-cap">
              <div class="lm-tag">${escapeHtml(lm.tag || "Sight")}</div>
              <div class="lm-name">${escapeHtml(lm.name)}</div>
            </div>
          </div>`
          )
          .join("")}
      </div>`
        : ""
    }

    <div class="grid-2">
      <div class="card">
        <div class="card-title">💰 Visual Budget Breakdown</div>
        ${
          budgetRows.length > 0
            ? budgetRows
                .map(
                  (r) => `
              <div class="bar-row">
                <div class="bar-head"><span>${r.label}</span><span>${currency} ${Number(r.val).toLocaleString()}</span></div>
                <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.round((r.val / maxBar) * 100))}%;background:${r.color};"></div></div>
              </div>`
                )
                .join("")
            : `<div style="font-size:11px;color:#94a3b8;">Total estimate: ${currency} ${totalBudget.toLocaleString()}</div>`
        }
      </div>

      <div class="card">
        <div class="card-title">🏨 Stay Options (Shraddhalu → Luxury)</div>
        ${
          stay
            ? `
          <div class="stay-pill" style="border-color:rgba(16,185,129,0.4);">
            <strong style="color:#34d399;">🙏 Cheapest / Shraddhalu</strong>
            ${escapeHtml(stay.cheapest || "Check local dharamshalas & guest houses")}
          </div>
          <div class="stay-pill" style="border-color:rgba(56,189,248,0.4);">
            <strong style="color:#38bdf8;">🏨 Comfort / Family</strong>
            ${escapeHtml(stay.comfort || "Mid-range AC family hotels")}
          </div>
          <div class="stay-pill" style="border-color:rgba(251,191,36,0.4);margin-bottom:0;">
            <strong style="color:#fbbf24;">👑 Luxury / 5★</strong>
            ${escapeHtml(stay.luxury || "Premium heritage resorts")}
          </div>`
            : `<div style="font-size:11px;color:#94a3b8;">Check local dharamshalas, comfort hotels & luxury resorts before booking.</div>`
        }
      </div>
    </div>

    ${daysHtml}

    <div class="grid-2">
      <div class="card">
        <div class="card-title">⚡ Quick Short Notes ${notes?.generated_by ? `(${escapeHtml(notes.generated_by)})` : ""}</div>
        <ul class="tips-list">${tipsHtml || "<li>Keep ID, tickets, and emergency contacts handy.</li>"}</ul>
        ${notes?.budget_saver_tip ? `<div class="saver">💡 <strong>Budget Saver:</strong> ${escapeHtml(notes.budget_saver_tip)}</div>` : ""}
      </div>

      <div class="card">
        <div class="card-title">🎒 Packing Checklist</div>
        <div class="pack-grid">${packHtml || '<div class="check-item"><span class="box">☐</span><span>ID & Tickets</span></div>'}</div>
      </div>
    </div>

    <footer class="footer">
      <div><strong>Sources:</strong> ${sourcesText}</div>
      <div>Generated inside <strong>Voyager AI</strong></div>
    </footer>
  </div>
</body>
</html>`;
}

export function openPrintableTripCardPdf(itinerary: Itinerary, notes: TripCardNotes | null): boolean {
  const html = buildTripCardHtml(itinerary, notes);
  try {
    // Print using a hidden in-app iframe instead of opening a new browser popup window
    const existing = document.getElementById("voyager-print-frame");
    if (existing) existing.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "voyager-print-frame";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!frameDoc || !iframe.contentWindow) {
      iframe.remove();
      downloadTripCardHtml(itinerary, notes);
      return false;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        downloadTripCardHtml(itinerary, notes);
      } finally {
        setTimeout(() => iframe.remove(), 2000);
      }
    }, 800);
    return true;
  } catch {
    downloadTripCardHtml(itinerary, notes);
    return false;
  }
}

export function downloadTripCardHtml(itinerary: Itinerary, notes: TripCardNotes | null): void {
  const html = buildTripCardHtml(itinerary, notes);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `trip_card_${itinerary.destination.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

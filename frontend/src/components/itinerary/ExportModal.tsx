import React, { useEffect, useState } from "react";
import { Modal } from "../common/Modal";
import { Button } from "../common/Button";
import { Itinerary } from "../../types/itinerary";
import { Copy, Check, Download, FileText, Code, Printer, Sparkles, Loader2, LayoutGrid } from "lucide-react";
import { downloadTripCardHtml, openPrintableTripCardPdf, TripCardNotes } from "../../utils/tripCardPdf";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  itinerary: Itinerary | null;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  itinerary,
}) => {
  const [copied, setCopied] = useState(false);
  const [exportFormat, setExportFormat] = useState<"pdf" | "markdown" | "json">("pdf");
  const [cardNotes, setCardNotes] = useState<TripCardNotes | null>(null);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [popupWarning, setPopupWarning] = useState(false);

  // Fetch crisp Gemini-powered short notes for the visual trip card whenever modal opens
  useEffect(() => {
    if (!isOpen || !itinerary) return;
    let mounted = true;
    setPopupWarning(false);
    setLoadingNotes(true);
    const activitiesSummary = (itinerary.days || [])
      .flatMap((d) => (d.activities || []).map((a) => a.title))
      .slice(0, 10);

    fetch("/api/v1/itineraries/export-card-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        destination: itinerary.destination,
        total_days: itinerary.total_days,
        currency: itinerary.currency,
        total_estimated_cost: itinerary.total_estimated_cost,
        activities_summary: activitiesSummary,
        user_notes: itinerary.notes || null,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data) setCardNotes(data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingNotes(false);
      });

    return () => {
      mounted = false;
    };
  }, [isOpen, itinerary]);

  if (!itinerary) return null;

  const generateMarkdown = () => {
    const lines = [
      `# ✈️ Travel Plan: ${itinerary.destination}`,
      `**Duration:** ${itinerary.total_days} Days | **Budget:** ${itinerary.currency} ${itinerary.total_estimated_cost.toLocaleString()} | **Version:** ${itinerary.version}\n`,
    ];

    if (cardNotes?.tagline) {
      lines.push(`> ${cardNotes.tagline}\n`);
    }

    itinerary.days.forEach((d) => {
      lines.push(`## Day ${d.day_number}: ${d.theme}`);
      if (d.weather_summary) lines.push(`*${d.weather_summary}*\n`);
      d.activities.forEach((a) => {
        lines.push(`- **[${a.start_time || a.time_slot}]** ${a.title} (${a.estimated_cost ? `${itinerary.currency} ${a.estimated_cost}` : "Free"})`);
        if (a.description) lines.push(`  > ${a.description}`);
      });
      lines.push("");
    });

    if (cardNotes?.quick_tips?.length) {
      lines.push("### Quick Short Notes");
      cardNotes.quick_tips.forEach((t) => lines.push(`- ${t}`));
      lines.push("");
    }
    if (cardNotes?.packing_checklist?.length) {
      lines.push("### Packing Checklist");
      cardNotes.packing_checklist.forEach((p) => lines.push(`- [ ] ${p}`));
      lines.push("");
    }
    if (itinerary.notes) lines.push(`### Concierge Notes\n${itinerary.notes}`);
    return lines.join("\n");
  };

  const content = exportFormat === "markdown" ? generateMarkdown() : JSON.stringify(itinerary, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: exportFormat === "markdown" ? "text/markdown" : "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `itinerary_${itinerary.destination.toLowerCase().replace(/\s+/g, "_")}.${exportFormat === "markdown" ? "md" : "json"}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSavePdf = () => {
    const ok = openPrintableTripCardPdf(itinerary, cardNotes);
    setPopupWarning(!ok);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Export Visual Trip Card & PDF">
      <div className="space-y-4">
        {/* Format Selector — all options fit cleanly in one screen width on mobile */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setExportFormat("pdf")}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg font-medium px-1.5 sm:px-2.5 py-1.5 sm:py-1 text-[10px] sm:text-xs whitespace-nowrap transition-all ${
                exportFormat === "pdf"
                  ? "bg-accent-teal text-text-primary shadow-sm"
                  : "bg-bg-elevated text-text-primary border border-border-subtle hover:border-border-active/50"
              }`}
            >
              <LayoutGrid className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="sm:hidden">PDF Card</span>
              <span className="hidden sm:inline">Visual PDF Card</span>
            </button>
            <button
              type="button"
              onClick={() => setExportFormat("markdown")}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg font-medium px-1.5 sm:px-2.5 py-1.5 sm:py-1 text-[10px] sm:text-xs whitespace-nowrap transition-all ${
                exportFormat === "markdown"
                  ? "bg-accent-teal text-text-primary shadow-sm"
                  : "bg-bg-elevated text-text-primary border border-border-subtle hover:border-border-active/50"
              }`}
            >
              <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>Markdown</span>
            </button>
            <button
              type="button"
              onClick={() => setExportFormat("json")}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg font-medium px-1.5 sm:px-2.5 py-1.5 sm:py-1 text-[10px] sm:text-xs whitespace-nowrap transition-all ${
                exportFormat === "json"
                  ? "bg-accent-teal text-text-primary shadow-sm"
                  : "bg-bg-elevated text-text-primary border border-border-subtle hover:border-border-active/50"
              }`}
            >
              <Code className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>JSON</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            {exportFormat === "pdf" ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadTripCardHtml(itinerary, cardNotes)}
                  className="text-[10px] sm:text-xs px-2 sm:px-3 justify-center whitespace-nowrap"
                  icon={<Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />}
                >
                  HTML Card
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleSavePdf}
                  className="text-[10px] sm:text-xs px-2 sm:px-3 justify-center whitespace-nowrap"
                  icon={<Printer className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />}
                >
                  Save as PDF
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="text-[10px] sm:text-xs px-2 sm:px-3 justify-center whitespace-nowrap"
                  icon={copied ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-state-success shrink-0" /> : <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />}
                >
                  {copied ? "Copied!" : "Copy"}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleDownload}
                  className="text-[10px] sm:text-xs px-2 sm:px-3 justify-center whitespace-nowrap"
                  icon={<Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />}
                >
                  Download
                </Button>
              </>
            )}
          </div>
        </div>

        {popupWarning && (
          <div className="text-xs text-amber-300 bg-amber-950/40 border border-amber-700/50 rounded-lg px-3 py-2">
            Your browser blocked the print popup. Allow popups for this site or click <strong>HTML Card</strong> to download and print it offline.
          </div>
        )}

        {/* Live Canva-Style Visual Card Preview */}
        {exportFormat === "pdf" ? (
          <div className="rounded-2xl overflow-hidden border border-border-subtle bg-[#0b0f17] max-h-[26rem] overflow-y-auto shadow-xl">
            {/* Hero Cover Preview */}
            <div className="relative h-36 bg-gradient-to-br from-slate-900 via-amber-900/60 to-cyan-900/60 overflow-hidden">
              {itinerary.image_url && (
                <img src={itinerary.image_url} alt={itinerary.destination} className="w-full h-full object-cover" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f17] via-[#0b0f17]/40 to-transparent p-4 flex flex-col justify-between">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 bg-black/60 px-2 py-0.5 rounded-full w-fit border border-amber-500/40 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Visual PDF Trip Card • v{itinerary.version}
                </span>
                <div>
                  <h3 className="text-xl font-extrabold text-white font-display">{itinerary.destination}</h3>
                  <p className="text-[11px] text-gray-200 line-clamp-1">
                    {loadingNotes ? "Generating Gemini short notes..." : cardNotes?.tagline || `${itinerary.total_days}-day visual travel card`}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3.5 space-y-3">
              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
                <div className="p-2 rounded-lg bg-bg-surface border border-border-subtle">
                  <span className="text-[9px] text-text-muted uppercase block">Duration</span>
                  <span className="text-xs font-bold text-text-primary font-mono">{itinerary.total_days} Days</span>
                </div>
                <div className="p-2 rounded-lg bg-bg-surface border border-border-subtle">
                  <span className="text-[9px] text-text-muted uppercase block">Total Budget</span>
                  <span className="text-xs font-bold text-accent-cyan font-mono">
                    {itinerary.currency} {itinerary.total_estimated_cost.toLocaleString()}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-bg-surface border border-border-subtle">
                  <span className="text-[9px] text-text-muted uppercase block">Highlights</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono">
                    {itinerary.top_landmarks?.length || itinerary.days.length} Visuals
                  </span>
                </div>
              </div>

              {/* Stay Tiers Summary */}
              {cardNotes?.stay_summary && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10px]">
                  <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-700/40 text-emerald-200">
                    <span className="font-bold block">🙏 Shraddhalu</span>
                    <span className="line-clamp-1">{cardNotes.stay_summary.cheapest}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-sky-950/30 border border-sky-700/40 text-sky-200">
                    <span className="font-bold block">🏨 Comfort</span>
                    <span className="line-clamp-1">{cardNotes.stay_summary.comfort}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-amber-950/30 border border-amber-700/40 text-amber-200">
                    <span className="font-bold block">👑 Luxury</span>
                    <span className="line-clamp-1">{cardNotes.stay_summary.luxury}</span>
                  </div>
                </div>
              )}

              {/* Day-by-Day Mini Preview */}
              <div className="space-y-1.5">
                {itinerary.days.map((d) => (
                  <div key={d.day_number} className="p-2.5 rounded-lg bg-bg-surface border border-border-subtle flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono font-bold text-accent-cyan mr-2">Day {d.day_number}</span>
                      <span className="font-semibold text-text-primary truncate">{d.theme}</span>
                      <div className="text-[10px] text-text-muted truncate">
                        {d.activities.map((a) => a.title).join(" • ")}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                      {itinerary.currency} {Number(d.day_estimated_cost || 0).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              {/* Short Notes & Packing Preview */}
              <div className="p-2.5 rounded-lg bg-bg-surface border border-border-subtle text-[11px] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Short Notes & Packing Checklist
                  </span>
                  {loadingNotes && <Loader2 className="w-3 h-3 animate-spin text-accent-cyan" />}
                </div>
                {cardNotes?.quick_tips?.slice(0, 3).map((t, i) => (
                  <div key={i} className="text-text-secondary">• {t}</div>
                ))}
                {cardNotes?.packing_checklist && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {cardNotes.packing_checklist.map((item, i) => (
                      <span key={i} className="text-[10px] bg-bg-elevated border border-border-subtle px-2 py-0.5 rounded-full text-text-secondary">
                        ☐ {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <p className="text-[10px] text-text-muted text-center">
                Click <strong>Save as PDF</strong> above and choose <em>"Save as PDF"</em> (enable <em>Background graphics</em>) for the full A4 Canva-style visual card with HD photos & budget charts.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-bg-primary border border-border-subtle rounded-xl p-4 max-h-96 overflow-y-auto font-mono text-xs text-text-secondary leading-relaxed whitespace-pre-wrap">
            {content}
          </div>
        )}
      </div>
    </Modal>
  );
};

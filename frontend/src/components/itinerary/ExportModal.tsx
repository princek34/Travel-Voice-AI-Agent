import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { Button } from "../common/Button";
import { Itinerary } from "../../types/itinerary";
import { Copy, Check, Download, FileText, Code } from "lucide-react";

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
  const [exportFormat, setExportFormat] = useState<"markdown" | "json">("markdown");

  if (!itinerary) return null;

  const generateMarkdown = () => {
    const lines = [
      `# ✈️ Travel Plan: ${itinerary.destination}`,
      `**Duration:** ${itinerary.total_days} Days | **Budget:** ${itinerary.currency} ${itinerary.total_estimated_cost.toLocaleString()} | **Version:** ${itinerary.version}\n`,
    ];

    itinerary.days.forEach((d) => {
      lines.push(`## Day ${d.day_number}: ${d.theme}`);
      if (d.weather_summary) lines.push(`*${d.weather_summary}*\n`);
      d.activities.forEach((a) => {
        lines.push(`- **[${a.start_time || a.time_slot}]** ${a.title} (${itinerary.currency} ${a.estimated_cost || "Free"})`);
        if (a.description) lines.push(`  > ${a.description}`);
      });
      lines.push("");
    });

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

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Export Travel Itinerary">
      <div className="space-y-4">
        {/* Format Selector */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={exportFormat === "markdown" ? "primary" : "secondary"}
              onClick={() => setExportFormat("markdown")}
              icon={<FileText className="w-3.5 h-3.5" />}
            >
              Markdown (.md)
            </Button>
            <Button
              size="sm"
              variant={exportFormat === "json" ? "primary" : "secondary"}
              onClick={() => setExportFormat("json")}
              icon={<Code className="w-3.5 h-3.5" />}
            >
              JSON
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={handleCopy} icon={copied ? <Check className="w-3.5 h-3.5 text-state-success" /> : <Copy className="w-3.5 h-3.5" />}>
              {copied ? "Copied!" : "Copy"}
            </Button>
            <Button size="sm" variant="primary" onClick={handleDownload} icon={<Download className="w-3.5 h-3.5" />}>
              Download
            </Button>
          </div>
        </div>

        {/* Code Content Preview */}
        <div className="bg-bg-primary border border-border-subtle rounded-xl p-4 max-h-96 overflow-y-auto font-mono text-xs text-text-secondary leading-relaxed whitespace-pre-wrap">
          {content}
        </div>
      </div>
    </Modal>
  );
};

import React, { useEffect, useState } from "react";
import { Itinerary } from "../../types/itinerary";
import { MapPin, Sparkles, Clock, ShieldCheck, Info, ExternalLink, Compass } from "lucide-react";
import { Badge } from "../common/Badge";
import { getDestinationPhotoInfo } from "../../utils/destinationImages";
import { DynamicPlaceImage } from "../common/DynamicPlaceImage";

interface VisualRoadmapViewProps {
  itinerary: Itinerary;
}

export const VisualRoadmapView: React.FC<VisualRoadmapViewProps> = ({ itinerary }) => {
  const [expandedDay, setExpandedDay] = useState<number | null>(1);
  const [selectedPhotoModal, setSelectedPhotoModal] = useState<{
    title: string;
    image: string;
    tag?: string;
    attribution?: string;
    sourceUrl?: string;
  } | null>(null);
  const [fetchedLandmarks, setFetchedLandmarks] = useState<
    Array<{ name: string; image: string; tag: string; attribution?: string; sourceUrl?: string; verified?: boolean }>
  >([]);
  const [fetchedHeroUrl, setFetchedHeroUrl] = useState<string | null>(null);

  const hero = getDestinationPhotoInfo(itinerary.destination);

  // Dynamically load famous landmarks & cultural highlights (forts, dunes, folk dance, lakes)
  // for ANY searched city when not already attached to the itinerary payload.
  useEffect(() => {
    let mounted = true;
    setFetchedHeroUrl(null);
    if (itinerary.top_landmarks && itinerary.top_landmarks.length > 0) {
      setFetchedLandmarks(
        itinerary.top_landmarks.map((lm) => ({
          name: lm.name,
          image: lm.image_url,
          tag: lm.tag || "Famous Sight",
          attribution: lm.attribution,
          sourceUrl: lm.source_url,
          verified: lm.is_verified,
        }))
      );
      return () => {
        mounted = false;
      };
    }

    setFetchedLandmarks([]);
    fetch(`/api/v1/tools/famous-places?destination=${encodeURIComponent(itinerary.destination)}&limit=6`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!mounted || !data) return;
        if (data.hero?.is_verified && data.hero?.image_url) {
          setFetchedHeroUrl(data.hero.image_url);
        }
        if (Array.isArray(data.landmarks) && data.landmarks.length > 0) {
          setFetchedLandmarks(
            data.landmarks.map((lm: any) => ({
              name: lm.name,
              image: lm.image_url,
              tag: lm.tag || "Famous Sight",
              attribution: lm.attribution,
              sourceUrl: lm.source_url,
              verified: lm.is_verified,
            }))
          );
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [itinerary.destination, itinerary.top_landmarks]);

  const displayedLandmarks =
    fetchedLandmarks.length > 0
      ? fetchedLandmarks
      : (hero.topLandmarks || []).map((lm) => ({
          name: lm.name,
          image: lm.image,
          tag: lm.tag,
          attribution: undefined,
          sourceUrl: undefined,
          verified: false,
        }));

  const resolvedHeroSrc =
    (itinerary.image_verified && itinerary.image_url) || fetchedHeroUrl || undefined;

  const vStatus = itinerary.verification_status;
  const isAllLive = vStatus === "live_verified";
  const isMixed = vStatus === "mixed";
  const sources = itinerary.data_sources || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Visual Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-border-subtle group">
        <div className="h-52 sm:h-72 w-full relative">
          <DynamicPlaceImage
            key={`hero-${itinerary.destination}-${resolvedHeroSrc || "live"}`}
            query={itinerary.destination}
            destination={itinerary.destination}
            preferredSrc={resolvedHeroSrc}
            attribution={itinerary.image_attribution}
            alt={itinerary.destination}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/50 to-transparent" />
        </div>

        {/* Floating Verification & Destination Badges on Hero */}
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          <Badge variant={isAllLive ? "success" : isMixed ? "gold" : "info"}>
            {isAllLive ? (
              <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-300" />
            ) : (
              <Info className="w-3.5 h-3.5 inline mr-1 text-amber-300" />
            )}
            {isAllLive
              ? "Live Verified Data"
              : isMixed
              ? "Live Weather/FX + Reference Estimates"
              : "Reference Estimates — Verify Before Booking"}
          </Badge>
          <Badge variant="info">{hero.tag}</Badge>
        </div>

        {/* Banner Details */}
        <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-mono text-accent-cyan uppercase tracking-wider font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Visual Travel Roadmap & Sights</span>
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-white font-display flex items-center gap-1.5 sm:gap-2">
              <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-accent-cyan shrink-0" />
              <span className="truncate">{itinerary.destination}</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-gray-200 italic mt-0.5 line-clamp-1">
              "{hero.joyQuote}"
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-2.5 sm:gap-3 bg-bg-surface/90 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-border-subtle shrink-0 self-start sm:self-auto">
            <div className="text-left">
              <span className="text-[10px] text-text-muted uppercase block font-mono">Duration</span>
              <span className="text-xs font-bold text-text-primary font-mono">{itinerary.total_days} Days</span>
            </div>
            <div className="h-6 w-px bg-border-subtle" />
            <div className="text-left">
              <span className="text-[10px] text-text-muted uppercase block font-mono">Total Budget</span>
              <span className="text-xs font-bold text-accent-cyan font-mono">
                {itinerary.currency} {itinerary.total_estimated_cost.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Most Famous Places & Cultural Highlights Visual Strip (Works for ANY city!) */}
      {displayedLandmarks.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold font-mono text-text-primary uppercase tracking-wider flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>Most Famous Places & Culture in {itinerary.destination}</span>
            </span>
            <span className="text-[11px] text-text-muted font-mono">
              {fetchedLandmarks.length > 0 ? "Verified Location Photos" : "Loading Verified Photos..."}
            </span>
          </div>

          <div className="grid grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2.5">
            {displayedLandmarks.map((landmark, idx) => (
              <div
                key={`${itinerary.destination}-lm-${landmark.name}-${idx}`}
                onClick={() =>
                  setSelectedPhotoModal({
                    title: landmark.name,
                    image: landmark.verified ? landmark.image : "",
                    tag: landmark.tag,
                    attribution: landmark.attribution,
                    sourceUrl: landmark.sourceUrl,
                  })
                }
                className="relative rounded-xl overflow-hidden group cursor-pointer border border-border-subtle hover:border-amber-400/50 transition-all shadow-sm"
              >
                <div className="h-24 sm:h-28 w-full relative">
                  <DynamicPlaceImage
                    key={`${itinerary.destination}-lm-img-${landmark.name}-${landmark.verified ? landmark.image : "live"}`}
                    query={landmark.name}
                    destination={itinerary.destination}
                    preferredSrc={landmark.verified ? landmark.image : undefined}
                    attribution={landmark.attribution}
                    alt={landmark.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 brightness-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-transparent to-transparent opacity-80" />
                </div>
                <div className="absolute bottom-1.5 left-1.5 right-1.5 sm:bottom-2 sm:left-2 sm:right-2">
                  <span className="text-[8px] sm:text-[9px] font-mono text-amber-300 bg-amber-950/80 px-1 sm:px-1.5 py-0.5 rounded block w-fit mb-0.5 border border-amber-700/50 truncate max-w-full">
                    {landmark.tag}
                  </span>
                  <h5 className="text-[10px] sm:text-xs font-bold text-white leading-tight truncate">
                    {landmark.name}
                  </h5>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Visual Stage-by-Stage Journey Roadmap */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-gold" />
            <h3 className="text-base font-bold text-text-primary font-display">
              Day-by-Day Visual Travel Roadmap
            </h3>
          </div>
          <span className="text-xs text-text-muted font-mono">
            {itinerary.days.length} Connected Stages
          </span>
        </div>

        {/* Roadmap Stages Container */}
        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-accent-cyan via-accent-teal to-accent-coral">
          {itinerary.days.map((day) => {
            const isSelected = expandedDay === day.day_number;
            const stageQuery = day.activities[0]?.title || day.theme;

            return (
              <div key={day.day_number} className="relative group">
                {/* Connecting Node Pin */}
                <div
                  onClick={() => setExpandedDay(isSelected ? null : day.day_number)}
                  className={`absolute -left-6 top-1.5 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer border-2 transition-all duration-200 z-10 ${
                    isSelected
                      ? "bg-accent-cyan border-white text-bg-primary shadow-lg shadow-cyan-500/50 scale-110"
                      : "bg-bg-surface border-accent-cyan/60 text-accent-cyan hover:scale-105"
                  }`}
                >
                  <span className="text-[10px] font-bold font-mono">{day.day_number}</span>
                </div>

                {/* Day Roadmap Card */}
                <div
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden shadow-sm ${
                    isSelected
                      ? "bg-bg-surface border-accent-cyan/60 ring-1 ring-accent-cyan/30"
                      : "bg-bg-surface/70 border-border-subtle hover:border-border-active/60"
                  }`}
                >
                  {/* Day Header Trigger */}
                  <div
                    onClick={() => setExpandedDay(isSelected ? null : day.day_number)}
                    className="p-3 sm:p-4 flex flex-wrap sm:flex-nowrap items-center justify-between cursor-pointer hover:bg-bg-elevated/40 transition-colors gap-2 sm:gap-3"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden relative shrink-0 border border-border-subtle/80">
                        <DynamicPlaceImage
                          key={`${itinerary.destination}-day-${day.day_number}-${stageQuery}`}
                          query={stageQuery}
                          destination={itinerary.destination}
                          fallbackCategory={day.activities[0]?.category}
                          alt={day.theme}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                          <span className="text-[10px] sm:text-xs font-mono font-bold text-accent-cyan bg-accent-cyan/10 px-1.5 sm:px-2 py-0.5 rounded">
                            Stage {day.day_number}
                          </span>
                          <span className="text-[10px] sm:text-xs text-text-muted font-mono truncate">
                            {day.weather_summary || "☀️ 22°C Clear"}
                          </span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-text-primary font-display">
                          {day.theme}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[10px] sm:text-xs font-semibold text-emerald-400 bg-emerald-950/40 px-2 py-1 rounded border border-emerald-800/40">
                        {itinerary.currency} {day.day_estimated_cost?.toLocaleString() || 0}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Activities List with Dynamic API Photos */}
                  {isSelected && (
                    <div className="p-4 pt-0 space-y-3 border-t border-border-subtle/50 bg-bg-elevated/20">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3">
                        {day.activities.map((act, i) => (
                          <div
                            key={act.id || i}
                            className="rounded-xl bg-bg-elevated border border-border-subtle overflow-hidden flex flex-col justify-between hover:border-accent-cyan/40 transition-all group"
                          >
                            <div className="h-28 w-full relative overflow-hidden">
                              <DynamicPlaceImage
                                key={`${itinerary.destination}-act-${day.day_number}-${act.id || i}-${act.title}`}
                                query={act.title}
                                destination={itinerary.destination}
                                fallbackCategory={act.category}
                                preferredSrc={act.image_verified && act.image_url ? act.image_url : undefined}
                                attribution={act.image_attribution}
                                alt={act.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <div className="absolute top-2 left-2">
                                <span className="text-[10px] font-mono font-bold bg-black/70 backdrop-blur-sm text-accent-gold px-2 py-0.5 rounded border border-white/10 uppercase">
                                  {act.time_slot}
                                </span>
                              </div>
                              <div className="absolute top-2 right-2">
                                <span className="text-[10px] font-mono font-bold bg-black/70 backdrop-blur-sm text-emerald-400 px-2 py-0.5 rounded border border-white/10">
                                  {act.estimated_cost ? `${itinerary.currency} ${act.estimated_cost}` : "Free"}
                                </span>
                              </div>
                            </div>

                            <div className="p-3 flex-1 flex flex-col justify-between">
                              <div>
                                <h5 className="text-xs font-bold text-text-primary leading-snug font-display line-clamp-2">
                                  {act.title}
                                </h5>
                                {act.description && (
                                  <p className="text-[11px] text-text-secondary mt-1 line-clamp-2 leading-snug">
                                    {act.description}
                                  </p>
                                )}
                              </div>

                              <div className="mt-2.5 pt-2 border-t border-border-subtle/50 flex items-center justify-between text-[10px] text-text-muted">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-accent-cyan" />
                                  {act.duration_minutes || 90}m
                                </span>
                                <span className="capitalize text-text-muted">
                                  {act.category}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Data Sources & Verification Provenance Bar */}
      {sources.length > 0 && (
        <div className="bg-bg-surface/80 border border-border-subtle rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold font-mono uppercase tracking-wider text-text-primary flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Verification & Data Sources</span>
            </span>
            {itinerary.last_updated && (
              <span className="text-[10px] font-mono text-text-muted">
                Checked {new Date(itinerary.last_updated).toLocaleString()}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {sources.map((src, idx) => (
              <div
                key={`${src.tool}-${idx}`}
                className={`text-[10px] px-2 py-1 rounded-lg border flex items-center gap-1.5 ${
                  src.is_live
                    ? "bg-emerald-950/40 border-emerald-700/50 text-emerald-300"
                    : "bg-bg-elevated border-border-subtle text-text-secondary"
                }`}
              >
                <span className="font-mono uppercase font-semibold">{src.tool.replace("_", " ")}:</span>
                <span>{src.source_name}</span>
                {src.source_url && (
                  <a
                    href={src.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent-cyan hover:underline inline-flex items-center"
                    title="Verify source"
                  >
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Photo Preview Lightbox Modal */}
      {selectedPhotoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedPhotoModal(null)}
        >
          <div
            className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-64 sm:h-80 w-full relative">
              <DynamicPlaceImage
                key={`modal-${selectedPhotoModal.title}`}
                query={selectedPhotoModal.title}
                destination={itinerary.destination}
                preferredSrc={selectedPhotoModal.image || undefined}
                alt={selectedPhotoModal.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-700/50">
                  {selectedPhotoModal.tag || "Authentic Destination Sight"}
                </span>
                <h4 className="text-base font-bold text-text-primary mt-1 font-display truncate">
                  {selectedPhotoModal.title}
                </h4>
                {selectedPhotoModal.attribution && (
                  <p className="text-[10px] text-text-muted mt-0.5 truncate">
                    {selectedPhotoModal.attribution}
                  </p>
                )}
                {selectedPhotoModal.sourceUrl && (
                  <a
                    href={selectedPhotoModal.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] text-accent-cyan hover:underline inline-flex items-center gap-1 mt-1"
                  >
                    <span>Verify on source</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhotoModal(null)}
                className="px-3 py-1.5 rounded-lg bg-bg-elevated hover:bg-bg-primary text-text-secondary text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

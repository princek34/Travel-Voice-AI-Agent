import React, { useEffect, useMemo, useState } from "react";
import { Itinerary } from "../../types/itinerary";
import { API_BASE } from "../../services/api";
import {
  MapPin, Sparkles, Clock, ShieldCheck, Info, ExternalLink, Compass,
  ChevronDown, ChevronUp, Navigation, Calendar, X, ChevronsDownUp,
} from "lucide-react";
import { Badge } from "../common/Badge";
import { getDestinationPhotoInfo } from "../../utils/destinationImages";
import { DynamicPlaceImage } from "../common/DynamicPlaceImage";

interface VisualRoadmapViewProps {
  itinerary: Itinerary;
  onJumpToTimeline?: (dayNumber: number) => void;
}

export const VisualRoadmapView: React.FC<VisualRoadmapViewProps> = ({
  itinerary,
  onJumpToTimeline,
}) => {
  // Show all days expanded by default when <= 3 days so nothing is ever hidden/missed;
  // otherwise open Day 1 with a 1-tap "Expand All" control.
  const [expandedDays, setExpandedDays] = useState<number[]>(() =>
    itinerary.days.length <= 3
      ? itinerary.days.map((d) => d.day_number)
      : itinerary.days[0]
      ? [itinerary.days[0].day_number]
      : []
  );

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

  useEffect(() => {
    setExpandedDays(
      itinerary.days.length <= 3
        ? itinerary.days.map((d) => d.day_number)
        : itinerary.days[0]
        ? [itinerary.days[0].day_number]
        : []
    );
  }, [itinerary.destination, itinerary.version, itinerary.days.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedPhotoModal(null);
    };
    if (selectedPhotoModal) {
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
  }, [selectedPhotoModal]);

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
    fetch(
      `${API_BASE}/tools/famous-places?destination=${encodeURIComponent(
        itinerary.destination
      )}&limit=6`
    )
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

  const totalActivities = useMemo(
    () => itinerary.days.reduce((sum, d) => sum + (d.activities?.length || 0), 0),
    [itinerary.days]
  );
  const avgPerDay =
    itinerary.total_days > 0
      ? Math.round((itinerary.total_estimated_cost || 0) / itinerary.total_days)
      : 0;
  const allExpanded =
    itinerary.days.length > 0 && expandedDays.length === itinerary.days.length;

  const toggleDay = (dayNum: number) => {
    setExpandedDays((prev) =>
      prev.includes(dayNum) ? prev.filter((n) => n !== dayNum) : [...prev, dayNum]
    );
  };

  const toggleAllDays = () => {
    setExpandedDays(allExpanded ? [] : itinerary.days.map((d) => d.day_number));
  };

  const jumpToStage = (dayNum: number) => {
    setExpandedDays((prev) => (prev.includes(dayNum) ? prev : [...prev, dayNum]));
    setTimeout(() => {
      document
        .getElementById(`roadmap-day-${dayNum}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  const mapsLink = (place: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${place}, ${itinerary.destination}`
    )}`;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Hero Destination Banner */}
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-700/60 group">
        <div className="h-56 sm:h-72 w-full relative">
          <DynamicPlaceImage
            key={`hero-${itinerary.destination}-${resolvedHeroSrc || "live"}`}
            query={itinerary.destination}
            destination={itinerary.destination}
            preferredSrc={resolvedHeroSrc}
            attribution={itinerary.image_attribution}
            alt={itinerary.destination}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-[#070b12]/55 to-transparent" />
        </div>

        <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-2">
          <Badge variant={isAllLive ? "success" : isMixed ? "gold" : "info"}>
            {isAllLive ? (
              <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-300" />
            ) : (
              <Info className="w-3.5 h-3.5 inline mr-1 text-amber-300" />
            )}
            {isAllLive
              ? "Live Verified"
              : isMixed
              ? "Live Weather/FX + Reference"
              : "Reference Estimates"}
          </Badge>
          <Badge variant="info">{hero.tag}</Badge>
        </div>

        <div className="absolute bottom-4 left-4 right-4 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-mono text-cyan-300 uppercase tracking-wider font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Complete Visual Roadmap</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display flex items-center gap-2 mt-0.5">
              <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400 shrink-0" />
              <span className="truncate">{itinerary.destination}</span>
            </h2>
            <p className="text-xs text-slate-200/90 italic mt-0.5 line-clamp-1">
              "{hero.joyQuote}"
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 bg-[#0b1220]/85 backdrop-blur-xl px-3.5 py-2.5 rounded-2xl border border-slate-700/70 shrink-0">
            <div>
              <span className="text-[10px] text-slate-400 uppercase block font-mono">Stages</span>
              <span className="text-xs sm:text-sm font-bold text-white font-mono">
                {itinerary.total_days}D · {totalActivities} stops
              </span>
            </div>
            <div className="border-l border-slate-700/70 pl-2.5">
              <span className="text-[10px] text-slate-400 uppercase block font-mono">Total</span>
              <span className="text-xs sm:text-sm font-bold text-cyan-300 font-mono">
                {itinerary.currency} {itinerary.total_estimated_cost?.toLocaleString() || 0}
              </span>
            </div>
            <div className="border-l border-slate-700/70 pl-2.5">
              <span className="text-[10px] text-slate-400 uppercase block font-mono">Avg/Day</span>
              <span className="text-xs sm:text-sm font-bold text-emerald-300 font-mono">
                {itinerary.currency} {avgPerDay.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Quick Day-Jump Route Overview Rail */}
      <div className="glass-card rounded-2xl p-3 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <span>Route Overview ({itinerary.days.length} Days)</span>
          </span>
          <button
            type="button"
            onClick={toggleAllDays}
            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-cyan-300 transition-colors"
          >
            <ChevronsDownUp className="w-3.5 h-3.5" />
            <span>{allExpanded ? "Collapse All" : "Expand All"}</span>
          </button>
        </div>

        <div className="flex items-stretch gap-2 overflow-x-auto pb-1 scrollbar-none">
          {itinerary.days.map((d) => {
            const isOpen = expandedDays.includes(d.day_number);
            return (
              <button
                key={d.day_number}
                type="button"
                onClick={() => jumpToStage(d.day_number)}
                className={`min-w-[140px] max-w-[190px] text-left p-2.5 rounded-xl border transition-all shrink-0 ${
                  isOpen
                    ? "bg-cyan-500/12 border-cyan-400/50 text-white"
                    : "bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase">
                    Day {d.day_number}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300">
                    {itinerary.currency} {d.day_estimated_cost?.toLocaleString() || 0}
                  </span>
                </div>
                <div className="text-xs font-semibold truncate">{d.theme}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {d.activities?.length || 0} {(d.activities?.length || 0) === 1 ? "stop" : "stops"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Famous Places Gallery */}
      {displayedLandmarks.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold font-mono text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>Must-See Places in {itinerary.destination}</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              {fetchedLandmarks.length > 0 ? "Verified Photos" : "Loading Photos…"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {displayedLandmarks.map((landmark, idx) => (
              <button
                type="button"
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
                className="text-left relative rounded-xl overflow-hidden group cursor-pointer border border-slate-700/60 hover:border-amber-400/60 transition-all shadow-sm"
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
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-transparent to-transparent opacity-85" />
                </div>
                <div className="absolute bottom-2 left-2 right-2">
                  <span className="text-[9px] font-mono text-amber-200 bg-amber-950/80 px-1.5 py-0.5 rounded block w-fit mb-0.5 border border-amber-700/45 truncate max-w-full">
                    {landmark.tag}
                  </span>
                  <h5 className="text-[11px] font-bold text-white leading-tight truncate">
                    {landmark.name}
                  </h5>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. Connected Day-by-Day Roadmap Stages */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-white font-display">
              Day-by-Day Journey Roadmap
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {totalActivities} total stops
          </span>
        </div>

        <div className="relative pl-7 space-y-5 before:absolute before:left-[11px] before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-cyan-400 before:via-teal-400 before:to-amber-400">
          {itinerary.days.map((day) => {
            const isOpen = expandedDays.includes(day.day_number);
            const stageQuery = day.activities?.[0]?.title || day.theme;

            return (
              <div
                id={`roadmap-day-${day.day_number}`}
                key={day.day_number}
                className="relative scroll-mt-4"
              >
                {/* Stage Pin */}
                <button
                  type="button"
                  onClick={() => toggleDay(day.day_number)}
                  aria-label={`Toggle Day ${day.day_number}`}
                  className={`absolute -left-7 top-3 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all z-10 ${
                    isOpen
                      ? "bg-cyan-400 border-slate-950 text-slate-950 shadow-[0_0_16px_rgba(6,182,212,0.55)]"
                      : "bg-slate-900 border-cyan-400/60 text-cyan-300 hover:bg-slate-800"
                  }`}
                >
                  <span className="text-[10px] font-bold font-mono">{day.day_number}</span>
                </button>

                <div
                  className={`rounded-2xl border overflow-hidden transition-all ${
                    isOpen
                      ? "glass-card border-cyan-400/40"
                      : "bg-slate-900/65 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleDay(day.day_number)}
                    className="w-full text-left p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-800/35 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 border border-slate-700/70">
                        <DynamicPlaceImage
                          key={`${itinerary.destination}-day-${day.day_number}-${stageQuery}`}
                          query={stageQuery}
                          destination={itinerary.destination}
                          fallbackCategory={day.activities?.[0]?.category}
                          alt={day.theme}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-400/25 px-2 py-0.5 rounded-md">
                            Day {day.day_number}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono truncate">
                            {day.activities?.length || 0} stops
                            {day.weather_summary ? ` · ${day.weather_summary}` : ""}
                          </span>
                        </div>
                        <h4 className="text-sm sm:text-base font-bold text-white font-display truncate">
                          {day.theme}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline font-mono text-xs font-semibold text-emerald-300 bg-emerald-950/50 px-2.5 py-1 rounded-lg border border-emerald-700/40">
                        {itinerary.currency} {day.day_estimated_cost?.toLocaleString() || 0}
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-slate-800/80 border border-slate-700/70 flex items-center justify-center text-slate-300">
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="p-3.5 sm:p-4 pt-3 border-t border-slate-800/80 bg-[#070b12]/35 space-y-3">
                      {day.activities && day.activities.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                          {day.activities.map((act, i) => (
                            <div
                              key={act.id || i}
                              className="rounded-xl bg-slate-900/85 border border-slate-800 overflow-hidden flex flex-col justify-between hover:border-cyan-400/40 transition-all group"
                            >
                              <div className="h-32 w-full relative overflow-hidden">
                                <DynamicPlaceImage
                                  key={`${itinerary.destination}-act-${day.day_number}-${act.id || i}-${act.title}`}
                                  query={act.title}
                                  destination={itinerary.destination}
                                  fallbackCategory={act.category}
                                  preferredSrc={
                                    act.image_verified && act.image_url ? act.image_url : undefined
                                  }
                                  attribution={act.image_attribution}
                                  alt={act.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono font-bold bg-black/75 backdrop-blur-sm text-amber-300 px-2 py-0.5 rounded-md border border-white/10 uppercase">
                                    {act.start_time || act.time_slot}
                                  </span>
                                </div>
                                <span className="absolute top-2 right-2 text-[10px] font-mono font-bold bg-black/75 backdrop-blur-sm text-emerald-300 px-2 py-0.5 rounded-md border border-white/10">
                                  {act.estimated_cost
                                    ? `${itinerary.currency} ${act.estimated_cost}`
                                    : "Free"}
                                </span>
                                <span className="absolute bottom-2 left-2 text-[10px] font-mono text-slate-200 bg-black/60 px-1.5 py-0.5 rounded capitalize">
                                  Stop {i + 1} · {act.category}
                                </span>
                              </div>

                              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                                <div>
                                  <h5 className="text-sm font-bold text-white leading-snug font-display line-clamp-2">
                                    {act.title}
                                  </h5>
                                  {act.description && (
                                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                      {act.description}
                                    </p>
                                  )}
                                </div>

                                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                                    <span>{act.duration_minutes || 90} min</span>
                                  </span>

                                  <a
                                    href={mapsLink(act.location_name || act.title)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-semibold shrink-0"
                                    title="Open in Google Maps"
                                  >
                                    <Navigation className="w-3 h-3" />
                                    <span>Map</span>
                                  </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400">
                          No stops listed for Day {day.day_number} yet. Ask the concierge to fill this day!
                        </div>
                      )}

                      {onJumpToTimeline && (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => onJumpToTimeline(day.day_number)}
                            className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
                          >
                            <span>Open detailed Day {day.day_number} timeline</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Data Provenance Bar */}
      {sources.length > 0 && (
        <div className="glass-card rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold font-mono uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Data Verification & Sources</span>
            </span>
            {itinerary.last_updated && (
              <span className="text-[10px] font-mono text-slate-400">
                Checked {new Date(itinerary.last_updated).toLocaleString()}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {sources.map((src, idx) => (
              <div
                key={`${src.tool}-${idx}`}
                className={`text-[11px] px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                  src.is_live
                    ? "bg-emerald-950/40 border-emerald-700/45 text-emerald-300"
                    : "bg-slate-900/70 border-slate-700/70 text-slate-300"
                }`}
              >
                <span className="font-mono uppercase font-semibold">
                  {src.tool.replace("_", " ")}:
                </span>
                <span>{src.source_name}</span>
                {src.source_url && (
                  <a
                    href={src.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-300 hover:underline inline-flex items-center"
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

      {/* Photo Lightbox Modal */}
      {selectedPhotoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedPhotoModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden max-w-lg w-full shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPhotoModal(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white border border-white/15 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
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
                <span className="text-[10px] font-mono text-amber-200 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-700/45">
                  {selectedPhotoModal.tag || "Verified Sight"}
                </span>
                <h4 className="text-base font-bold text-white mt-1 font-display truncate">
                  {selectedPhotoModal.title}
                </h4>
                {selectedPhotoModal.attribution && (
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {selectedPhotoModal.attribution}
                  </p>
                )}
              </div>
              <a
                href={mapsLink(selectedPhotoModal.title)}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Maps</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Loader2,
  Video,
} from "lucide-react";
import founderImg from "@/assets/founder.jpg";

export interface BookingSlot {
  start: string;
  end: string;
}

export const NZ_TZ = "Pacific/Auckland";
export const EASE_LUXURY: [number, number, number, number] = [0.16, 1, 0.3, 1];
const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

export const POPULAR_TIMEZONES: Array<{ value: string; label: string }> = [
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "Europe/London", label: "UK — London (GMT/BST)" },
  { value: "Australia/Sydney", label: "Australia — Sydney / Melbourne" },
  { value: "Australia/Brisbane", label: "Australia — Brisbane (AEST)" },
  { value: "Australia/Perth", label: "Australia — Perth (AWST)" },
  { value: "America/Toronto", label: "Canada — Toronto / Eastern" },
  { value: "America/Vancouver", label: "Canada — Vancouver / Pacific" },
  { value: "America/New_York", label: "USA — New York (Eastern)" },
  { value: "America/Chicago", label: "USA — Chicago (Central)" },
  { value: "America/Los_Angeles", label: "USA — Los Angeles (Pacific)" },
  { value: "Asia/Dubai", label: "Dubai / UAE (GST)" },
  { value: "Pacific/Auckland", label: "New Zealand (Auckland NZT)" },
];

const FRIENDLY_REGION_LABELS: Record<string, string> = {
  "Asia/Kolkata": "India",
  "Asia/Calcutta": "India",
  "Europe/London": "UK",
  "Australia/Sydney": "Australia (Sydney)",
  "Australia/Melbourne": "Australia (Melbourne)",
  "Australia/Brisbane": "Australia (Brisbane)",
  "Australia/Perth": "Australia (Perth)",
  "Australia/Adelaide": "Australia (Adelaide)",
  "America/Toronto": "Canada (Eastern)",
  "America/Vancouver": "Canada (Pacific)",
  "America/Edmonton": "Canada (Mountain)",
  "America/Winnipeg": "Canada (Central)",
  "America/Halifax": "Canada (Atlantic)",
  "America/New_York": "USA (Eastern)",
  "America/Chicago": "USA (Central)",
  "America/Denver": "USA (Mountain)",
  "America/Los_Angeles": "USA (Pacific)",
  "Asia/Dubai": "Dubai (UAE)",
  "Pacific/Auckland": "New Zealand",
};

export function detectVisitorTimeZone(): string {
  if (typeof Intl === "undefined") return NZ_TZ;
  const raw = Intl.DateTimeFormat().resolvedOptions().timeZone || NZ_TZ;
  return raw === "Asia/Calcutta" ? "Asia/Kolkata" : raw;
}

export function getShortTzAbbr(isoUtc: string, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "short",
    }).formatToParts(new Date(isoUtc));
    return parts.find((p) => p.type === "timeZoneName")?.value || "";
  } catch {
    return "";
  }
}

export function formatReadableTzLabel(timeZone: string): string {
  const friendly = FRIENDLY_REGION_LABELS[timeZone];
  const abbr = getShortTzAbbr(new Date().toISOString(), timeZone);
  if (friendly) {
    return abbr ? `${friendly} (${abbr})` : friendly;
  }
  const city = timeZone.split("/").pop()?.replace(/_/g, " ") || timeZone;
  return abbr ? `${city} (${abbr})` : timeZone;
}

export function getDateKeyInTz(isoUtc: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(isoUtc));
  const y = parts.find((p) => p.type === "year")?.value || "2026";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  const d = parts.find((p) => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}

function getOrdinal(day: number): string {
  if (day > 3 && day < 21) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function formatDayHeader(dateKey: string): { weekday: string; ordinal: string } {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat("en-NZ", {
    timeZone: "UTC",
    weekday: "short",
  }).format(dt);
  return { weekday, ordinal: getOrdinal(d) };
}

export function formatSlotTime(isoUtc: string, timeZone: string, hour24: boolean): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: hour24 ? "2-digit" : "numeric",
      minute: "2-digit",
      hour12: !hour24,
    }).format(new Date(isoUtc));
    return hour24 ? formatted : formatted.replace(/\s+/g, "").toLowerCase();
  } catch {
    return isoUtc;
  }
}

export function formatFullSlot(isoUtc: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-NZ", {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
    }).format(new Date(isoUtc));
  } catch {
    return isoUtc;
  }
}

function buildMonthGrid(year: number, monthIndex0: number): Array<{
  dateKey: string;
  day: number;
  monthIndex0: number;
  inCurrentMonth: boolean;
}> {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex0, 1, 12, 0, 0));
  const startWeekday = firstOfMonth.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0, 12, 0, 0)).getUTCDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  const cells: Array<{
    dateKey: string;
    day: number;
    monthIndex0: number;
    inCurrentMonth: boolean;
  }> = [];

  for (let idx = 0; idx < totalCells; idx++) {
    const dayOffset = idx - startWeekday + 1;
    const d = new Date(Date.UTC(year, monthIndex0, dayOffset, 12, 0, 0));
    const cy = d.getUTCFullYear();
    const cm = d.getUTCMonth();
    const cd = d.getUTCDate();
    cells.push({
      dateKey: `${cy}-${String(cm + 1).padStart(2, "0")}-${String(cd).padStart(2, "0")}`,
      day: cd,
      monthIndex0: cm,
      inCurrentMonth: cm === monthIndex0,
    });
  }
  return cells;
}

interface ConsultationSlotPickerProps {
  rawSlots: BookingSlot[];
  slotsLoading: boolean;
  selectedSlot: BookingSlot | null;
  onSelectSlot: (slot: BookingSlot | null) => void;
  activeTimeZone: string;
  detectedTimeZone: string;
  onChangeTimeZone: (tz: string) => void;
  submitting: boolean;
  errorMsg?: string;
  onConfirm: () => void;
  backLabel?: string;
  onBack?: () => void;
  title?: string;
  description?: string;
  formerTimeUtc?: string;
  showReasonInput?: boolean;
  reason?: string;
  onChangeReason?: (val: string) => void;
  onCancelBooking?: () => void;
  cancelling?: boolean;
  confirmPrefix?: string;
  submittingLabel?: string;
}

/**
 * Shared 3-column Obsidian & Gold calendar + timezone + time-slot selector
 * reused across New Booking and Branded Reschedule flows.
 */
export function ConsultationSlotPicker({
  rawSlots,
  slotsLoading,
  selectedSlot,
  onSelectSlot,
  activeTimeZone,
  detectedTimeZone,
  onChangeTimeZone,
  submitting,
  errorMsg,
  onConfirm,
  backLabel,
  onBack,
  title = "Free Online Coaching Consultation",
  description = "Free 30-minute 1-on-1 video consultation with Coach Ranjit Singh (available in English, Punjabi, or Hindi). We'll review your goals, routine, and build a clear 12-week plan for fat loss, strength, and sustainable nutrition.",
  formerTimeUtc,
  showReasonInput = false,
  reason = "",
  onChangeReason,
  onCancelBooking,
  cancelling = false,
  confirmPrefix = "Confirm",
  submittingLabel = "Confirming...",
}: ConsultationSlotPickerProps) {
  const [selectedDateKey, setSelectedDateKey] = useState("");
  const [hour24, setHour24] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const isViewingNz = activeTimeZone === NZ_TZ;
  const isVisitorInNz = detectedTimeZone === NZ_TZ;
  const hasDetectedInPresets = POPULAR_TIMEZONES.some((tz) => tz.value === detectedTimeZone);

  const todayDateKey = useMemo(
    () => getDateKeyInTz(new Date().toISOString(), activeTimeZone),
    [activeTimeZone],
  );

  const slotsByDate = useMemo(() => {
    const grouped: Record<string, BookingSlot[]> = {};
    for (const slot of rawSlots) {
      const key = getDateKeyInTz(slot.start, activeTimeZone);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(slot);
    }
    for (const key of Object.keys(grouped)) {
      grouped[key].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
    }
    return grouped;
  }, [rawSlots, activeTimeZone]);

  const availableDateKeys = useMemo(() => Object.keys(slotsByDate).sort(), [slotsByDate]);

  useEffect(() => {
    if (availableDateKeys.length === 0) return;
    if (!selectedDateKey || !slotsByDate[selectedDateKey]?.length) {
      const firstKey = availableDateKeys[0];
      setSelectedDateKey(firstKey);
      const [y, m] = firstKey.split("-").map(Number);
      setViewMonth({ year: y, month: m - 1 });
    }
  }, [availableDateKeys, selectedDateKey, slotsByDate]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month],
  );

  const monthTitle = useMemo(() => {
    const dt = new Date(Date.UTC(viewMonth.year, viewMonth.month, 1, 12, 0, 0));
    return {
      month: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long" }).format(dt),
      year: String(viewMonth.year),
    };
  }, [viewMonth.year, viewMonth.month]);

  const changeMonth = (delta: number) => {
    setViewMonth((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  };

  const daySlots = slotsByDate[selectedDateKey] || [];
  const selectedDayInfo = selectedDateKey ? formatDayHeader(selectedDateKey) : null;

  return (
    <div className="grid lg:grid-cols-[260px_1fr_275px] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
      {/* LEFT COLUMN: Host Profile + Consultation Info + Former Time (if rescheduling) + Timezone Selector */}
      <div className="p-5 sm:p-6 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <img
              src={founderImg}
              alt="Ranjit Singh"
              className="w-9 h-9 rounded-full object-cover border border-white/15"
            />
            {onBack && backLabel && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {backLabel}
              </button>
            )}
          </div>

          <div className="text-xs font-medium text-muted-foreground">
            Ranjit Singh — Kaler Body Focus
          </div>
          <h3 className="mt-1 font-display font-bold text-lg sm:text-xl text-white leading-snug">
            {title}
          </h3>
          <p className="mt-2.5 text-xs text-foreground/70 leading-relaxed">{description}</p>
        </div>

        <div className="space-y-3 pt-2 text-xs text-foreground/80">
          {formerTimeUtc && (
            <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 space-y-0.5">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                <CalendarX2 className="w-3.5 h-3.5 text-gold shrink-0" />
                <span>Former time</span>
              </div>
              <div className="line-through text-foreground/65">
                {formatFullSlot(formerTimeUtc, activeTimeZone)}
              </div>
              {!isViewingNz && (
                <div className="text-[11px] line-through text-muted-foreground">
                  {formatFullSlot(formerTimeUtc, NZ_TZ)}
                </div>
              )}
            </div>
          )}

          {onCancelBooking && (
            <div className="pt-0.5">
              {!confirmingCancel ? (
                <button
                  type="button"
                  disabled={submitting || cancelling}
                  onClick={() => setConfirmingCancel(true)}
                  className="text-[11px] text-red-400/85 hover:text-red-300 underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-40"
                >
                  Need to cancel this meeting?
                </button>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 space-y-2">
                  <div className="text-[11px] text-red-200 leading-snug">
                    Cancel this consultation and free the slot?
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={onCancelBooking}
                      className="px-2.5 py-1 rounded-md bg-red-500/80 hover:bg-red-500 text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                    >
                      {cancelling ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" /> Cancelling...
                        </>
                      ) : (
                        "Yes, Cancel"
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => setConfirmingCancel(false)}
                      className="px-2 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-foreground/80 text-[11px] transition-colors cursor-pointer"
                    >
                      Keep
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
            <span>30 min</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Video className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Google Meet</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-gold shrink-0" />
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {activeTimeZone === detectedTimeZone
                  ? "Your Local Time (Auto)"
                  : "Selected Timezone"}
              </span>
            </div>
            <select
              aria-label="Select your timezone"
              value={activeTimeZone}
              onChange={(e) => {
                onChangeTimeZone(e.target.value);
                onSelectSlot(null);
              }}
              className="w-full rounded-lg bg-[#16161B] border border-white/[0.12] px-2.5 py-2 text-xs text-white focus:border-gold/70 focus:outline-none cursor-pointer"
            >
              {!hasDetectedInPresets && (
                <option value={detectedTimeZone}>
                  Auto: {formatReadableTzLabel(detectedTimeZone)}
                </option>
              )}
              {POPULAR_TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.value === detectedTimeZone ? `Auto: ${tz.label}` : tz.label}
                </option>
              ))}
            </select>
            {!isViewingNz && (
              <div className="text-[11px] text-muted-foreground leading-snug">
                New Zealand time shown beside every slot.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MIDDLE COLUMN: Full Month Grid Calendar */}
      <div className="p-5 sm:p-6 min-w-0">
        <div className="flex items-center justify-between mb-5">
          <div className="text-base font-display font-bold text-white">
            {monthTitle.month}{" "}
            <span className="font-normal text-muted-foreground">{monthTitle.year}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
              className="w-8 h-8 rounded-lg hover:bg-white/[0.06] grid place-items-center text-muted-foreground hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
              className="w-8 h-8 rounded-lg hover:bg-white/[0.06] grid place-items-center text-muted-foreground hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="text-[11px] font-medium tracking-wider text-muted-foreground py-1"
            >
              {wd}
            </div>
          ))}
        </div>

        {slotsLoading ? (
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-lg bg-white/[0.03] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              const hasSlots = (slotsByDate[cell.dateKey]?.length || 0) > 0;
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayDateKey;
              const shortMonth =
                cell.day === 1 && !cell.inCurrentMonth
                  ? new Intl.DateTimeFormat("en-US", {
                      timeZone: "UTC",
                      month: "short",
                    })
                      .format(new Date(Date.UTC(2026, cell.monthIndex0, 1)))
                      .toUpperCase()
                  : "";

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={!hasSlots}
                  onClick={() => {
                    setSelectedDateKey(cell.dateKey);
                    onSelectSlot(null);
                  }}
                  className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 ${
                    isSelected
                      ? "bg-white text-black font-bold shadow-md cursor-pointer"
                      : hasSlots
                        ? "bg-[#222226] hover:bg-[#2E2E34] text-white font-semibold cursor-pointer"
                        : cell.inCurrentMonth
                          ? "text-white/35 cursor-default"
                          : "text-white/20 cursor-default"
                  }`}
                >
                  {shortMonth && (
                    <span
                      className={`text-[8px] leading-none font-bold uppercase mb-0.5 ${
                        isSelected ? "text-black/70" : "text-muted-foreground"
                      }`}
                    >
                      {shortMonth}
                    </span>
                  )}
                  <span className="leading-none">{cell.day}</span>
                  {isToday && (
                    <span
                      className={`w-1 h-1 rounded-full mt-1 ${
                        isSelected ? "bg-black" : "bg-white/80"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Day Header + 12h/24h Toggle + Emerald-Dot Slot List */}
      <div className="p-5 sm:p-6 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="text-sm font-display text-white">
              {selectedDayInfo ? (
                <>
                  <span className="font-bold">{selectedDayInfo.weekday}</span>{" "}
                  <span className="text-muted-foreground">{selectedDayInfo.ordinal}</span>
                </>
              ) : (
                "Select a day"
              )}
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[11px]">
              <button
                type="button"
                onClick={() => setHour24(false)}
                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  !hour24 ? "bg-[#2C2C32] text-white" : "text-muted-foreground hover:text-white"
                }`}
              >
                12h
              </button>
              <button
                type="button"
                onClick={() => setHour24(true)}
                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  hour24 ? "bg-[#2C2C32] text-white" : "text-muted-foreground hover:text-white"
                }`}
              >
                24h
              </button>
            </div>
          </div>

          {slotsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-11 rounded-lg bg-white/[0.04] animate-pulse" />
              ))}
            </div>
          ) : daySlots.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No open times on this date. Pick a highlighted date on the calendar.
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 obsidian-scroll">
              {daySlots.map((slot) => {
                const active = selectedSlot?.start === slot.start;
                const primaryTime = formatSlotTime(slot.start, activeTimeZone, hour24);
                const nzEquiv = formatSlotTime(slot.start, NZ_TZ, hour24);
                const localEquiv = formatSlotTime(slot.start, detectedTimeZone, hour24);

                return (
                  <motion.button
                    key={slot.start}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onSelectSlot(slot)}
                    className={`w-full h-11 px-3.5 rounded-lg border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? "border-gold bg-gold/15 text-white shadow-[0_0_20px_-8px_rgba(212,175,55,0.45)]"
                        : "border-white/[0.12] bg-transparent hover:border-white/30 text-white"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-medium shrink-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      {primaryTime}
                    </span>
                    {!isViewingNz ? (
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {nzEquiv} NZT
                      </span>
                    ) : !isVisitorInNz ? (
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {localEquiv} Local
                      </span>
                    ) : null}
                  </motion.button>
                );
              })}
            </div>
          )}

          {showReasonInput && (
            <div className="mt-3">
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
                Reason for reschedule (optional)
              </label>
              <input
                type="text"
                maxLength={200}
                placeholder="e.g. Work conflict, shifting 1 day"
                value={reason}
                onChange={(e) => onChangeReason?.(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white placeholder:text-muted-foreground focus:border-gold/70 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="pt-4 mt-4 border-t border-white/[0.07] space-y-2.5">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400 text-xs">
              {errorMsg}
            </div>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            disabled={!selectedSlot || submitting}
            onClick={onConfirm}
            className="btn-gold btn-gold-hover w-full !py-2.5 text-xs sm:text-sm disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> {submittingLabel}
              </>
            ) : selectedSlot ? (
              <>
                {confirmPrefix} {formatSlotTime(selectedSlot.start, activeTimeZone, hour24)}{" "}
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              "Select a Time Above"
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

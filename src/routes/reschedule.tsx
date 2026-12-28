import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import Logo from "@/components/site/Logo";
import {
  ConsultationSlotPicker,
  detectVisitorTimeZone,
  EASE_LUXURY,
  formatFullSlot,
  NZ_TZ,
  type BookingSlot,
} from "@/components/site/ConsultationSlotPicker";
import { trackPageView } from "@/lib/analytics";

export const Route = createFileRoute("/reschedule")({
  head: () => ({
    meta: [
      { title: "Reschedule Consultation | Kaler Body Focus" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Reschedule your free 30-minute consultation with Coach Ranjit Singh.",
      },
    ],
  }),
  component: ReschedulePage,
});

interface LoadedBooking {
  uid: string;
  status: string;
  firstName: string;
  startTime: string;
  visitorTimeZone: string;
}

interface RescheduleResult {
  uid: string;
  startTime: string;
  meetingUrl?: string;
  rescheduleUrl?: string;
}

function ReschedulePage() {
  const [phase, setPhase] = useState<"loading" | "ready" | "confirmed" | "cancelled" | "error">("loading");
  const [authError, setAuthError] = useState("");
  const [uid, setUid] = useState("");
  const [sig, setSig] = useState("");
  const [booking, setBooking] = useState<LoadedBooking | null>(null);

  const [rawSlots, setRawSlots] = useState<BookingSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmedData, setConfirmedData] = useState<{
    nzLabel: string;
    localLabel: string;
    result: RescheduleResult | null;
  } | null>(null);

  const detectedTimeZone = useMemo(() => detectVisitorTimeZone(), []);
  const [activeTimeZone, setActiveTimeZone] = useState<string>(detectedTimeZone);

  const loadSlots = useCallback(async () => {
    setSlotsLoading(true);
    try {
      const res = await fetch("/api/booking-slots", { cache: "no-store" });
      const json = (await res.json()) as {
        success?: boolean;
        slotsByDate?: Record<string, BookingSlot[]>;
      };
      if (res.ok && json.success && json.slotsByDate) {
        setRawSlots(Object.values(json.slotsByDate).flat());
      }
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    trackPageView("/reschedule");

    async function init() {
      const params = new URLSearchParams(window.location.search);
      const qUid = params.get("uid")?.trim() || "";
      const qSig = params.get("sig")?.trim() || "";

      if (!qUid || !qSig) {
        setAuthError(
          "This reschedule link is incomplete. Please open the link from your booking confirmation or WhatsApp message.",
        );
        setPhase("error");
        return;
      }

      setUid(qUid);
      setSig(qSig);

      try {
        const [bookingRes] = await Promise.all([
          fetch(
            `/api/reschedule-consultation?uid=${encodeURIComponent(qUid)}&sig=${encodeURIComponent(qSig)}`,
            { cache: "no-store" },
          ),
          loadSlots(),
        ]);

        const data = (await bookingRes.json()) as {
          success?: boolean;
          error?: string;
          booking?: LoadedBooking;
        };

        if (!bookingRes.ok || !data.success || !data.booking) {
          setAuthError(
            data.error || "Could not verify your booking. Please message Coach Ranjit on WhatsApp.",
          );
          setPhase("error");
          return;
        }

        if (data.booking.status?.toLowerCase() === "cancelled") {
          setAuthError(
            "This consultation has been cancelled. You can book a fresh slot anytime on Online Coaching.",
          );
          setPhase("error");
          return;
        }

        setBooking(data.booking);
        if (data.booking.visitorTimeZone && detectedTimeZone === NZ_TZ) {
          setActiveTimeZone(data.booking.visitorTimeZone);
        }
        setPhase("ready");
      } catch {
        setAuthError("Unable to load booking details right now. Please try again shortly.");
        setPhase("error");
      }
    }

    init();
  }, [detectedTimeZone, loadSlots]);

  const handleConfirmReschedule = async () => {
    if (!selectedSlot || !uid || !sig) return;
    setSubmitError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/reschedule-consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          sig,
          slotStart: selectedSlot.start,
          reason: reason.trim(),
          visitorTimeZone: activeTimeZone,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        nzSlotLabel?: string;
        localSlotLabel?: string;
        booking?: RescheduleResult;
      };

      if (!res.ok || !data.success) {
        if (res.status === 409) {
          setSelectedSlot(null);
          loadSlots();
        }
        throw new Error(data.error || "Unable to reschedule right now. Please pick another time.");
      }

      if (data.booking?.rescheduleUrl) {
        try {
          const nextUrl = new URL(data.booking.rescheduleUrl);
          if (nextUrl.origin === window.location.origin) {
            window.history.replaceState({}, "", `${nextUrl.pathname}${nextUrl.search}`);
          }
        } catch {
          // ignore
        }
      }

      setConfirmedData({
        nzLabel: data.nzSlotLabel || formatFullSlot(selectedSlot.start, NZ_TZ),
        localLabel: data.localSlotLabel || formatFullSlot(selectedSlot.start, activeTimeZone),
        result: data.booking || null,
      });
      setPhase("confirmed");
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not update your time. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!uid || !sig) return;
    setSubmitError("");
    setCancelling(true);

    try {
      const res = await fetch("/api/reschedule-consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          uid,
          sig,
          reason: reason.trim(),
          visitorTimeZone: activeTimeZone,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        nzSlotLabel?: string;
        localSlotLabel?: string;
      };

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to cancel right now. Please try again.");
      }

      setConfirmedData({
        nzLabel: data.nzSlotLabel || "",
        localLabel: data.localSlotLabel || "",
        result: null,
      });
      setPhase("cancelled");
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not cancel your meeting right now.",
      );
    } finally {
      setCancelling(false);
    }
  };

  const stripeUrl =
    (import.meta.env.VITE_STRIPE_COACHING_LINK as string | undefined)?.trim() || "";
  const isViewingNz = activeTimeZone === NZ_TZ;

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-background text-foreground flex flex-col">
      <header className="border-b border-white/[0.06] bg-background/85 backdrop-blur-md">
        <div className="container-px py-3 sm:py-4 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center">
            <Logo variant="nav" scrolled />
          </Link>
          <Link
            to="/online-coaching"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-gold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Online Coaching
          </Link>
        </div>
      </header>

      <main className="flex-1 py-10 md:py-16">
        <div className="container-px max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="eyebrow">Reschedule Consultation</span>
            <h1 className="mt-3 font-display font-black text-3xl sm:text-5xl leading-tight">
              Pick a New Time With <span className="text-gold-gradient">Coach Ranjit</span>
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-foreground/70">
              Select a new 30-minute slot below — your Google Meet invite &amp; WhatsApp
              confirmation will update automatically.
            </p>
          </div>

          <div className="relative rounded-2xl bg-[#0B0B0E]/95 border border-white/[0.09] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] overflow-hidden">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/45 to-transparent" />

            {phase === "loading" && (
              <div className="py-24 px-6 flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
                <Loader2 className="w-7 h-7 animate-spin text-gold" />
                <span>Loading your consultation details...</span>
              </div>
            )}

            {phase === "error" && (
              <div className="py-16 px-6 text-center max-w-md mx-auto space-y-5">
                <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/30 grid place-items-center mx-auto">
                  <AlertTriangle className="w-7 h-7 text-amber-400" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-white">
                    Reschedule Link Unavailable
                  </h2>
                  <p className="mt-2 text-sm text-foreground/75">{authError}</p>
                </div>
                <Link to="/online-coaching" className="btn-gold btn-gold-hover inline-flex text-sm">
                  Book a Consultation <ExternalLink className="w-4 h-4" />
                </Link>
              </div>
            )}

            {phase === "ready" && booking && (
              <ConsultationSlotPicker
                rawSlots={rawSlots}
                slotsLoading={slotsLoading}
                selectedSlot={selectedSlot}
                onSelectSlot={setSelectedSlot}
                activeTimeZone={activeTimeZone}
                detectedTimeZone={detectedTimeZone}
                onChangeTimeZone={setActiveTimeZone}
                submitting={submitting}
                errorMsg={submitError}
                onConfirm={handleConfirmReschedule}
                title="Free Online Coaching Consultation"
                description={`Hi ${booking.firstName}, choose a new time below. Your former booking will be automatically released once confirmed.`}
                formerTimeUtc={booking.startTime}
                showReasonInput
                reason={reason}
                onChangeReason={setReason}
                onCancelBooking={handleCancelBooking}
                cancelling={cancelling}
                confirmPrefix="Reschedule to"
                submittingLabel="Updating..."
              />
            )}

            {phase === "cancelled" && confirmedData && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: EASE_LUXURY }}
                className="p-6 sm:p-10 text-center space-y-6"
              >
                <div className="w-16 h-16 rounded-full border border-red-400/35 bg-red-500/10 grid place-items-center mx-auto">
                  <Check className="w-8 h-8 text-red-300" />
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-muted-foreground font-bold">
                    Booking Cancelled
                  </span>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-black text-white">
                    Consultation Cancelled, {booking?.firstName || "Friend"}
                  </h2>
                  <p className="mt-2 text-sm text-foreground/75 max-w-md mx-auto">
                    Your slot{confirmedData.nzLabel ? ` (${confirmedData.nzLabel})` : ""} has been
                    cancelled on Cal.com and Coach Ranjit&apos;s calendar is now updated.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link to="/online-coaching" className="btn-gold btn-gold-hover text-sm">
                    Book a New Consultation <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            )}

            {phase === "confirmed" && confirmedData && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: EASE_LUXURY }}
                className="p-6 sm:p-10 text-center space-y-6"
              >
                <div className="w-16 h-16 rounded-full border border-gold/40 bg-gold/10 grid place-items-center mx-auto shadow-[0_0_30px_-5px_rgba(212,175,55,0.4)]">
                  <Check className="w-8 h-8 text-gold" />
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-gold font-bold">
                    <Sparkles className="w-3.5 h-3.5" /> Time Updated
                  </span>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-black text-gold-gradient">
                    Consultation Rescheduled, {booking?.firstName || "Friend"}!
                  </h2>
                  <p className="mt-2 text-sm text-foreground/75 max-w-md mx-auto">
                    Your updated calendar invite and WhatsApp confirmation have been sent
                    automatically.
                  </p>
                </div>

                <div className="max-w-lg mx-auto rounded-2xl bg-white/[0.03] border border-white/[0.08] p-5 text-left space-y-3 text-xs sm:text-sm">
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-semibold text-white">{confirmedData.nzLabel}</div>
                      {!isViewingNz && (
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Your Local Time: {confirmedData.localLabel}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Video className="w-4 h-4 text-gold shrink-0" />
                    <span>
                      {confirmedData.result?.meetingUrl ? (
                        <a
                          href={confirmedData.result.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gold hover:underline font-medium inline-flex items-center gap-1"
                        >
                          Join Google Meet Link <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        "Updated Google Meet link attached in your calendar invite"
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-gold shrink-0" />
                    <span className="text-foreground/80">
                      Updated WhatsApp &amp; calendar reminders active
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {stripeUrl && (
                    <a
                      href={stripeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold btn-gold-hover text-sm"
                    >
                      Pay NZ$350 Founding Offer <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <Link to="/online-coaching" className="btn-ghost btn-ghost-hover text-xs">
                    Back to Online Coaching
                  </Link>
                </div>
              </motion.div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold" /> Zero-pressure 30-min call
            </span>
            <span>15-min buffer after every session</span>
            <span>Instant calendar &amp; WhatsApp sync</span>
          </div>
        </div>
      </main>
    </div>
  );
}

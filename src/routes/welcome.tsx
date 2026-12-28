import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  MailCheck,
  MessageCircle,
  ShieldAlert,
  Smartphone,
} from "lucide-react";
import Logo from "@/components/site/Logo";
import { SITE_CONFIG } from "@/config/site-config";
import { trackPageView } from "@/lib/analytics";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "Welcome to Kaler Body Focus | Payment Confirmed" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Verified client onboarding access for Kaler Body Focus Online Coaching.",
      },
    ],
  }),
  component: WelcomePage,
});

interface VerifiedState {
  status: "loading" | "verified" | "locked";
  firstName?: string;
  amountDisplay?: string;
  errorMessage?: string;
}

function WelcomePage() {
  const [state, setState] = useState<VerifiedState>({ status: "loading" });

  const trainerizeLoginUrl =
    (import.meta.env.VITE_TRAINERIZE_LOGIN_URL as string | undefined)?.trim() ||
    "https://my.trainerize.com";

  useEffect(() => {
    trackPageView("/welcome");

    async function verifyAccess() {
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get("session_id")?.trim() || undefined;

      try {
        const res = await fetch("/api/verify-welcome", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });

        const data = (await res.json()) as {
          verified?: boolean;
          firstName?: string;
          amountDisplay?: string;
          error?: string;
        };

        if (res.ok && data.verified) {
          // Strip ?session_id=... from URL bar & history immediately once exchanged for HttpOnly AES-GCM cookie
          if (window.location.search) {
            window.history.replaceState({}, "", "/welcome");
          }
          setState({
            status: "verified",
            firstName: data.firstName || "Founding Client",
            amountDisplay: data.amountDisplay || "NZ$350",
          });
          return;
        }

        setState({
          status: "locked",
          errorMessage:
            data.error ||
            "This onboarding pass requires a verified online coaching checkout in your current browser.",
        });
      } catch {
        setState({
          status: "locked",
          errorMessage: "Unable to verify payment right now. Please refresh or message Coach Ranjit.",
        });
      }
    }

    void verifyAccess();
  }, []);

  return (
    <main className="min-h-[100dvh] bg-ink text-foreground flex flex-col justify-between overflow-x-clip">
      <header className="border-b border-white/[0.06] bg-[#070709]/90 backdrop-blur-xl">
        <div className="container-px py-3 sm:py-4 flex items-center justify-between gap-3">
          <Link to="/online-coaching" aria-label="Kaler Body Focus" className="flex items-center shrink-0">
            <Logo variant="nav" scrolled />
          </Link>
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[10px] sm:text-[11px] font-medium text-gold-soft whitespace-nowrap shrink-0">
            <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold" /> Client Onboarding
          </span>
        </div>
      </header>

      <section className="py-8 sm:py-14 md:py-16 flex-1 flex items-center">
        <div className="container-px max-w-2xl mx-auto w-full min-w-0">
          {state.status === "loading" && (
            <div className="rounded-2xl sm:rounded-3xl bg-[#0B0B0E]/95 border border-white/[0.08] p-8 sm:p-10 text-center">
              <Loader2 className="w-8 h-8 text-gold animate-spin mx-auto" />
              <p className="mt-4 text-xs sm:text-sm text-foreground/80">
                Verifying your payment securely with Stripe...
              </p>
            </div>
          )}

          {state.status === "locked" && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="relative rounded-2xl sm:rounded-3xl bg-[#0B0B0E]/95 border border-white/[0.08] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.88)] overflow-hidden"
            >
              <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
              <div className="p-6 sm:p-10 text-center min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 grid place-items-center mx-auto">
                  <ShieldAlert className="w-6 h-6 text-gold" />
                </div>
                <h1 className="mt-5 font-display font-black text-xl sm:text-3xl leading-tight">
                  Payment Verification Required
                </h1>
                <p className="mt-3 text-xs sm:text-sm text-foreground/75 max-w-md mx-auto leading-relaxed">
                  {state.errorMessage}
                </p>

                <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link to="/enroll" className="btn-gold btn-gold-hover w-full sm:w-auto text-sm">
                    Complete Enrollment <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/online-coaching"
                    className="btn-ghost btn-ghost-hover w-full sm:w-auto text-sm"
                  >
                    Book Free Consultation
                  </Link>
                </div>

                <p className="mt-6 text-[11px] text-muted-foreground">
                  Already paid on another device? Check your email inbox for your ABC Trainerize
                  activation link, or{" "}
                  <a
                    href={SITE_CONFIG.whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold hover:underline"
                  >
                    message Coach Ranjit on WhatsApp
                  </a>
                  .
                </p>
              </div>
            </motion.div>
          )}

          {state.status === "verified" && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="relative rounded-2xl sm:rounded-3xl bg-[#0B0B0E]/95 border border-white/[0.08] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.88)] overflow-hidden"
            >
              <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/65 to-transparent" />
              <div className="p-5 sm:p-8 md:p-10 min-w-0">
                <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] sm:text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Payment Confirmed ({state.amountDisplay})
                </div>

                <h1 className="mt-4 font-display font-black text-[1.6rem] leading-[1.15] sm:text-4xl tracking-tight">
                  Welcome to Kaler Body Focus,{" "}
                  <span className="text-gold-gradient">{state.firstName}!</span>
                </h1>
                <p className="mt-3 text-xs sm:text-sm text-foreground/75 leading-relaxed">
                  Your 12-week founding coaching spot is locked in. Here is everything happening next:
                </p>

                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl bg-white/[0.025] border border-white/[0.07] p-4 sm:p-5 flex items-start gap-3 sm:gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-gold/10 border border-gold/25 grid place-items-center shrink-0">
                      <MailCheck className="w-4 h-4 text-gold" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display font-bold text-sm sm:text-base">
                        1. Check Your Email for Your Trainerize Login (~15 mins)
                      </h2>
                      <p className="mt-1 text-xs text-foreground/70 leading-relaxed">
                        Your ABC Trainerize Pro account is being activated automatically. You&apos;ll
                        receive an encrypted link to set your own private password within ~15 minutes
                        (please check Spam/Promotions if you don&apos;t see it).
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/[0.025] border border-white/[0.07] p-4 sm:p-5 flex items-start gap-3 sm:gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-gold/10 border border-gold/25 grid place-items-center shrink-0">
                      <Smartphone className="w-4 h-4 text-gold" />
                    </div>
                    <div className="w-full min-w-0 flex-1">
                      <h2 className="font-display font-bold text-sm sm:text-base">
                        2. Download ABC Trainerize App
                      </h2>
                      <p className="mt-1 text-xs text-foreground/70 leading-relaxed">
                        Once you set your password from the email invite, sign in on mobile or web:
                      </p>
                      <div className="mt-4 grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
                        <a
                          href="https://apps.apple.com/app/abc-trainerize/id1032578428"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-gold btn-gold-hover w-full sm:w-auto text-xs !py-2.5 !px-4"
                        >
                          Download iOS App <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        <a
                          href="https://play.google.com/store/apps/details?id=com.trainerize.trainerize"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-ghost btn-ghost-hover w-full sm:w-auto text-xs !py-2.5 !px-4"
                        >
                          Download Android App <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        <a
                          href={trainerizeLoginUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto px-4 py-2.5 rounded-full border border-white/10 text-xs hover:border-gold hover:text-gold transition-colors inline-flex items-center justify-center gap-1.5"
                        >
                          Web Portal <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                  <span className="text-xs text-muted-foreground">
                    Need help getting started? Message Ranjit directly.
                  </span>
                  <a
                    href={SITE_CONFIG.whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:underline whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" /> Message +64 22 074 9673
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      <footer className="py-6 border-t border-white/[0.06] text-center text-[11px] text-muted-foreground">
        <div className="container-px max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-5">
          <span>© {new Date().getFullYear()} Kaler Body Focus · Christchurch, New Zealand</span>
        </div>
      </footer>
    </main>
  );
}

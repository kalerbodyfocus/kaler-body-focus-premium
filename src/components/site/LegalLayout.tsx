import { Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import Logo from "./Logo";
import { SITE_CONFIG } from "@/config/site-config";

interface LegalLayoutProps {
  eyebrow: string;
  title: string;
  lastUpdated?: string;
  children: React.ReactNode;
}

export function LegalLayout({
  eyebrow,
  title,
  lastUpdated = "December 2026",
  children,
}: LegalLayoutProps) {
  return (
    <main className="min-h-screen bg-ink text-foreground flex flex-col justify-between">
      <header className="border-b border-white/[0.06] bg-[#070709]/90 backdrop-blur-xl sticky top-0 z-40">
        <div className="container-px py-3.5 flex flex-wrap items-center justify-between gap-4">
          <Link to="/" aria-label="Kaler Body Focus Homepage" className="flex items-center shrink-0">
            <Logo variant="nav" scrolled />
          </Link>

          <nav className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <Link to="/privacy-policy" className="hover:text-gold transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-gold transition-colors">
              Terms &amp; Disclaimer
            </Link>
            <Link to="/refund-policy" className="hover:text-gold transition-colors">
              Refund Policy
            </Link>
            <Link
              to="/online-coaching"
              className="inline-flex items-center gap-1.5 text-gold font-medium hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Online Coaching
            </Link>
          </nav>
        </div>
      </header>

      <section className="py-12 md:py-20 flex-1">
        <div className="container-px max-w-3xl mx-auto">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="mt-3 font-display font-black text-3xl sm:text-5xl tracking-tight">
            {title}
          </h1>
          <p className="mt-3 text-xs text-muted-foreground">
            Last updated: {lastUpdated} · Kaler Body Focus (Christchurch, New Zealand)
          </p>

          <div className="mt-8 rounded-3xl bg-[#0B0B0E]/95 border border-white/[0.08] p-6 sm:p-10 space-y-8 text-sm sm:text-base text-foreground/80 leading-relaxed">
            {children}

            <div
              id="health-disclaimer"
              className="scroll-mt-24 rounded-2xl bg-white/[0.03] border border-gold/25 p-5 sm:p-6 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-gold font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" /> Health &amp; Medical Disclaimer
              </div>
              <p className="text-xs sm:text-sm text-foreground/75 leading-relaxed">
                Personal training, exercise programming, and general nutrition guidance provided by
                Kaler Body Focus are for educational and fitness purposes only and are not medical
                advice, physiotherapy, or clinical diagnosis. Always consult a qualified healthcare
                professional before starting a new exercise or nutrition programme, especially if
                you have pre-existing injuries, medical conditions, or are pregnant/postpartum.
                Individual results vary depending on starting point, consistency, and adherence.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-8 border-t border-white/[0.06] text-xs text-muted-foreground">
        <div className="container-px max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© {new Date().getFullYear()} Kaler Body Focus · Christchurch, New Zealand</div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy-policy" className="hover:text-gold transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-gold transition-colors">
              Terms &amp; Health Disclaimer
            </Link>
            <Link to="/refund-policy" className="hover:text-gold transition-colors">
              Refund Policy
            </Link>
            <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="hover:text-gold transition-colors">
              {SITE_CONFIG.contactEmail}
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}

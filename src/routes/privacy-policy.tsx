import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout } from "@/components/site/LegalLayout";
import { SITE_CONFIG } from "@/config/site-config";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Kaler Body Focus" },
      {
        name: "description",
        content:
          "How Kaler Body Focus collects, uses, and protects your personal and fitness consultation information under the New Zealand Privacy Act 2020.",
      },
    ],
    links: [{ rel: "canonical", href: "/privacy-policy" }],
  }),
  component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
  return (
    <LegalLayout eyebrow="Legal & Privacy" title="Privacy Policy">
      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          1. Overview (New Zealand Privacy Act 2020)
        </h2>
        <p>
          Kaler Body Focus respects your privacy and handles all personal information in accordance
          with the New Zealand Privacy Act 2020. By submitting an inquiry, booking a free
          consultation, or enrolling in coaching, you agree to the practices described here.
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          2. Information We Collect
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-foreground/75">
          <li>
            <strong>Contact details:</strong> Name, email address, phone number, and WhatsApp
            number.
          </li>
          <li>
            <strong>Fitness profile:</strong> Age, weight, height, goals, training history,
            preferred coaching language, and any injury or health notes you choose to share.
          </li>
          <li>
            <strong>Booking &amp; billing records:</strong> Consultation timestamps and payment
            confirmation status (card numbers are processed directly by Stripe and are never
            stored on our servers).
          </li>
        </ul>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          3. How Your Information Is Used
        </h2>
        <p>
          We use your information strictly to schedule your consultation, send Google Meet invites,
          confirmation/reminder notifications (via email and WhatsApp), prepare personalised
          coaching plans inside ABC Trainerize, and provide ongoing coaching support. We never sell
          or rent your personal information to third parties.
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          4. Trusted Service Providers
        </h2>
        <p>
          To run scheduling, secure payments, messaging, and coaching delivery, relevant data is
          processed securely through Cal.com, Google Meet/Calendar, Stripe, Meta WhatsApp Cloud API,
          Resend (email delivery), and ABC Trainerize.
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-display font-bold text-lg sm:text-xl text-white">
          5. Your Rights &amp; Contact
        </h2>
        <p>
          You have the right to request access to, correction of, or deletion of any personal
          information we hold about you. To make a request or opt out of WhatsApp/email reminders,
          contact us at{" "}
          <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="text-gold hover:underline">
            {SITE_CONFIG.contactEmail}
          </a>
          .
        </p>
      </div>
    </LegalLayout>
  );
}

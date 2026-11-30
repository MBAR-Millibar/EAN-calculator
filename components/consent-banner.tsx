"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  CONSENT_OPEN_EVENT,
  CONSENT_TEXT,
  onConsentChange,
  openConsentSettings,
  readConsent,
  writeConsent,
  type Consent,
} from "@/lib/millibar-consent";
import { GA_ID, LEGACY_CONSENT_KEY } from "@/components/analytics";

/** Asks once for all *.millibar.io sites; the choice is kept in the shared `mbar_consent` cookie. */
export function ConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!readConsent(LEGACY_CONSENT_KEY)) setIsVisible(true);
    const onOpen = () => setIsVisible(true);
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    const stop = onConsentChange((value) => setIsVisible(value === null));
    return () => {
      window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
      stop();
    };
  }, []);

  const choose = (value: Consent) => {
    writeConsent(value, [GA_ID]);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="consent-banner fixed bottom-0 left-0 right-0 z-50 p-4 bg-card border-t border-border shadow-lg"
    >
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground text-center sm:text-left">
          {CONSENT_TEXT}{" "}
          <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
            Privacy policy
          </Link>
        </p>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => choose("declined")}>
            Decline
          </Button>
          <Button size="sm" onClick={() => choose("accepted")}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Reopens the banner so the visitor can change or withdraw consent. */
export function CookieSettingsLink({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={openConsentSettings}>
      Cookie settings
    </button>
  );
}

"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { onConsentChange, readConsent } from "@/lib/millibar-consent";

export const GA_ID = "G-Y0V9Z9XVY2";
/** Where this site kept the choice before the shared `mbar_consent` cookie; migrated once. */
export const LEGACY_CONSENT_KEY = "ean-calc-consent";

/** Loads Google Analytics only after the visitor accepts, here or on any other *.millibar.io site. */
export function Analytics() {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    setAccepted(readConsent(LEGACY_CONSENT_KEY) === "accepted");
    return onConsentChange((value) => setAccepted(value === "accepted"), [GA_ID]);
  }, []);

  if (!accepted) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
        `}
      </Script>
    </>
  );
}

"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "visitor_country";

// Visitor's 2-letter country code from IP (cached in localStorage), or null if unknown.
export function useCountry() {
  const [country, setCountry] = useState<string | null>(null);
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) { setCountry(cached); return; }
    } catch {}
    fetch("https://ipapi.co/country/")
      .then(r => r.text())
      .then(c => {
        const code = c.trim();
        if (!/^[A-Z]{2}$/.test(code)) return;
        setCountry(code);
        try { localStorage.setItem(STORAGE_KEY, code); } catch {}
      })
      .catch(() => setCountry(null));
  }, []);
  return country;
}

"use client";

import { useEffect } from "react";
import { useLocale } from "@/lib/i18n/locale-provider";
import type { RailMindLang } from "@/lib/railmind/link";

/**
 * Applies `rm_lang` from a RailMind link. Only a new link changes the
 * language; a later manual switch is kept. Renders nothing.
 */
export function RailMindLanguage({ lang }: { lang: RailMindLang | null }) {
  const { locale, setLocale } = useLocale();
  useEffect(() => {
    if (lang && lang !== locale) setLocale(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);
  return null;
}

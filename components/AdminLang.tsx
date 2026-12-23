"use client";

// Language for the admin Products section. Kept separate from the public site's
// language (key "db_lang") so a visitor-facing English choice never changes the
// admin: it always opens in Mongolian unless the admin picked English here.

import { createContext, useContext, useEffect, useState } from "react";
import type { Lang } from "@/lib/types";

const STORAGE_KEY = "db_admin_lang";

type Ctx = { lang: Lang; setLang: (lang: Lang) => void };
const AdminLangContext = createContext<Ctx>({ lang: "mn", setLang: () => {} });

export function AdminLangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("mn");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "mn") setLangState(stored);
    } catch { /* storage blocked: stay on Mongolian */ }
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
  }

  return <AdminLangContext.Provider value={{ lang, setLang }}>{children}</AdminLangContext.Provider>;
}

export function useAdminLang() {
  return useContext(AdminLangContext);
}

export function AdminLangToggle() {
  const { lang, setLang } = useAdminLang();
  return (
    <div className="flex items-center gap-0.5" role="group" aria-label="Language">
      {(["mn", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`text-[10px] font-semibold tracking-[0.12em] uppercase px-2.5 py-1.5 rounded-full transition ${
            lang === l ? "bg-cream text-ink" : "text-cream/50 hover:text-cream"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

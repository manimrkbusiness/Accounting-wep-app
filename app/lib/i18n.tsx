"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Lang = "en" | "ta";

type Entry = { en: string; ta: string };

/**
 * Shared UI strings (chrome, nav, buttons). Long-form marketing/legal copy lives inside each page
 * and is rendered bilingually there. The trader can switch language in Settings; it is remembered
 * in the browser.
 */
const strings: Record<string, Entry> = {
  // Common chrome
  "common.signIn": { en: "Sign in", ta: "உள்நுழைக" },
  "common.signUp": { en: "Sign up", ta: "பதிவு செய்க" },
  "common.getStarted": { en: "Get started free", ta: "இலவசமாக தொடங்குங்கள்" },
  "common.openWorkspace": { en: "Open workspace", ta: "பணியிடத்தைத் திறக்க" },
  "common.language": { en: "Language", ta: "மொழி" },
  "common.back": { en: "Back", ta: "பின்செல்" },
  "lang.en": { en: "English", ta: "English" },
  "lang.ta": { en: "தமிழ் (Tamil)", ta: "தமிழ்" },
  // Navigation (used by the workspace sidebar)
  "nav.dashboard": { en: "Dashboard", ta: "டாஷ்போர்டு" },
  "nav.harvesting": { en: "Coconut Harvesting", ta: "தென்னை அறுவடை" },
  "nav.purchases": { en: "Farmer purchase", ta: "விவசாயி கொள்முதல்" },
  "nav.stock": { en: "Stock", ta: "கையிருப்பு" },
  "nav.sales": { en: "Coconut sales", ta: "தேங்காய் விற்பனை" },
  "nav.huskPurchase": { en: "Husk purchase", ta: "மட்டை கொள்முதல்" },
  "nav.huskSale": { en: "Husk sale", ta: "மட்டை விற்பனை" },
  "nav.farmers": { en: "Farmers", ta: "விவசாயிகள்" },
  "nav.reminders": { en: "Harvest reminders", ta: "அறுவடை நினைவூட்டல்கள்" },
  "nav.buyers": { en: "Buyers", ta: "வாங்குபவர்கள்" },
  "nav.team": { en: "Team & vehicles", ta: "குழு & வாகனங்கள்" },
  "nav.expenses": { en: "Expenses", ta: "செலவுகள்" },
  "nav.transactions": { en: "Transactions", ta: "பரிவர்த்தனைகள்" },
  "nav.pending": { en: "Pending payments", ta: "நிலுவைப் பணம்" },
  "nav.cash": { en: "Cash book", ta: "பணப் புத்தகம்" },
  "nav.wastage": { en: "Wastage coconuts", ta: "வீண் தேங்காய்கள்" },
  "nav.settings": { en: "Settings", ta: "அமைப்புகள்" },
  // Page subtitles shown under each heading in the top bar
  "nav.dashboard.desc": { en: "Profit, stock, cash and outstanding balances at a glance.", ta: "இலாபம், கையிருப்பு, பணம் மற்றும் நிலுவைத் தொகைகள் ஒரே பார்வையில்." },
  "nav.harvesting.desc": { en: "Harvesting teams, the coconuts they harvest each day, and the labor you pay them.", ta: "அறுவடைக் குழுக்கள், அவர்கள் ஒவ்வொரு நாளும் அறுவடை செய்யும் தேங்காய்கள், அவர்களுக்குச் செலுத்தும் கூலி." },
  "nav.purchases.desc": { en: "Coconut bought from farmers and what is still in stock.", ta: "விவசாயிகளிடமிருந்து வாங்கிய தேங்காய் மற்றும் இன்னும் கையிருப்பில் உள்ளவை." },
  "nav.stock.desc": { en: "Weigh per-nut purchases into stock so they can go into a lorry load.", ta: "எண்ணிக்கை அடிப்படையிலான கொள்முதலை எடைபோட்டு கையிருப்பில் சேர்த்து, ஏற்றத் தயாராக்குங்கள்." },
  "nav.sales.desc": { en: "Coconut loads sold to buyers.", ta: "வாங்குபவர்களுக்கு விற்ற தேங்காய் சரக்குகள்." },
  "nav.huskPurchase.desc": { en: "Husk bought straight from a farmer, without any coconut.", ta: "தேங்காய் இல்லாமல், விவசாயியிடமிருந்து நேரடியாக வாங்கிய மட்டை." },
  "nav.huskSale.desc": { en: "Husk sold to buyers, from your coconut purchases or husk purchases.", ta: "உங்கள் தேங்காய் கொள்முதல் அல்லது மட்டை கொள்முதலில் இருந்து வாங்குபவர்களுக்கு விற்ற மட்டை." },
  "nav.farmers.desc": { en: "Farmer contacts and their farming locations.", ta: "விவசாயிகளின் தொடர்பு விவரங்கள் மற்றும் அவர்களின் விளைநிலங்கள்." },
  "nav.reminders.desc": { en: "Which farmers are due for the next harvest, and WhatsApp reminders to them.", ta: "எந்த விவசாயிகள் அடுத்த அறுவடைக்குத் தயார் என்பதும், அவர்களுக்கு WhatsApp நினைவூட்டல்களும்." },
  "nav.buyers.desc": { en: "Coconut and husk buyers you sell to.", ta: "நீங்கள் விற்கும் தேங்காய் மற்றும் மட்டை வாங்குபவர்கள்." },
  "nav.team.desc": { en: "Workers you pay and vehicles you run.", ta: "நீங்கள் கூலி கொடுக்கும் தொழிலாளர்கள் மற்றும் இயக்கும் வாகனங்கள்." },
  "nav.expenses.desc": { en: "Labor, transport, diesel, food and other costs.", ta: "கூலி, போக்குவரத்து, டீசல், உணவு மற்றும் பிற செலவுகள்." },
  "nav.transactions.desc": { en: "Every rupee in and out, day by day, across purchases, sales, expenses and the cash book.", ta: "கொள்முதல், விற்பனை, செலவுகள் மற்றும் பணப் புத்தகம் முழுவதும், நாளுக்கு நாள் உள்வரும்-வெளிச்செல்லும் ஒவ்வொரு ரூபாயும்." },
  "nav.pending.desc": { en: "Money to receive from buyers, and money to pay farmers, teams and for diesel and other costs.", ta: "வாங்குபவர்களிடமிருந்து பெறவேண்டிய பணம், மற்றும் விவசாயிகள், குழுக்கள், டீசல் உட்பட பிற செலவுகளுக்குச் செலுத்த வேண்டிய பணம்." },
  "nav.cash.desc": { en: "Capital, payments to farmers and receipts from buyers.", ta: "முதலீடு, விவசாயிகளுக்குச் செலுத்தியவை, வாங்குபவர்களிடமிருந்து பெற்றவை." },
  "nav.wastage.desc": { en: "Coconuts wasted at the weighing stage, and selling them off at a small rate.", ta: "எடைபோடும் நிலையில் வீணான தேங்காய்கள், அவற்றைக் குறைந்த விலையில் விற்பது." },
  "nav.settings.desc": { en: "Default purchase method, deduction rates, husk price and Kudume wastage.", ta: "இயல்புநிலை கொள்முதல் முறை, கழிவு விகிதங்கள், மட்டை விலை மற்றும் குடுமி வீணாகுதல்." },
  // Sub-pages (new-entry screens and account)
  "sub.purchaseNew": { en: "New purchase", ta: "புதிய கொள்முதல்" },
  "sub.purchaseNew.desc": { en: "Record coconut bought from a farmer. Costs are calculated for you.", ta: "விவசாயியிடமிருந்து வாங்கிய தேங்காயைப் பதிவு செய்யுங்கள். செலவுகள் தானாகக் கணக்கிடப்படும்." },
  "sub.saleNew": { en: "New sale", ta: "புதிய விற்பனை" },
  "sub.saleNew.desc": { en: "Pick the purchases going in this load, then enter the buyer and weighbridge details.", ta: "இந்தச் சரக்கில் செல்லும் கொள்முதல்களைத் தேர்ந்தெடுத்து, வாங்குபவர் மற்றும் எடைப்பாலம் விவரங்களை உள்ளிடுங்கள்." },
  "sub.huskSaleNew": { en: "New husk sale", ta: "புதிய மட்டை விற்பனை" },
  "sub.huskSaleNew.desc": { en: "Pick the husk you are selling, then enter the buyer, rate and any delivery costs.", ta: "நீங்கள் விற்கும் மட்டையைத் தேர்ந்தெடுத்து, வாங்குபவர், விலை மற்றும் ஏதேனும் டெலிவரி செலவுகளை உள்ளிடுங்கள்." },
  "sub.account": { en: "Account", ta: "கணக்கு" },
  "sub.account.desc": { en: "Your profile, business details and subscription.", ta: "உங்கள் சுயவிவரம், வணிக விவரங்கள் மற்றும் சந்தா." },
  // Sidebar + top bar chrome
  "chrome.traderWorkspace": { en: "Trader workspace", ta: "வணிகர் பணியிடம்" },
  "chrome.signedInAs": { en: "Signed in as", ta: "உள்நுழைந்தவர்" },
  "chrome.accountSettings": { en: "Account & settings", ta: "கணக்கு & அமைப்புகள்" },
  "chrome.signOut": { en: "Sign out", ta: "வெளியேறு" },
  "chrome.unsaved": { en: "Unsaved", ta: "சேமிக்கப்படவில்லை" },
  "chrome.opensUnsaved": { en: "Opens your unsaved entry", ta: "சேமிக்கப்படாத பதிவைத் திறக்கும்" },
  "chrome.loadingWorkspace": { en: "Loading workspace", ta: "பணியிடம் ஏற்றப்படுகிறது" },
  "chrome.loadingBody": { en: "Connecting to your private trader records.", ta: "உங்கள் தனிப்பட்ட வணிகர் பதிவுகளுடன் இணைக்கிறது." },
  "chrome.signInRequired": { en: "Sign in required", ta: "உள்நுழைவு தேவை" },
  "chrome.signInBody": { en: "Sign in to open your private trader workspace.", ta: "உங்கள் தனிப்பட்ட வணிகர் பணியிடத்தைத் திறக்க உள்நுழையவும்." },
  "chrome.goToSignIn": { en: "Go to sign in", ta: "உள்நுழைவுக்குச் செல்" }
};

type LangContextValue = { lang: Lang; setLang: (lang: Lang) => void; t: (key: string) => string };

const LangContext = createContext<LangContextValue>({ lang: "en", setLang: () => {}, t: (key) => key });

export const LANG_STORAGE_KEY = "ctd-lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LANG_STORAGE_KEY);
      if (stored === "en" || stored === "ta") {
        setLangState(stored);
        document.documentElement.lang = stored;
      }
    } catch {
      // ignore unavailable storage
    }
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    try { localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* ignore */ }
    try { document.documentElement.lang = next; } catch { /* ignore */ }
  };

  const t = (key: string) => strings[key]?.[lang] ?? strings[key]?.en ?? key;

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

/** Small language toggle used in the landing header and Settings. */
export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`lang-toggle ${className}`} role="group" aria-label="Language">
      <button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")} type="button">EN</button>
      <button className={lang === "ta" ? "active" : ""} onClick={() => setLang("ta")} type="button">த</button>
    </div>
  );
}

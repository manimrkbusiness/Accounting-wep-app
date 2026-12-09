"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { ArrowRight, Boxes, ClipboardCheck, Coins, Languages, Leaf, LineChart, Lock, Scale, ShoppingCart, Smartphone, Sprout, Truck, Wallet } from "lucide-react";
import { supabase } from "./supabaseClient";
import { useLang, LanguageToggle } from "./lib/i18n";

const landingCss = `
.landing { --g:#007a5e; --g-deep:#005b47; --ink:#202822; --muted:#657168; --line:#e4ece7; --bg:#fafaf7; --sage:#eff4ee; --gold:#c98a3e; --card:#fff; color:var(--ink); background:var(--bg); font-variant-numeric:tabular-nums; overflow-x:hidden; }
.landing * { box-sizing:border-box; }
.landing a { text-decoration:none; color:inherit; }
.landing h1, .landing h2, .landing h3, .landing p, .landing li, .landing summary, .landing .btn { overflow-wrap:anywhere; }
.wrap { max-width:1140px; margin:0 auto; padding-left:20px; padding-right:20px; }
.hero-inner > *, .show-grid > * { min-width:0; }

/* Header */
.lp-header { position:sticky; top:0; z-index:40; background:rgba(250,250,247,0.85); backdrop-filter:saturate(1.3) blur(10px); border-bottom:1px solid var(--line); }
.lp-nav { align-items:center; display:flex; gap:18px; justify-content:space-between; min-height:62px; }
.lp-brand { align-items:center; color:var(--g-deep); display:flex; font-size:0.82rem; font-weight:800; gap:9px; letter-spacing:0.06em; }
.lp-brand .mark { background:var(--g); border-radius:9px; color:#fff; display:grid; height:34px; place-items:center; width:34px; }
.lp-brand .mark.sm { height:26px; width:26px; border-radius:7px; }
.lp-links { align-items:center; display:flex; gap:26px; }
.lp-links a { color:var(--muted); font-size:0.9rem; font-weight:600; }
.lp-links a:hover { color:var(--g-deep); }
.lp-right { align-items:center; display:flex; gap:12px; }
.lp-right .btn { white-space:nowrap; overflow-wrap:normal; flex:none; }
.btn { align-items:center; border-radius:10px; cursor:pointer; display:inline-flex; font-weight:700; font-size:0.9rem; gap:7px; justify-content:center; min-height:42px; padding:10px 18px; text-align:center; transition:transform .15s ease, box-shadow .2s ease, background .2s ease; }
.btn.ghost { background:transparent; border:1px solid var(--line); color:var(--g-deep); }
.btn.ghost:hover { border-color:#bcd4c6; }
.btn.solid { background:var(--g); border:1px solid transparent; box-shadow:0 8px 20px rgba(0,122,94,0.22); color:#fff; }
.btn.solid:hover { background:var(--g-deep); transform:translateY(-1px); }
.btn.big { min-height:52px; padding:14px 24px; font-size:1rem; }
.btn.full { width:100%; }
.btn.link { background:transparent; color:var(--g-deep); font-weight:700; min-height:0; padding:0; }

/* Hero */
.hero { background:radial-gradient(900px 420px at 88% -8%, var(--sage) 0%, transparent 62%); }
.hero-inner { align-items:center; display:grid; gap:44px; grid-template-columns:1.05fr 0.95fr; padding:64px 0 54px; }
.eyebrow { color:var(--g); font-size:0.78rem; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; }
.hero h1 { font-size:clamp(1.85rem, 5.2vw, 3.4rem); line-height:1.1; letter-spacing:-0.025em; margin:14px 0 16px; }
.hero p.lead { color:var(--muted); font-size:1.1rem; line-height:1.6; max-width:30em; margin:0; }
.hero-cta { display:flex; flex-wrap:wrap; gap:12px; margin:26px 0 14px; }
.hero-note { color:var(--muted); font-size:0.88rem; margin:0; }
.hero-note b { color:var(--g-deep); }

/* Dashboard preview */
.preview { background:var(--card); border:1px solid var(--line); border-radius:18px; box-shadow:0 26px 60px rgba(16,40,28,0.14); overflow:hidden; }
.preview-top { align-items:center; background:var(--g-deep); color:#eaf4ec; display:flex; gap:9px; padding:12px 16px; font-size:0.84rem; font-weight:700; }
.preview-top .dots { display:flex; gap:5px; margin-left:auto; }
.preview-top .dots i { background:rgba(255,255,255,0.4); border-radius:50%; height:8px; width:8px; display:block; }
.preview-body { padding:16px; }
.sample-tag { background:var(--sage); border-radius:999px; color:var(--g-deep); display:inline-block; font-size:0.68rem; font-weight:800; letter-spacing:0.05em; margin-bottom:12px; padding:3px 10px; text-transform:uppercase; }
.pv-grid { display:grid; gap:10px; grid-template-columns:1fr 1fr; }
.pv-card { background:var(--bg); border:1px solid var(--line); border-radius:12px; padding:12px; }
.pv-card span { color:var(--muted); display:block; font-size:0.74rem; }
.pv-card strong { display:block; font-size:1.15rem; margin-top:3px; }
.pv-card strong.pos { color:var(--g); }
.pv-card strong.due { color:#b4703a; }
.pv-bar { background:var(--card); border:1px solid var(--line); border-radius:12px; margin-top:10px; padding:12px; }
.pv-bar .row { align-items:center; color:var(--muted); display:flex; font-size:0.8rem; justify-content:space-between; }
.pv-track { background:var(--sage); border-radius:6px; height:8px; margin-top:8px; overflow:hidden; }
.pv-track i { background:var(--g); display:block; height:100%; }

/* Sections */
.section { padding:66px 0; }
.section.sage { background:var(--sage); }
.sec-head { margin:0 auto 36px; max-width:44em; text-align:center; }
.sec-head .eyebrow { display:block; }
.sec-head h2 { font-size:clamp(1.55rem, 3.4vw, 2.25rem); letter-spacing:-0.02em; margin:10px 0 10px; }
.sec-head p { color:var(--muted); font-size:1.02rem; line-height:1.55; margin:0 auto; max-width:38em; }

.grid-3 { display:grid; gap:18px; grid-template-columns:repeat(3,1fr); }
.card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:24px; transition:transform .2s ease, box-shadow .2s ease; }
.card:hover { transform:translateY(-4px); box-shadow:0 16px 36px rgba(16,40,28,0.1); }
.c-icon { align-items:center; background:var(--sage); border-radius:11px; color:var(--g); display:inline-flex; height:46px; justify-content:center; width:46px; }
.card h3 { font-size:1.08rem; margin:14px 0 7px; }
.card p { color:var(--muted); font-size:0.93rem; line-height:1.55; margin:0; }

.steps { counter-reset:step; display:grid; gap:18px; grid-template-columns:repeat(3,1fr); }
.step { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:24px; position:relative; }
.step .num { align-items:center; background:var(--g); border-radius:50%; color:#fff; display:inline-flex; font-weight:800; height:38px; justify-content:center; width:38px; }
.step h3 { font-size:1.06rem; margin:14px 0 7px; }
.step p { color:var(--muted); font-size:0.93rem; line-height:1.55; margin:0; }

/* Dashboard showcase */
.show-grid { align-items:center; display:grid; gap:40px; grid-template-columns:1fr 1fr; }
.show-points { display:grid; gap:16px; margin:0; padding:0; list-style:none; }
.show-points li { border-left:3px solid var(--g); padding:2px 0 2px 16px; }
.show-points strong { display:block; font-size:1.02rem; }
.show-points span { color:var(--muted); font-size:0.92rem; }

/* Everyday */
.mini-3 { display:grid; gap:18px; grid-template-columns:repeat(3,1fr); }
.mini { text-align:center; }
.mini .c-icon { margin:0 auto; }
.mini h3 { font-size:1.04rem; margin:12px 0 6px; }
.mini p { color:var(--muted); font-size:0.92rem; line-height:1.5; margin:0; }

/* Pricing */
.price { background:var(--card); border:1px solid var(--line); border-radius:20px; box-shadow:0 20px 48px rgba(16,40,28,0.1); margin:0 auto; max-width:440px; padding:34px; text-align:center; }
.price .amt { align-items:baseline; display:flex; gap:6px; justify-content:center; }
.price .amt b { color:var(--g-deep); font-size:3rem; font-weight:800; line-height:1; }
.price .amt span { color:var(--muted); }
.price .trial { color:var(--g); font-weight:700; margin:12px 0 4px; }
.price .sub { color:var(--muted); font-size:0.86rem; margin:0 0 20px; }
.price ul { display:grid; gap:11px; list-style:none; margin:0 0 24px; padding:0; text-align:left; }
.price li { font-size:0.93rem; padding-left:28px; position:relative; }
.price li::before { color:var(--g); content:"✓"; font-weight:800; left:5px; position:absolute; }

/* FAQ */
.faq { margin:0 auto; max-width:760px; }
.faq details { background:var(--card); border:1px solid var(--line); border-radius:12px; margin-bottom:12px; overflow:hidden; }
.faq summary { align-items:center; cursor:pointer; display:flex; font-size:1rem; font-weight:700; gap:14px; justify-content:space-between; list-style:none; padding:18px 20px; }
.faq summary::-webkit-details-marker { display:none; }
.faq summary .chev { color:var(--g); flex:none; transition:transform .2s ease; }
.faq details[open] summary .chev { transform:rotate(45deg); }
.faq .ans { color:var(--muted); line-height:1.6; padding:0 20px 18px; margin:0; }

/* Final + footer */
.final { background:var(--g-deep); color:#eaf4ec; padding:76px 0; text-align:center; }
.final h2 { font-size:clamp(1.7rem, 3.6vw, 2.4rem); margin:0 0 10px; }
.final p { color:#cfe6d6; margin:0 0 24px; }
.final .btn.solid { background:#fff; color:var(--g-deep); box-shadow:none; }
.final .btn.solid:hover { background:#eef6f0; }
.footer { border-top:1px solid var(--line); }
.foot-inner { align-items:center; display:flex; flex-wrap:wrap; gap:16px 26px; justify-content:space-between; padding:26px 0; }
.foot-links { align-items:center; color:var(--muted); display:flex; flex-wrap:wrap; gap:18px; font-size:0.88rem; font-weight:600; }
.foot-links a:hover { color:var(--g-deep); }
.foot-copy { color:var(--muted); font-size:0.82rem; }

.reveal { opacity:0; transform:translateY(20px); transition:opacity .6s ease, transform .6s ease; }
.reveal.in { opacity:1; transform:none; }

@media (max-width:900px) {
  .hero-inner, .show-grid { grid-template-columns:1fr; }
  .grid-3, .steps, .mini-3 { grid-template-columns:1fr; }
  .hero-inner { gap:30px; padding:40px 0 44px; }
}
@media (max-width:900px) { .lp-links { display:none; } }
@media (max-width:820px) { .lp-right .sign-in { display:none; } }
@media (max-width:760px) { .section { padding:52px 0; } }
@media (max-width:420px) { .lp-nav { gap:10px; } .lp-brand { font-size:0.72rem; } .lp-brand .mark { height:30px; width:30px; } .lp-right { gap:8px; } .lp-right .btn.solid { padding:9px 13px; } }
@media (prefers-reduced-motion: reduce) {
  .reveal { opacity:1; transform:none; transition:none; }
}
`;

export default function LandingPage() {
  const { lang } = useLang();
  const L = (en: string, ta: string) => (lang === "ta" ? ta : en);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setSession(data.session); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => { if (active) setSession(next); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (!("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("in")); return; }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add("in"); observer.unobserve(entry.target); } });
    }, { threshold: 0.12 });
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [lang]);

  const startHref = session ? "/dashboard" : "/login";
  const startLabel = session ? L("Open workspace", "பணியிடம்") : L("Start Free", "தொடங்கு");

  const benefits = [
    { icon: ClipboardCheck, title: L("Keep every record together", "எல்லா பதிவுகளும் ஒரே இடத்தில்"), body: L("No more searching through notebooks or scattered calculations. Your daily business records stay organised in one place.", "நோட்டுப் புத்தகங்களிலும் சிதறிய கணக்குகளிலும் தேடுவது இல்லை. உங்கள் தினசரி வணிகப் பதிவுகள் ஒரே இடத்தில் ஒழுங்காக இருக்கும்.") },
    { icon: Boxes, title: L("Know where your stock stands", "கையிருப்பு நிலையை அறியுங்கள்"), body: L("Follow what you purchase, what you sell, and what remains ready to sell.", "நீங்கள் வாங்கியது, விற்றது, விற்பனைக்கு மீதம் இருப்பது எவ்வளவு என்பதைக் கண்காணியுங்கள்.") },
    { icon: Coins, title: L("Stay on top of your money", "உங்கள் பணத்தை கண்காணியுங்கள்"), body: L("Track expenses, payments, outstanding balances and profit from your recorded transactions.", "உங்கள் பதிவு செய்த பரிவர்த்தனைகளில் இருந்து செலவுகள், பணம், நிலுவைத் தொகை, லாபத்தைக் கண்காணியுங்கள்.") },
  ];

  const features = [
    { icon: ShoppingCart, title: L("Record every purchase", "ஒவ்வொரு கொள்முதலையும் பதிவு"), body: L("Track coconuts bought from farmers — by weight or per nut. Rates, related costs, advances and husk adjustments stay in one place.", "விவசாயிகளிடமிருந்து வாங்கிய தேங்காயை — எடை அல்லது தேங்காய் எண்ணிக்கை மூலம் — பதிவு செய்யுங்கள். விலை, தொடர்புடைய செலவுகள், முன்பணம், மட்டை சரிசெய்தல் அனைத்தும் ஒரே இடத்தில்.") },
    { icon: Scale, title: L("Know your available stock", "கிடைக்கும் கையிருப்பை அறியுங்கள்"), body: L("Track weighed stock, quantities sold and wastage — so you can see what is available and the real cost of your stock.", "எடைபோட்ட கையிருப்பு, விற்ற அளவு, வீணானது ஆகியவற்றைக் கண்காணித்து — என்ன கிடைக்கிறது, உங்கள் கையிருப்பின் உண்மையான செலவு என்ன என்பதைப் பாருங்கள்.") },
    { icon: Truck, title: L("Manage sales with confidence", "நம்பிக்கையுடன் விற்பனை செய்யுங்கள்"), body: L("Record your buyers, quantities and selling rates. Connect each sale to your stock and review the margin.", "வாங்குபவர்கள், அளவுகள், விற்பனை விலைகளைப் பதிவு செய்யுங்கள். ஒவ்வொரு விற்பனையையும் உங்கள் கையிருப்புடன் இணைத்து லாபத்தைப் பாருங்கள்.") },
    { icon: Leaf, title: L("Track husk separately", "மட்டையைத் தனியாகக் கண்காணியுங்கள்"), body: L("Manage husk received or purchased, record husk sales, and see the income and costs of your husk business on their own.", "பெற்ற அல்லது வாங்கிய மட்டையை நிர்வகித்து, மட்டை விற்பனையைப் பதிவு செய்து, மட்டை வணிகத்தின் வருமானத்தையும் செலவையும் தனியாகப் பாருங்கள்.") },
    { icon: Wallet, title: L("Keep every rupee accounted for", "ஒவ்வொரு ரூபாயையும் கணக்கில் வையுங்கள்"), body: L("Record labour, transport, loading and other expenses. Track payments made to farmers and money received from buyers.", "கூலி, போக்குவரத்து, ஏற்றுதல் மற்றும் பிற செலவுகளைப் பதிவு செய்யுங்கள். விவசாயிகளுக்குச் செலுத்தியதையும் வாங்குபவர்களிடமிருந்து பெற்றதையும் கண்காணியுங்கள்.") },
    { icon: LineChart, title: L("See how your business is doing", "வணிகம் எப்படி நடக்கிறது என்று பாருங்கள்"), body: L("Review sales margins, stock value, husk performance, expenses and outstanding balances — from one dashboard.", "விற்பனை லாபம், கையிருப்பு மதிப்பு, மட்டை செயல்திறன், செலவுகள், நிலுவைத் தொகை — அனைத்தையும் ஒரே டாஷ்போர்டில் பாருங்கள்.") },
  ];

  const steps = [
    { n: "1", title: L("Record what you buy", "நீங்கள் வாங்குவதைப் பதிவு செய்யுங்கள்"), body: L("Add the farmer, quantity or weight, purchase rate and related costs. The purchase details and amounts owed stay together.", "விவசாயி, அளவு அல்லது எடை, கொள்முதல் விலை, தொடர்புடைய செலவுகளைச் சேர்க்கவும். கொள்முதல் விவரங்களும் நிலுவைத் தொகையும் ஒன்றாக இருக்கும்.") },
    { n: "2", title: L("Keep stock and sales updated", "கையிருப்பு, விற்பனையைப் புதுப்பியுங்கள்"), body: L("Record stock, coconut sales and husk transactions as business happens.", "வணிகம் நடக்கும்போதே கையிருப்பு, தேங்காய் விற்பனை, மட்டை பரிவர்த்தனைகளைப் பதிவு செய்யுங்கள்.") },
    { n: "3", title: L("Check your money and profit", "உங்கள் பணத்தையும் லாபத்தையும் பாருங்கள்"), body: L("Track payments, expenses, outstanding balances and performance whenever you need them.", "உங்களுக்குத் தேவைப்படும்போது பணம், செலவுகள், நிலுவைத் தொகை, செயல்திறனைக் கண்காணியுங்கள்.") },
  ];

  const everyday = [
    { icon: Smartphone, title: L("Simple to use", "பயன்படுத்த எளிது"), body: L("A straightforward way to record your daily business — without complicated accounting workflows.", "சிக்கலான கணக்கியல் இல்லாமல், உங்கள் தினசரி வணிகத்தைப் பதிவு செய்வதற்கான நேரடியான வழி.") },
    { icon: Languages, title: L("English & Tamil", "ஆங்கிலம் & தமிழ்"), body: L("Use BizzTrack in the language you're comfortable with.", "உங்களுக்கு வசதியான மொழியில் BizzTrack-ஐப் பயன்படுத்துங்கள்.") },
    { icon: Lock, title: L("Your own private workspace", "உங்கள் சொந்த தனிப்பட்ட பணியிடம்"), body: L("Your business records stay in your workspace, separate from other traders.", "உங்கள் வணிகப் பதிவுகள் மற்ற வியாபாரிகளிடமிருந்து தனியாக, உங்கள் பணியிடத்தில் இருக்கும்.") },
  ];

  const faqs = [
    { q: L("Who is BizzTrack for?", "BizzTrack யாருக்காக?"), a: L("It's designed for coconut traders who buy from farmers, manage stock, sell coconuts or husk, and want a clearer view of their business records.", "விவசாயிகளிடமிருந்து வாங்கி, கையிருப்பை நிர்வகித்து, தேங்காய் அல்லது மட்டை விற்று, தங்கள் வணிகப் பதிவுகளை தெளிவாகப் பார்க்க விரும்பும் தேங்காய் வியாபாரிகளுக்காக வடிவமைக்கப்பட்டது.") },
    { q: L("Can I record purchases by weight or by coconut count?", "எடை அல்லது தேங்காய் எண்ணிக்கை மூலம் பதிவு செய்யலாமா?"), a: L("Yes. BizzTrack supports purchase recording by weight or per-nut pricing, so you can track different purchasing methods.", "ஆம். எடை அல்லது தேங்காய் எண்ணிக்கை விலை இரண்டையும் BizzTrack ஆதரிக்கிறது, எனவே வெவ்வேறு கொள்முதல் முறைகளைக் கண்காணிக்கலாம்.") },
    { q: L("Can I manage coconut and husk separately?", "தேங்காய், மட்டையை தனியாக நிர்வகிக்கலாமா?"), a: L("Yes. BizzTrack has dedicated functionality for coconut trading and husk transactions, so you can review their records and performance separately.", "ஆம். தேங்காய் வியாபாரத்திற்கும் மட்டை பரிவர்த்தனைகளுக்கும் தனி வசதி உள்ளது, எனவே அவற்றின் பதிவுகளையும் செயல்திறனையும் தனியாகப் பார்க்கலாம்.") },
    { q: L("Can I track what buyers owe me and what I owe farmers?", "வாங்குபவர் எனக்குத் தரவேண்டியது, நான் விவசாயிக்குத் தரவேண்டியது கண்காணிக்கலாமா?"), a: L("Yes. Record payments and review outstanding balances, so you always know which amounts are still pending.", "ஆம். பணத்தைப் பதிவு செய்து நிலுவைத் தொகையைப் பாருங்கள், எந்தத் தொகைகள் இன்னும் நிலுவையில் உள்ளன என்பதை எப்போதும் அறியுங்கள்.") },
    { q: L("Can I use BizzTrack on my phone?", "தொலைபேசியில் பயன்படுத்தலாமா?"), a: L("Yes. BizzTrack works through its website and is designed for supported mobile browsers.", "ஆம். BizzTrack அதன் இணையதளம் வழியாக வேலை செய்கிறது, ஆதரிக்கப்படும் மொபைல் உலாவிகளுக்காக வடிவமைக்கப்பட்டுள்ளது.") },
    { q: L("Is BizzTrack available in Tamil?", "BizzTrack தமிழில் உள்ளதா?"), a: L("Yes. BizzTrack supports English and Tamil, so you can use the language you're more comfortable with.", "ஆம். ஆங்கிலம் மற்றும் தமிழ் இரண்டையும் ஆதரிக்கிறது, உங்களுக்கு வசதியான மொழியைப் பயன்படுத்தலாம்.") },
    { q: L("What happens after my free trial?", "இலவச சோதனைக்குப் பிறகு என்ன?"), a: L("You get a 9-day free trial, followed by a subscription of ₹519 per month under the current plan. You can cancel anytime.", "9 நாள் இலவச சோதனை கிடைக்கும், பின்னர் தற்போதைய திட்டத்தின்படி மாதம் ₹519 சந்தா. எப்போது வேண்டுமானாலும் ரத்து செய்யலாம்.") },
    { q: L("Are my business records private?", "என் வணிகப் பதிவுகள் தனிப்பட்டவையா?"), a: L("BizzTrack keeps each trader's workspace and records separate. For how data is handled, read our Privacy Policy.", "ஒவ்வொரு வியாபாரியின் பணியிடமும் பதிவுகளும் தனியாக வைக்கப்படுகின்றன. தரவு எவ்வாறு கையாளப்படுகிறது என்பதற்கு, எங்கள் தனியுரிமைக் கொள்கையைப் படியுங்கள்.") },
  ];

  const Chevron = () => (<svg className="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>);

  return (
    <main className="landing">
      <style>{landingCss}</style>

      <header className="lp-header">
        <div className="wrap lp-nav">
          <div className="lp-brand"><span className="mark"><Sprout size={20} strokeWidth={2.4} aria-hidden="true" /></span><strong>BIZZTRACK</strong></div>
          <nav className="lp-links" aria-label="Primary">
            <a href="#features">{L("Features", "அம்சங்கள்")}</a>
            <a href="#how-it-works">{L("How It Works", "எப்படி வேலை செய்கிறது")}</a>
            <a href="#pricing">{L("Pricing", "விலை")}</a>
            <a href="#faq">{L("FAQs", "கேள்விகள்")}</a>
          </nav>
          <div className="lp-right">
            <LanguageToggle />
            <Link className="btn ghost sign-in" href="/login">{L("Sign In", "உள்நுழை")}</Link>
            <Link className="btn solid" href={startHref}>{startLabel}</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hero">
        <div className="wrap hero-inner">
          <div className="hero-copy reveal">
            <span className="eyebrow">{L("Made for coconut traders", "தேங்காய் வியாபாரிகளுக்காக")}</span>
            <h1>{L("Know what you bought, sold, and earned.", "நீங்கள் வாங்கியது, விற்றது, சம்பாதித்தது — தெளிவாக அறியுங்கள்.")}</h1>
            <p className="lead">{L("BizzTrack brings your coconut purchases, stock, sales, husk, expenses and payments together — so you can manage your business with clarity, every day.", "உங்கள் தேங்காய் கொள்முதல், கையிருப்பு, விற்பனை, மட்டை, செலவுகள், பணம் அனைத்தையும் ஒன்றாகக் கொண்டுவருகிறது — எனவே உங்கள் வணிகத்தை தினமும் தெளிவாக நிர்வகிக்கலாம்.")}</p>
            <div className="hero-cta">
              <Link className="btn solid big" href={startHref}>{session ? L("Open workspace", "பணியிடம்") : L("Start Your Free Trial", "இலவச சோதனையைத் தொடங்குங்கள்")}</Link>
              <a className="btn ghost big" href="#how-it-works">{L("See How It Works", "எப்படி வேலை செய்கிறது")}</a>
            </div>
            <p className="hero-note"><b>{L("9 days free", "9 நாட்கள் இலவசம்")}</b> · {L("Then ₹519/month", "பின் ₹519/மாதம்")} · {L("No card needed to start", "தொடங்க கார்டு தேவையில்லை")}</p>
          </div>
          <div className="hero-visual reveal">
            <div className="preview">
              <div className="preview-top"><Sprout size={15} strokeWidth={2.4} aria-hidden="true" /> {L("BizzTrack dashboard", "BizzTrack டாஷ்போர்டு")}<span className="dots"><i /><i /><i /></span></div>
              <div className="preview-body">
                <span className="sample-tag">{L("Sample data", "மாதிரி தரவு")}</span>
                <div className="pv-grid">
                  <div className="pv-card"><span>{L("Net profit", "நிகர லாபம்")}</span><strong className="pos">₹1,24,500</strong></div>
                  <div className="pv-card"><span>{L("Stock ready", "தயாரான கையிருப்பு")}</span><strong>8,400 {L("nuts", "தேங்காய்")}</strong></div>
                  <div className="pv-card"><span>{L("Buyers owe you", "வாங்குபவர் நிலுவை")}</span><strong className="pos">₹1,72,500</strong></div>
                  <div className="pv-card"><span>{L("You owe farmers", "விவசாயி நிலுவை")}</span><strong className="due">₹1,21,000</strong></div>
                </div>
                <div className="pv-bar">
                  <div className="row"><span>{L("Coconut", "தேங்காய்")}</span><span>₹92,000</span></div>
                  <div className="pv-track"><i style={{ width: "74%" }} /></div>
                  <div className="row" style={{ marginTop: 10 }}><span>{L("Husk", "மட்டை")}</span><span>₹32,500</span></div>
                  <div className="pv-track"><i style={{ width: "40%" }} /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why BizzTrack */}
      <section className="section">
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">{L("A simpler way to manage your trade", "உங்கள் வியாபாரத்தை நிர்வகிக்க எளிய வழி")}</span>
            <h2>{L("Less paperwork. More clarity.", "குறைந்த எழுத்து வேலை. அதிக தெளிவு.")}</h2>
            <p>{L("When purchases, stock and payments are recorded in different places, it's hard to know where your business stands. BizzTrack keeps everything organised in one place.", "கொள்முதல், கையிருப்பு, பணம் வெவ்வேறு இடங்களில் பதிவானால், வணிகம் எங்கே நிற்கிறது என்று அறிவது கடினம். BizzTrack அனைத்தையும் ஒரே இடத்தில் ஒழுங்காக வைக்கிறது.")}</p>
          </div>
          <div className="grid-3">
            {benefits.map((b) => { const Icon = b.icon; return (
              <article className="card reveal" key={b.title}><span className="c-icon"><Icon size={22} strokeWidth={2.1} aria-hidden="true" /></span><h3>{b.title}</h3><p>{b.body}</p></article>
            ); })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section sage" id="features">
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">{L("Everything you need", "உங்களுக்குத் தேவையான அனைத்தும்")}</span>
            <h2>{L("One place for your entire coconut trade.", "உங்கள் முழு தேங்காய் வியாபாரத்திற்கும் ஒரே இடம்.")}</h2>
            <p>{L("From buying coconuts to checking your profit, BizzTrack helps you keep every part of your business connected.", "தேங்காய் வாங்குவதில் இருந்து லாபத்தைச் சரிபார்ப்பது வரை, உங்கள் வணிகத்தின் ஒவ்வொரு பகுதியையும் இணைத்து வைக்க BizzTrack உதவுகிறது.")}</p>
          </div>
          <div className="grid-3">
            {features.map((f) => { const Icon = f.icon; return (
              <article className="card reveal" key={f.title}><span className="c-icon"><Icon size={22} strokeWidth={2.1} aria-hidden="true" /></span><h3>{f.title}</h3><p>{f.body}</p></article>
            ); })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section" id="how-it-works">
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">{L("Simple from day one", "முதல் நாளிலிருந்தே எளிமை")}</span>
            <h2>{L("Three steps to clearer business records.", "தெளிவான வணிகப் பதிவுகளுக்கு மூன்று படிகள்.")}</h2>
            <p>{L("You already know your trade. BizzTrack simply helps you keep the numbers organised.", "உங்கள் வியாபாரம் உங்களுக்கே தெரியும். எண்களை ஒழுங்காக வைக்க BizzTrack உதவுகிறது, அவ்வளவுதான்.")}</p>
          </div>
          <div className="steps">
            {steps.map((s) => (
              <div className="step reveal" key={s.n}><span className="num">{s.n}</span><h3>{s.title}</h3><p>{s.body}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard showcase */}
      <section className="section sage">
        <div className="wrap show-grid">
          <div className="reveal">
            <span className="eyebrow">{L("Your business at a glance", "உங்கள் வணிகம் ஒரே பார்வையில்")}</span>
            <h2 style={{ fontSize: "clamp(1.5rem,3.2vw,2.1rem)", letterSpacing: "-0.02em", margin: "10px 0 12px" }}>{L("The numbers that matter, when you need them.", "முக்கியமான எண்கள், தேவைப்படும்போது.")}</h2>
            <p style={{ color: "var(--muted)", lineHeight: 1.6, margin: "0 0 22px", maxWidth: "34em" }}>{L("See what's in stock, what you've sold, what you owe and what you've earned — without putting together separate calculations.", "கையிருப்பில் என்ன உள்ளது, என்ன விற்றீர்கள், என்ன தரவேண்டும், என்ன சம்பாதித்தீர்கள் என்பதை — தனித்தனி கணக்குகள் போடாமல் பாருங்கள்.")}</p>
            <ul className="show-points">
              <li><strong>{L("Available stock", "கிடைக்கும் கையிருப்பு")}</strong><span>{L("Know what remains ready for sale.", "விற்பனைக்கு மீதம் இருப்பதை அறியுங்கள்.")}</span></li>
              <li><strong>{L("Sales & margins", "விற்பனை & லாபம்")}</strong><span>{L("Review sales performance and associated costs.", "விற்பனை செயல்திறனையும் தொடர்புடைய செலவுகளையும் பாருங்கள்.")}</span></li>
              <li><strong>{L("Outstanding balances", "நிலுவைத் தொகைகள்")}</strong><span>{L("See pending payments from buyers and amounts due to farmers.", "வாங்குபவர் நிலுவை, விவசாயிக்குத் தரவேண்டிய தொகைகளைப் பாருங்கள்.")}</span></li>
              <li><strong>{L("Husk & expenses", "மட்டை & செலவுகள்")}</strong><span>{L("Track the extra income and costs that affect your business.", "உங்கள் வணிகத்தைப் பாதிக்கும் கூடுதல் வருமானம், செலவுகளைக் கண்காணியுங்கள்.")}</span></li>
            </ul>
          </div>
          <div className="reveal">
            <div className="preview">
              <div className="preview-top"><LineChart size={15} strokeWidth={2.4} aria-hidden="true" /> {L("Profit & payments", "லாபம் & பணம்")}<span className="dots"><i /><i /><i /></span></div>
              <div className="preview-body">
                <span className="sample-tag">{L("Sample data", "மாதிரி தரவு")}</span>
                <div className="pv-grid">
                  <div className="pv-card"><span>{L("Return (ROI)", "வருவாய் (ROI)")}</span><strong className="pos">+22.4%</strong></div>
                  <div className="pv-card"><span>{L("Coconut profit", "தேங்காய் லாபம்")}</span><strong className="pos">₹92,000</strong></div>
                  <div className="pv-card"><span>{L("Husk profit", "மட்டை லாபம்")}</span><strong className="pos">₹32,500</strong></div>
                  <div className="pv-card"><span>{L("Unpaid costs", "செலுத்தாத செலவு")}</span><strong className="due">₹9,400</strong></div>
                </div>
                <div className="pv-bar">
                  <div className="row"><span>{L("Received from buyers", "வாங்குபவரிடமிருந்து பெற்றது")}</span><span>₹2,10,000</span></div>
                  <div className="pv-track"><i style={{ width: "63%" }} /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Built for everyday */}
      <section className="section">
        <div className="wrap">
          <div className="sec-head reveal"><h2>{L("Made for the way you work.", "நீங்கள் வேலை செய்யும் விதத்திற்கு ஏற்ப.")}</h2></div>
          <div className="mini-3">
            {everyday.map((e) => { const Icon = e.icon; return (
              <div className="mini reveal" key={e.title}><span className="c-icon"><Icon size={22} strokeWidth={2.1} aria-hidden="true" /></span><h3>{e.title}</h3><p>{e.body}</p></div>
            ); })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="section sage" id="pricing">
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">{L("Straightforward pricing", "நேரடியான விலை")}</span>
            <h2>{L("Start free. Keep it simple.", "இலவசமாகத் தொடங்கு. எளிமையாக வை.")}</h2>
            <p>{L("Try BizzTrack with your own business records and see how it helps you stay organised.", "உங்கள் சொந்த வணிகப் பதிவுகளுடன் BizzTrack-ஐ முயற்சித்து, அது எப்படி ஒழுங்காக இருக்க உதவுகிறது என்று பாருங்கள்.")}</p>
          </div>
          <div className="price reveal">
            <p className="trial">{L("9-day free trial", "9 நாள் இலவச சோதனை")}</p>
            <div className="amt"><b>₹519</b><span>{L("/ month", "/ மாதம்")}</span></div>
            <p className="sub">{L("After your trial ends.", "உங்கள் சோதனை முடிந்த பிறகு.")}</p>
            <ul>
              <li>{L("Coconut purchase management", "தேங்காய் கொள்முதல் மேலாண்மை")}</li>
              <li>{L("Stock and weighbridge records", "கையிருப்பு மற்றும் எடை பதிவுகள்")}</li>
              <li>{L("Sales and margins", "விற்பனை மற்றும் லாபம்")}</li>
              <li>{L("Husk tracking", "மட்டை கண்காணிப்பு")}</li>
              <li>{L("Expenses and cash book", "செலவுகள் மற்றும் பணப் புத்தகம்")}</li>
              <li>{L("Business dashboard and reports", "வணிக டாஷ்போர்டு மற்றும் அறிக்கைகள்")}</li>
              <li>{L("English and Tamil support", "ஆங்கிலம் மற்றும் தமிழ் ஆதரவு")}</li>
            </ul>
            <Link className="btn solid big full" href={startHref}>{session ? L("Open workspace", "பணியிடம்") : L("Start Your Free Trial", "இலவச சோதனையைத் தொடங்குங்கள்")}</Link>
            <p className="sub" style={{ margin: "14px 0 0" }}>{L("No card needed to start · Cancel anytime", "தொடங்க கார்டு தேவையில்லை · எப்போது வேண்டுமானாலும் ரத்து")}</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section" id="faq">
        <div className="wrap">
          <div className="sec-head reveal"><h2>{L("Common questions, simple answers.", "பொதுவான கேள்விகள், எளிய பதில்கள்.")}</h2></div>
          <div className="faq reveal">
            {faqs.map((item) => (
              <details key={item.q}>
                <summary>{item.q}<Chevron /></summary>
                <p className="ans">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="final reveal">
        <div className="wrap">
          <h2>{L("Ready to manage your coconut business more clearly?", "உங்கள் தேங்காய் வணிகத்தை தெளிவாக நிர்வகிக்கத் தயாரா?")}</h2>
          <p>{L("Bring your purchases, stock, sales and payments into one organised place.", "உங்கள் கொள்முதல், கையிருப்பு, விற்பனை, பணம் அனைத்தையும் ஒரே ஒழுங்கான இடத்திற்குக் கொண்டு வாருங்கள்.")}</p>
          <Link className="btn solid big" href={startHref}>{session ? L("Open workspace", "பணியிடம்") : L("Get Started Free", "இலவசமாகத் தொடங்குங்கள்")} <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" /></Link>
          <p style={{ color: "#cfe6d6", fontSize: "0.86rem", margin: "16px 0 0" }}>{L("Start with a 9-day free trial.", "9 நாள் இலவச சோதனையுடன் தொடங்குங்கள்.")}</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="wrap foot-inner">
          <div className="lp-brand"><span className="mark sm"><Sprout size={15} strokeWidth={2.4} aria-hidden="true" /></span><div><strong style={{ display: "block" }}>BIZZTRACK</strong><span style={{ color: "var(--muted)", fontSize: "0.76rem", fontWeight: 500, letterSpacing: 0 }}>{L("Clear records for coconut traders.", "தேங்காய் வியாபாரிகளுக்கு தெளிவான பதிவுகள்.")}</span></div></div>
          <nav className="foot-links" aria-label="Footer">
            <a href="#features">{L("Features", "அம்சங்கள்")}</a>
            <a href="#how-it-works">{L("How It Works", "எப்படி")}</a>
            <a href="#pricing">{L("Pricing", "விலை")}</a>
            <Link href="/login">{L("Sign In", "உள்நுழை")}</Link>
            <Link href="/privacy">{L("Privacy Policy", "தனியுரிமை")}</Link>
            <Link href="/terms">{L("Terms of Service", "விதிமுறைகள்")}</Link>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Languages size={15} aria-hidden="true" /><LanguageToggle /></span>
          </nav>
          <span className="foot-copy">© {new Date().getFullYear()} BizzTrack</span>
        </div>
      </footer>
    </main>
  );
}

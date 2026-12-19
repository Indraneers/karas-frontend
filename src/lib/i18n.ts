import { create } from "zustand";
import { createElement, Fragment } from "react";

/**
 * Tiny EN/KH localization. Strings live here by key; components call
 * `useT()` and get `t("nav.home")`. The choice is remembered per device.
 * Add a key to `en` first: missing `km` keys fall back to English.
 */
export type Lang = "en" | "km";

const en = {
  "nav.newSale": "New sale",
  "nav.home": "Home",
  "nav.sales": "Sales",
  "nav.reports": "Reports",
  "nav.customers": "Customers",
  "nav.vehicles": "Vehicles",
  "nav.restock": "Restock",
  "nav.inventory": "Inventory",
  "nav.services": "Services",
  "nav.activity": "Activity",
  "nav.settings": "Settings",
  "nav.users": "Users",
  "shell.signOut": "Sign out",
  "shell.dark": "Dark mode",
  "shell.light": "Light mode",
  "shell.language": "Language",
  "shell.theme": "Theme",

  "pay.addItems": "Add items",
  "pay.pay": "Pay",
  "pay.hold": "Hold",
  "pay.clear": "Clear sale",
  "pay.paidInFull": "Paid in full",
  "pay.holdTheyOwe": "Hold · they owe",
  "pay.paidNow": "They paid now",
  "pay.nothing": "Nothing",
  "pay.half": "Half",
  "pay.stillOwes": "Still owes",
  "pay.payBy": "Pay by",
  "pay.holdOwes": "Hold · owes",
  "pay.discount": "Discount",
  "pay.back": "Back",
  "pay.days": "days",
  "pay.week1": "1 week",
  "pay.week2": "2 weeks",
  "pay.month1": "1 month",

  "history.visits": "Visits",
  "history.spent": "Spent",
  "history.owes": "Owes",
  "history.none": "No sales yet.",
  "history.older": "Show older",
  "history.paid": "Paid",
  "history.held": "Held",
  "history.noReading": "No reading",
  "history.sinceLast": "since last visit",
  "history.lower": "lower than before",
  "history.customerSub": "Every sale, newest first",
  "history.vehicleSub": "Sales and mileage, newest first",
  "history.open": "History",

  "sale.invoice": "Invoice",
  "sale.vehicle": "Vehicle",
  "sale.items": "Items",
  "sale.status": "Status",
  "sale.total": "Total",
  "sale.date": "Date",
  "sale.by": "By",
  "sale.paid": "Paid",
  "sale.held": "Held",
  "sale.owes": "Owes",

  "mileage.now": "Odometer now",
  "mileage.last": "Last",
  "mileage.lower": "Lower than last time",

  "table.total": "total",
  "table.page": "Page",
  "table.of": "of",
  "table.empty": "Nothing here yet.",
};

type Key = keyof typeof en;

const km: Partial<Record<Key, string>> = {
  "nav.newSale": "វិក្កយបត្រថ្មី",
  "nav.home": "ទំព័រដើម",
  "nav.sales": "ការលក់",
  "nav.reports": "របាយការណ៍",
  "nav.customers": "អតិថិជន",
  "nav.vehicles": "យានយន្ត",
  "nav.restock": "បន្ថែមស្តុក",
  "nav.inventory": "ស្តុកទំនិញ",
  "nav.services": "សេវាកម្ម",
  "nav.activity": "សកម្មភាព",
  "nav.settings": "ការកំណត់",
  "nav.users": "អ្នកប្រើប្រាស់",
  "shell.signOut": "ចាកចេញ",
  "shell.dark": "ពណ៌ងងឹត",
  "shell.light": "ពណ៌ភ្លឺ",
  "shell.language": "ភាសា",
  "shell.theme": "រូបរាង",

  "pay.addItems": "បន្ថែមទំនិញ",
  "pay.pay": "បង់ប្រាក់",
  "pay.hold": "ជំពាក់",
  "pay.clear": "សម្អាតការលក់",
  "pay.paidInFull": "បង់គ្រប់",
  "pay.holdTheyOwe": "ជំពាក់ · នៅខ្វះ",
  "pay.paidNow": "បង់ឥឡូវនេះ",
  "pay.nothing": "មិនទាន់បង់",
  "pay.half": "ពាក់កណ្ដាល",
  "pay.stillOwes": "នៅជំពាក់",
  "pay.payBy": "បង់មុន",
  "pay.holdOwes": "ជំពាក់ ·",
  "pay.discount": "បញ្ចុះតម្លៃ",
  "pay.back": "ត្រឡប់",
  "pay.days": "ថ្ងៃ",
  "pay.week1": "១ សប្ដាហ៍",
  "pay.week2": "២ សប្ដាហ៍",
  "pay.month1": "១ ខែ",

  "history.visits": "ចំនួនមក",
  "history.spent": "ចំណាយ",
  "history.owes": "ជំពាក់",
  "history.none": "មិនទាន់មានការលក់",
  "history.older": "មើលចាស់ៗ",
  "history.paid": "បានបង់",
  "history.held": "ជំពាក់",
  "history.noReading": "គ្មានគីឡូម៉ែត្រ",
  "history.sinceLast": "ចាប់ពីលើកមុន",
  "history.lower": "តិចជាងលើកមុន",
  "history.customerSub": "ការលក់ទាំងអស់ ថ្មីមុន",
  "history.vehicleSub": "ការលក់ និងគីឡូម៉ែត្រ ថ្មីមុន",
  "history.open": "ប្រវត្តិ",

  "sale.invoice": "វិក្កយបត្រ",
  "sale.vehicle": "យានយន្ត",
  "sale.items": "ទំនិញ",
  "sale.status": "ស្ថានភាព",
  "sale.total": "សរុប",
  "sale.date": "កាលបរិច្ឆេទ",
  "sale.by": "ដោយ",
  "sale.paid": "បានបង់",
  "sale.held": "ជំពាក់",
  "sale.owes": "ជំពាក់",

  "mileage.now": "គីឡូម៉ែត្រឥឡូវ",
  "mileage.last": "លើកមុន",
  "mileage.lower": "តិចជាងលើកមុន",

  "table.total": "សរុប",
  "table.page": "ទំព័រ",
  "table.of": "នៃ",
  "table.empty": "មិនទាន់មានទិន្នន័យ",
};

const dict: Record<Lang, Partial<Record<Key, string>>> = { en, km };

const STORAGE_KEY = "karas.lang";

function initialLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "en" || v === "km") return v;
  } catch { /* private mode */ }
  return "en";
}

interface LangState {
  lang: Lang;
  setLang: (l: Lang) => void;
}

export const useLang = create<LangState>((set) => ({
  lang: initialLang(),
  setLang: (lang) => {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
    document.documentElement.lang = lang === "km" ? "km" : "en";
    set({ lang });
  },
}));

export function translate(lang: Lang, key: Key): string {
  return dict[lang][key] ?? en[key];
}

export function useT() {
  const lang = useLang((s) => s.lang);
  return (key: Key) => translate(lang, key);
}

export type TKey = Key;

/* ── Text-keyed Khmer ────────────────────────────────────────────────
 * For everything else the English text is the key: wrap it and add the
 * Khmer to the area's file in src/lib/i18n-km/<area>.ts (default export,
 * Record<English, Khmer>). A missing entry just shows the English.
 *
 *   const tr = useTr();  tr("Save")            // strings, props, toasts in components
 *   <T>Save</T>                                // JSX anywhere, incl. column headers
 *   tr("{n} items", { n: 3 })                  // {name} placeholders
 *   trNow("Saved")                             // outside React (toasts in callbacks)
 */
const areaFiles = import.meta.glob<Record<string, string>>("./i18n-km/*.ts", { eager: true, import: "default" });
export const kmText: Record<string, string> = Object.assign({}, ...Object.values(areaFiles));

type Vars = Record<string, string | number>;
function fill(s: string, vars?: Vars) {
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

export function trIn(lang: Lang, text: string, vars?: Vars): string {
  return fill(lang === "km" ? kmText[text] ?? text : text, vars);
}

/** Current language, outside React. */
export function trNow(text: string, vars?: Vars): string {
  return trIn(useLang.getState().lang, text, vars);
}

export function useTr() {
  const lang = useLang((s) => s.lang);
  return (text: string, vars?: Vars) => trIn(lang, text, vars);
}

/** <T>Save</T> or <T vars={{ n }}>{"{n} items"}</T>: re-renders on language change. */
export function T({ children, vars }: { children: string; vars?: Vars }) {
  const lang = useLang((s) => s.lang);
  return createElement(Fragment, null, trIn(lang, children, vars));
}

/** date-fns locale for the current language. */
export { km as dateKm } from "date-fns/locale";

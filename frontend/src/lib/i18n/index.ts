"use client";

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import te from "./locales/te.json";
import en from "./locales/en.json";
import hi from "./locales/hi.json";

const resources = {
  te: { translation: te },
  en: { translation: en },
  hi: { translation: hi },
};

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: "en",
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });
}

export default i18n;

export function setAppLanguage(code: string) {
  const lng = ["te", "en", "hi"].includes(code) ? code : "en";
  void i18n.changeLanguage(lng);
  if (typeof document !== "undefined") {
    document.documentElement.lang = lng;
  }
}

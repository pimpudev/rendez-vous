"use client";

import { useSyncExternalStore } from "react";

export type SiteCurrency = "INR" | "EUR";

const currencyStorageKey = "rendez-vous-currency";
const listeners = new Set<() => void>();

function readCurrency(): SiteCurrency {
  try {
    return localStorage.getItem(currencyStorageKey) === "EUR" ? "EUR" : "INR";
  } catch {
    return "INR";
  }
}

function subscribe(listener: () => void) {
  if (typeof window === "undefined") return () => {};

  listeners.add(listener);
  const handleStorage = () => listener();
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getCurrencySnapshot() {
  return typeof window === "undefined" ? "INR" : readCurrency();
}

export function useSiteCurrency(): SiteCurrency {
  return useSyncExternalStore(subscribe, getCurrencySnapshot, () => "INR");
}

export function setSiteCurrency(currency: SiteCurrency) {
  try {
    localStorage.setItem(currencyStorageKey, currency);
  } catch {}
  listeners.forEach((listener) => listener());
}

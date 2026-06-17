import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function safeUUID(): string {
  if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export function safeAlert(msg: string): void {
  console.log("[USER ALERT]:", msg);
  try {
    if (typeof window !== 'undefined') {
      window.alert(msg);
    }
  } catch (e) {
    console.warn("window.alert blocked by sandboxed iframe environment:", e);
  }
}

export function safeConfirm(msg: string): boolean {
  try {
    if (typeof window !== 'undefined') {
      return window.confirm(msg);
    }
  } catch (e) {
    console.warn("window.confirm blocked by sandboxed iframe environment, automatically pre-confirming action.", e);
    return true;
  }
  return true;
}


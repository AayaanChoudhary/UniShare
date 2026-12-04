import "./env.js";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
export const hasGeminiKey = Boolean(
    apiKey && !apiKey.includes("your_gemini") && apiKey.trim().length > 10
);

export const ai = hasGeminiKey ? new GoogleGenAI({ apiKey }) : null;
export const GEMINI_PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const GEMINI_FAST_MODEL = process.env.GEMINI_FAST_MODEL || "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-4-hydrogen";

/**
 * POST /api/v1/voice/speak
 *
 * Body: { text: string, locale: "en" | "kn", speed?: number }
 *
 * Returns: audio/wav binary (the z-ai TTS service generates WAV by default).
 *
 * IMPORTANT: The z-ai TTS voices are tuned for Chinese/English. For
 * Kannada, the frontend uses the browser's SpeechSynthesis API as the
 * primary provider (better OS-level Indic voice coverage). This route
 * is therefore used primarily for English playback. When called with
 * locale=kn, we still attempt to synthesise; if the provider returns
 * nothing useful, the frontend will detect empty audio and fall back.
 *
 * Input text is chunked to ≤ 1000 chars per request (TTS API limit).
 */
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/api";

const MAX_INPUT = 4000; // chunk this many chars total across multiple calls
const CHUNK = 900;

function splitIntoChunks(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.match(/[^.!?।]+[.!?।]+/g) || [text];
  const chunks: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + s).length <= maxLen) {
      cur += s;
    } else {
      if (cur) chunks.push(cur.trim());
      // If a single sentence is longer than maxLen, hard-split it
      if (s.length > maxLen) {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));

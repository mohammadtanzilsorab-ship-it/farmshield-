/**
 * FarmShield AI 2.0 — Client-safe advisor constants.
 *
 * This file contains NO imports from z-ai-web-dev-sdk so it is safe to
 * import from client components. The actual `askAdvisor` function lives
 * in `src/lib/advisor.ts` (server-only) and is called via the
 * /api/advisor/chat route.
 */

export type AdvisorLocale = "en" | "kn";

export interface AdvisorTurn {
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface AdvisorResponse {
  reply: string;
  sources: Array<{ title: string; publisher: string; url: string; year?: string }>;
  expertConsultationRecommended: boolean;
  usedFallback: boolean;
  locale: AdvisorLocale;
}

/** Suggested first questions for the UI (English). */
export const SUGGESTED_QUESTIONS_EN = [
  "My tomato leaves are turning yellow. What should I do?",
  "Is the current weather favourable for disease development?",
  "How can I reduce the risk of disease spreading?",
  "When should I contact an agricultural expert?",
];

/** Suggested first questions for the UI (Kannada). */
export const SUGGESTED_QUESTIONS_KN = [
  "ನನ್ನ ಟೊಮೇಟೊ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತಿವೆ. ಏನು ಮಾಡಬೇಕು?",
  "ಪ್ರಸ್ತುತ ಹವಾಮಾನ ರೋಗ ಹರಡುವಿಕೆಗೆ ಅನುಕೂಲವಾಗಿದೆಯೇ?",
  "ರೋಗ ಹರಡುವ ಅಪಾಯವನ್ನು ಹೇಗೆ ಕಡಿಮೆ ಮಾಡಬಹುದು?",
  "ನಾನು ಯಾವಾಗ ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಬೇಕು?",
];


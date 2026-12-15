// src/lib/coach.ts
// Mentalni pomočnik: iz dnevnih vnosov (samozavest, fokus, motivacija)
// in zadnjih tekem sestavi kratke, konkretne nasvete.
// Deluje lokalno na napravi, brez pošiljanja osebnih podatkov na strežnik.

import type { MatchRecord, MindsetCheckIn } from "@/context/types";

export type CoachAdvice = {
  headline: string;
  tips: string[];
  focusArea: "confidence" | "focus" | "motivation" | "balanced";
};

const TIPS = {
  confidence: [
    "Write down 3 actions you did well in your last match or training.",
    "Before shooting, pick your corner early and commit – no second-guessing.",
    "Use a power pose and 3 slow breaths in the warm-up.",
  ],
  focus: [
    "Use a reset word (e.g. 'next') after every mistake and switch to the next action.",
    "In defence, watch the ball carrier's hips, not the ball.",
    "Do a 5-minute breathing drill: inhale 4 s, hold 4 s, exhale 6 s.",
  ],
  motivation: [
    "Set one small, measurable goal for the next training (e.g. 8/10 penalties).",
    "Remind yourself why you started playing handball – write it in your notes.",
    "Train with a teammate and challenge each other on shooting accuracy.",
  ],
  balanced: [
    "Great state of mind – keep your routine and sleep 8+ hours before matches.",
    "Visualise 3 successful attacks from your position before the next match.",
  ],
};

function avg(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function getCoachAdvice(
  checkIns: MindsetCheckIn[],
  matches: MatchRecord[] = [],
): CoachAdvice {
  if (checkIns.length === 0) {
    return {
      headline: "Add your first check-in to get personal advice.",
      tips: TIPS.balanced,
      focusArea: "balanced",
    };
  }

  // Zadnji 3 vnosi
  const recent = [...checkIns]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .slice(0, 3);
  const scores = {
    confidence: avg(recent.map((c) => c.confidence)),
    focus: avg(recent.map((c) => c.focus)),
    motivation: avg(recent.map((c) => c.motivation)),
  };

  const weakest = (Object.keys(scores) as (keyof typeof scores)[]).reduce((low, key) =>
    scores[key] < scores[low] ? key : low,
  );

  const tips: string[] = [];
  let focusArea: CoachAdvice["focusArea"] = "balanced";
  let headline = "You are in a good place mentally. Keep it up!";

  if (scores[weakest] < 3.5) {
    focusArea = weakest;
    headline = `Your ${weakest} has been lower lately (${scores[weakest].toFixed(1)}/5). Let's work on it.`;
    tips.push(...TIPS[weakest]);
  } else {
    tips.push(...TIPS.balanced);
  }

  // Dodaten nasvet glede na zadnjo tekmo
  const lastMatch = [...matches].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (lastMatch && lastMatch.stats.shots >= 4) {
    const pct = lastMatch.stats.goals / lastMatch.stats.shots;
    if (pct < 0.5) {
      tips.push(
        `Last match you scored ${lastMatch.stats.goals}/${lastMatch.stats.shots}. Add 15 minutes of shooting under pressure this week.`,
      );
    }
  }

  return { headline, tips, focusArea };
}

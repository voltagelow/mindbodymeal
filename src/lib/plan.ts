import type { Goal } from "./types";

const WORKOUTS: Record<Goal, { title: string; items: string[] }[]> = {
  lose: [
    { title: "Full-body circuit · 30 min", items: ["3 rounds: 12 squats, 10 push-ups, 12 lunges, 30s plank", "10 min brisk walk cool-down"] },
    { title: "Zone 2 cardio · 40 min", items: ["Brisk walk, cycle or jog at a pace where you can still talk", "5 min mobility"] },
    { title: "HIIT · 20 min", items: ["8 rounds: 30s jumping jacks / 30s rest", "8 rounds: 30s mountain climbers / 30s rest"] },
  ],
  maintain: [
    { title: "Strength · upper body · 35 min", items: ["3×10 push-ups", "3×12 rows (band or dumbbell)", "3×10 shoulder press", "3×30s plank"] },
    { title: "Yoga flow · 30 min", items: ["Sun salutations ×5", "Warrior sequence", "Hip openers + stretching"] },
    { title: "Strength · lower body · 35 min", items: ["3×12 goblet squats", "3×10 Romanian deadlifts", "3×12 glute bridges"] },
  ],
  gain: [
    { title: "Push day · 45 min", items: ["4×8 bench or push-ups (weighted)", "3×10 overhead press", "3×12 dips", "3×12 triceps extension"] },
    { title: "Pull day · 45 min", items: ["4×6 pull-ups or lat pulldown", "4×8 rows", "3×12 biceps curls", "3×15 face pulls"] },
    { title: "Leg day · 50 min", items: ["4×6 squats", "3×8 deadlifts", "3×12 lunges", "4×15 calf raises"] },
  ],
};

export const daySeed = (date: Date) => Math.floor(date.getTime() / 86400000);
export const dailyWorkout = (goal: Goal, seed: number) => WORKOUTS[goal][seed % WORKOUTS[goal].length];

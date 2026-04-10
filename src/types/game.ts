export interface Level {
  id: number;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  taskDescription: string;
  goal: string;
  example: string;
  lesson: string;
  xpReward: number;
  stars: number;
}

export interface UserState {
  level: number;
  xp: number;
  unlockedLevels: number[];
  isPremium: boolean;
  dailyStreak: number;
  lastPlayed: string | null;
  levelProgress: Record<number, number>;
}

export interface EvaluationResult {
  score: number;
  feedback: string;
  improvements: string[];
  stars: number;
}

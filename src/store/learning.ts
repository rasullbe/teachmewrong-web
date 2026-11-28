import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LearningState {
  completedStages: Record<string, string[]>;
  notes: Record<string, string>;
  answers: Record<string, string>;
  earnedXp: number;
  completeStage: (topicId: string, stage: string, xp?: number) => void;
  setNote: (topicId: string, note: string) => void;
  setAnswer: (key: string, answer: string) => void;
  resetTopic: (topicId: string) => void;
  resetAll: () => void;
}

export const useLearningStore = create<LearningState>()(
  persist(
    (set) => ({
      completedStages: {},
      notes: {},
      answers: {},
      earnedXp: 0,
      completeStage: (topicId, stage, xp = 0) =>
        set((state) => {
          const existing = state.completedStages[topicId] ?? [];
          if (existing.includes(stage) && xp === 0) return state;
          return {
            completedStages: {
              ...state.completedStages,
              [topicId]: existing.includes(stage) ? existing : [...existing, stage],
            },
            earnedXp: existing.includes(stage) ? state.earnedXp : state.earnedXp + xp,
          };
        }),
      setNote: (topicId, note) => set((state) => ({ notes: { ...state.notes, [topicId]: note } })),
      setAnswer: (key, answer) => set((state) => ({ answers: { ...state.answers, [key]: answer } })),
      resetTopic: (topicId) =>
        set((state) => {
          const completedStages = { ...state.completedStages };
          delete completedStages[topicId];
          return { completedStages };
        }),
      resetAll: () => set({ completedStages: {}, notes: {}, answers: {}, earnedXp: 0 }),
    }),
    { name: 'tmw.learning' },
  ),
);

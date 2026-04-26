'use client';

import { create } from 'zustand';

type ActiveModal = 'meal' | 'supplement' | 'symptom' | 'water' | 'checkin' | null;

interface HealthStore {
  quickAddOpen: boolean;
  activeModal: ActiveModal;
  setQuickAdd: (modal: ActiveModal) => void;
  closeQuickAdd: () => void;

  todayCalories: number;
  todayWaterMl: number;
  supplementsTaken: number;
  symptomsToday: number;
  setTodaySummary: (data: Partial<HealthStore>) => void;
}

export const useHealthStore = create<HealthStore>((set) => ({
  quickAddOpen: false,
  activeModal: null,
  setQuickAdd: (modal) => set({ quickAddOpen: true, activeModal: modal }),
  closeQuickAdd: () => set({ quickAddOpen: false, activeModal: null }),

  todayCalories: 0,
  todayWaterMl: 0,
  supplementsTaken: 0,
  symptomsToday: 0,
  setTodaySummary: (data) => set(data as Partial<HealthStore>),
}));

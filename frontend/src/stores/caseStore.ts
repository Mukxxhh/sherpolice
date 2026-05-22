import { create } from "zustand";

export type ActiveCase = {
  id: string;
  title: string;
  fir_number: string | null;
  law_applicable: string;
  priority_level: string;
};

type CaseState = {
  activeCase: ActiveCase | null;
  setActiveCase: (c: ActiveCase | null) => void;
};

export const useCaseStore = create<CaseState>((set) => ({
  activeCase: null,
  setActiveCase: (activeCase) => set({ activeCase }),
}));

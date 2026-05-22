import { create } from "zustand";

export type AlertItem = {
  id: string;
  title: string;
  severity: string;
  is_read: boolean;
  created_at: string;
};

type AlertState = {
  items: AlertItem[];
  unreadCount: number;
  setItems: (items: AlertItem[]) => void;
  markRead: (id: string) => void;
};

export const useAlertStore = create<AlertState>((set) => ({
  items: [],
  unreadCount: 0,
  setItems: (items) =>
    set({
      items,
      unreadCount: items.filter((a) => !a.is_read).length,
    }),
  markRead: (id) =>
    set((s) => {
      const items = s.items.map((a) => (a.id === id ? { ...a, is_read: true } : a));
      return { items, unreadCount: items.filter((a) => !a.is_read).length };
    }),
}));

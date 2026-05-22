import { create } from "zustand";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  tier?: 1 | 2 | 3;
  advisory?: string;
  createdAt: number;
};

const DEFAULT_ADVISORY =
  "Advisory only — IO/SHO is legally responsible for all decisions.";

type ChatState = {
  messages: ChatMessage[];
  isListening: boolean;
  isSending: boolean;
  addMessage: (msg: Omit<ChatMessage, "id" | "createdAt">) => void;
  setListening: (v: boolean) => void;
  setSending: (v: boolean) => void;
  clear: () => void;
};

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  isListening: false,
  isSending: false,
  addMessage: (msg) =>
    set((s) => ({
      messages: [
        ...s.messages,
        {
          ...msg,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          advisory: msg.advisory ?? DEFAULT_ADVISORY,
        },
      ],
    })),
  setListening: (isListening) => set({ isListening }),
  setSending: (isSending) => set({ isSending }),
  clear: () => set({ messages: [] }),
}));

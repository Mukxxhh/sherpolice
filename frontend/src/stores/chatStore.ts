import { create } from 'zustand'

interface ChatStore {
  isOpen: boolean
  assistantName: string
  setAssistantName: (name: string) => void
  openChat: () => void
  closeChat: () => void
}

export const useChatStore = create<ChatStore>((set) => ({
  isOpen: false,
  assistantName: 'ASSISTANT',
  setAssistantName: (name) => set({ assistantName: name }),
  openChat: () => set({ isOpen: true }),
  closeChat: () => set({ isOpen: false }),
}))

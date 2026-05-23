export type MessageRole = 'user' | 'assistant' | 'system'

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  timestamp: string
  isStreaming?: boolean
  isError?: boolean
  attachments?: AttachmentMeta[]
  actions?: QuickAction[]
  structuredData?: StructuredBlock[]
}

export interface AttachmentMeta {
  name: string
  type: string
  size: number
  ocrResult?: OCRResult
}

export interface OCRResult {
  rawText: string
  extractedFields: Record<string, unknown>
  confidence: number
  documentType: string
}

export interface QuickAction {
  label: string
  intent: string
  variant: 'primary' | 'secondary' | 'danger'
}

export interface StructuredBlock {
  type: 'case-card' | 'warrant-card' | 'bns-section' | 'protocol-guide' | 'alert-banner' | 'person-card'
  data: Record<string, unknown>
}

export interface AssistantContext {
  stationId?: string | null
  officerRank?: string
  officerName?: string
  assistantName: string
  pageContext?: string
  recentMessages?: { role: string; content: string }[]
}

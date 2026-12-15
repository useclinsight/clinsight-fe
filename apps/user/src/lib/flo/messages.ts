import type { ChatMessage, ChatResponse } from './chat-types';
export function getChatText(content: ChatResponse['content']) {
  if (typeof content.message === 'string') return content.message;
  if (typeof content.text === 'string') return content.text;
  if (typeof content.body === 'string') return content.body;
  if (Object.keys(content).length === 0) return '';

  return JSON.stringify(content);
}

export function mapChatMessage(message: ChatResponse): ChatMessage {
  const text =
    getChatText(
      typeof message.content === 'string' ? { message: message.content } : (message.content ?? {}),
    ) ||
    message.file?.name ||
    '';

  return {
    id: message.id,
    senderType: message.sender_type,
    content:
      typeof message.content === 'string' ? { message: message.content } : (message.content ?? {}),
    text,
    medicalCaseId: message.medical_case_id,
    userId: message.user_id,
    file: message.file ?? null,
    sentAt: message.sent_at,
  };
}

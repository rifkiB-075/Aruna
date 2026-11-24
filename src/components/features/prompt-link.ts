/** Tautan kartu topik beranda ke chatbot dengan pertanyaan yang sudah disiapkan. */
export function buildChatPromptHref(prompt: string): string {
  const question = prompt.trim();
  return question ? `/chat?q=${encodeURIComponent(question)}` : '/chat';
}

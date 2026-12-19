/** Veri içindeki dekoratif emojileri temizler (arayüzde ikonlarla karışmasın diye). */
const EMOJI = /(?:[\u{1F000}-\u{1FAFF}]|[☀-☄☆-✒✕-➿⭐⏰-⏿])️?/gu;

export function stripEmoji(text: string): string {
  return text.replace(EMOJI, '').replace(/\s{2,}/g, ' ').trim();
}

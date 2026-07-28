// The model's answer is still exactly what it said — this only strips the
// markdown/quoting artifacts (**bold**, stray *asterisks*, backticks,
// wrapping quotes, "#" headers, "-"/"*" bullet clutter) that make plain
// prose read like unrendered markdown instead of a clean write-up.
export function cleanLlmText(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/(^|\s)\*(\S)/g, '$1$2')
    .replace(/(\S)\*(\s|$)/g, '$1$2')
    .replace(/`+/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '• ')
    .replace(/["“”]/g, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Sentence: text up to . ! or ? (plus closing quotes). A point before a digit ("X9.3", "1.84 mSv") is a
 * decimal, not the end of a sentence; a comma decimal ("1,84") never splits.
 */
const SENTENCE = /(?:[^.!?]|[.!?](?=\d))+[.!?]+["')]*|(?:[^.!?]|[.!?](?=\d))+$/g;

/**
 * Split a line into pages a 7-10 year old can read at a glance (R1): whole sentences only, at most two
 * per page and about `maxChars` characters. A single very long sentence keeps its own page.
 */
export function paginateLine(text: string, maxChars = 96): string[] {
  const sentences = (text.match(SENTENCE) ?? [text]).map(sentence => sentence.trim()).filter(Boolean);
  const pages: string[] = [];
  let page: string[] = [];
  for (const sentence of sentences) {
    const candidate = [...page, sentence].join(" ");
    if (page.length && (page.length >= 2 || candidate.length > maxChars)) {
      pages.push(page.join(" "));
      page = [];
    }
    page.push(sentence);
  }
  if (page.length) pages.push(page.join(" "));
  return pages.length ? pages : [text];
}

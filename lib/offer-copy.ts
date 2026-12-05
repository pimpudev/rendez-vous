export function isDetailedOfferMarkdown(content: string) {
  return content.includes("\n") || /(?:^|\n)\s{0,3}(?:#{1,6}\s|[-*+]\s|\d+[.)]\s)|(?:\*\*|__|\[[^\]]+\]\([^)]+\))/.test(content);
}

export function shouldShowOfferSubtitle(subtitle: string) {
  const text = subtitle.trim();
  return Boolean(text) && !isDetailedOfferMarkdown(text);
}

export function shouldShowOfferDescription(description: string, subtitle: string) {
  const content = description.trim();
  return Boolean(content) && (content !== subtitle.trim() || isDetailedOfferMarkdown(content));
}

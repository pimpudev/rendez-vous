import assert from "node:assert/strict";
import { test } from "node:test";
import { isDetailedOfferMarkdown, shouldShowOfferDescription, shouldShowOfferSubtitle } from "../lib/offer-copy";

test("keeps a short duplicate as a subtitle only", () => {
  const subtitle = "Documents techniques / spécialisés";
  assert.equal(shouldShowOfferSubtitle(subtitle), true);
  assert.equal(shouldShowOfferDescription(subtitle, subtitle), false);
});

test("renders duplicated rich markdown as a description, not a subtitle", () => {
  const markdown = "**Conversation**\n\n## Les objectifs\n\n- Parler\n- Écouter";
  assert.equal(isDetailedOfferMarkdown(markdown), true);
  assert.equal(shouldShowOfferSubtitle(markdown), false);
  assert.equal(shouldShowOfferDescription(markdown, markdown), true);
});

test("renders a separate markdown description", () => {
  assert.equal(shouldShowOfferDescription("Paragraphe\n\nAutre paragraphe", "Sous-titre"), true);
  assert.equal(shouldShowOfferDescription("  ", "Sous-titre"), false);
});

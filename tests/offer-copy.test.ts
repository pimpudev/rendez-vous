import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OfferSkills, OfferThoughts } from "../app/offres/[slug]/offer-detail-points";
import { isDetailedOfferMarkdown, shouldShowOfferDescription, shouldShowOfferSubtitle } from "../lib/offer-copy";
import { isOfferSkill } from "../lib/course-offers";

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

test("renders one bubble per thought and escapes its text", () => {
  const html = renderToStaticMarkup(createElement(OfferThoughts, {
    thoughts: { fr: ["Première pensée", "<Deuxième pensée>"], en: [] },
  }));
  assert.equal((html.match(/<p /g) ?? []).length, 2);
  assert.match(html, /Première pensée/);
  assert.match(html, /&lt;Deuxième pensée&gt;/);
});

test("hides the thoughts block when there are no thoughts", () => {
  const html = renderToStaticMarkup(createElement(OfferThoughts, { thoughts: { fr: [], en: [] } }));
  assert.equal(html, "");
});

test("shows all four skills with their selected state", () => {
  const html = renderToStaticMarkup(createElement(OfferSkills, { skills: ["speaking", "listening"] }));
  assert.equal((html.match(/<li /g) ?? []).length, 4);
  assert.equal((html.match(/>Inclus<\/span>/g) ?? []).length, 2);
  assert.equal((html.match(/>Non inclus<\/span>/g) ?? []).length, 2);
  assert.equal((html.match(/line-through/g) ?? []).length, 2);
});

test("accepts only known offer skills", () => {
  assert.equal(isOfferSkill("speaking"), true);
  assert.equal(isOfferSkill("reading"), true);
  assert.equal(isOfferSkill("unknown"), false);
  assert.equal(isOfferSkill(null), false);
});

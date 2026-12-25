import { beforeEach, describe, expect, it } from "vitest";
import { installDomShim } from "./helpers/dom-shim";

function walk(root: Element): HTMLElement[] {
  const out: HTMLElement[] = [];
  const visit = (node: Element) => { out.push(node as HTMLElement); [...node.children].forEach(visit); };
  visit(root);
  return out;
}
const byClass = (root: Element, name: string) => walk(root).filter(el => el.classList?.contains(name));

describe("UI v2 in-play pieces", () => {
  beforeEach(() => { installDomShim(); });

  it("splits the accent word of the stamp title", async () => {
    const { splitAccent } = await import("../../src/ui/molecules/notice-stamp");
    expect(splitAccent("¡Bien hecho!")).toEqual({ lead: "¡Bien ", accent: "hecho", tail: "!" });
    expect(splitAccent("Great")).toEqual({ lead: "", accent: "Great", tail: "" });
  });

  it("shows at most two effect lines on a decision card and keeps all of them in the description", async () => {
    const { createDecisionCard } = await import("../../src/ui/molecules/decision-card");
    const card = createDecisionCard({
      index: 1, id: "fondo", glyph: "shield", label: "El fondo", voiceLine: "El fondo",
      effects: [{ label: "Usas algo de energía" }, { label: "Luego: ganas aire" }, { label: "Luego: ganas escudo" }],
    });
    expect(card.classList.contains("ui-hud-reply")).toBe(true);
    expect(byClass(card, "ui-decision__num")[0]?.textContent).toBe("2");
    expect(byClass(card, "ui-hud-reply__sub")[0]?.children).toHaveLength(2);
    const details = byClass(card, "ui-hud-reply__comparison")[0]!;
    expect(details.hidden).toBe(true);
    expect(details.textContent).toBe("Usas algo de energía. Luego: ganas aire. Luego: ganas escudo");
    expect(card.getAttribute("aria-describedby")).toBe(details.id);
  });

  it("builds the chapter result with its cards, and a chapters button only when it can open the menu", async () => {
    const { createChapterResult } = await import("../../src/ui/organisms/chapter-result");
    const state = {
      number: 2, patch: "/ui/v2/parche-c2.webp", poster: "/ui/v2/poster-c2.webp", voiceLine: "Listo.", action: "Seguir: Comida para todos",
      cards: [{ title: "Uno", picture: "/a.webp" }, { title: "Dos", picture: "/b.webp" }],
    };
    const plain = createChapterResult(state, { onNext: () => {} });
    expect(byClass(plain.root, "ui-collectible")).toHaveLength(2);
    expect(byClass(plain.root, "ui-result-pill")).toHaveLength(1);
    expect(byClass(plain.root, "ui-result__patch--poster")).toHaveLength(0);
    const withMenu = createChapterResult({ ...state, patch: undefined }, { onNext: () => {}, onChapters: () => {} });
    expect(byClass(withMenu.root, "ui-result-pill")).toHaveLength(2);
    expect(byClass(withMenu.root, "ui-result__patch--poster")).toHaveLength(1);
  });

  it("keeps the Seguir behavior: the main pill calls onNext", async () => {
    const { createChapterResult } = await import("../../src/ui/organisms/chapter-result");
    let calls = 0;
    const result = createChapterResult({ number: 1, poster: "/p.webp", voiceLine: "", action: "Seguir", cards: [] }, { onNext: () => calls++ });
    result.next.click();
    expect(calls).toBe(1);
  });
});

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Window } from "happy-dom";

/**
 * The highlight-toggle icon.
 *
 * Until v2.2.2 it was a vertical bar through a tinted box with a short horizontal bar,
 * which read as a plus sign. It is now a line of text with one word lit up, the thing
 * the button switches on and off. The WordPress plugin carries the same two SVGs in
 * `src/Render/views/player.php`; its PHPUnit suite holds the same expected geometry, so
 * change both together.
 */

const SOURCE = readFileSync(join(import.meta.dir, "../src/components/AudioPlayer.astro"), "utf8");
const BUILT = readFileSync(join(import.meta.dir, "fixtures/smoke/player.html"), "utf8");

/** Child elements of an icon as `tag attr="value" ...`, attributes sorted. */
function shapes(svg: Element): string[] {
  return Array.from(svg.children).map((el) => {
    const attrs = Array.from(el.attributes)
      .map((a) => `${a.name}="${a.value}"`)
      .sort();
    return [el.tagName.toLowerCase(), ...attrs].join(" ");
  });
}

function icon(html: string, state: "on" | "off"): Element {
  const document = new Window().document;
  document.body.innerHTML = html;
  const svg = document.querySelector(`svg.vocasync-icon--highlight-${state}`);
  if (!svg) throw new Error(`no highlight-${state} icon found`);
  return svg as unknown as Element;
}

/** The highlight-toggle markup inside AudioPlayer.astro (plain HTML, no expressions). */
const sourceButton = (() => {
  const start = SOURCE.indexOf('<slot name="icon-highlight-on">');
  const end = SOURCE.indexOf("</button>", start);
  if (start < 0 || end < 0) throw new Error("highlight toggle not found in AudioPlayer.astro");
  return SOURCE.slice(start, end);
})();

const LINES = [
  'path d="M4 5h16"',
  'path d="M4 12h.01"',
  'path d="M9 12h6"',
  'path d="M20 12h.01"',
  'path d="M4 19h16"',
];

const EXPECTED = {
  on: [
    'rect fill="currentColor" height="7" opacity="0.35" rx="1.5" stroke="none" width="11" x="6.5" y="8.5"',
    ...LINES,
  ],
  off: ['g opacity="0.4"', 'path d="M4 4l16 16"'],
};

describe("highlight-toggle icon", () => {
  for (const state of ["on", "off"] as const) {
    test(`${state}: no longer the plus-sign geometry`, () => {
      const markup = icon(sourceButton, state).outerHTML;
      expect(markup).not.toContain('d="M12 3v18"');
      expect(markup).not.toContain('d="M8 12h8"');
    });

    test(`${state}: is the text line with a lit word`, () => {
      expect(shapes(icon(sourceButton, state))).toEqual(EXPECTED[state]);
    });

    test(`${state}: keeps the icon conventions`, () => {
      const svg = icon(sourceButton, state);
      expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
      expect(svg.getAttribute("fill")).toBe("none");
      expect(svg.getAttribute("stroke")).toBe("currentColor");
      expect(svg.getAttribute("stroke-width")).toBe("2");
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      // currentColor only, and nothing that could collide between players on one page.
      expect(svg.outerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|\bid=|url\(/i);
    });

    test(`${state}: the built player ships the same icon`, () => {
      expect(shapes(icon(BUILT, state))).toEqual(shapes(icon(sourceButton, state)));
    });
  }

  test("off draws the same text lines as on, dimmed", () => {
    const off = icon(sourceButton, "off");
    const group = off.querySelector("g");
    expect(group && shapes(group)).toEqual(LINES);
  });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The sidebar background flips with the theme (--brand-ink is white in light
// mode, dark navy in dark mode), so its text colours must be derived from
// --brand-paper, which flips the opposite way. Hard-coded near-white colours
// (rgba(247, 248, 252, ...) / #f4f0e6) stay white-on-white in light mode.
const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

// Last matching declaration wins, mirroring the cascade for equal-specificity
// rules in this file (grouped selector lists count for each member).
function effectiveValue(selector, property) {
  let value;
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(",").map((s) => s.trim()).includes(selector)) continue;
    for (const declaration of body.split(";")) {
      const [name, ...rest] = declaration.split(":");
      if (name.trim() === property) value = rest.join(":").trim();
    }
  }
  return value;
}

const SIDEBAR_TEXT = [
  [".sidebar-link", "color"],
  [".sidebar-course-kicker", "color"],
  [".sidebar-nav-heading", "color"],
  [".sidebar-footer-label", "color"],
  [".sidebar-local-note", "color"],
  [".sidebar-theme-button", "color"],
  [".sidebar-nav-rule", "background"],
  [".sidebar-footer", "border-top-color"],
];

for (const [selector, property] of SIDEBAR_TEXT) {
  test(`${selector} ${property} follows --brand-paper, not hard-coded near-white`, () => {
    const value = effectiveValue(selector, property);
    assert.ok(value, `${selector} sets ${property}`);
    assert.match(value, /var\(--brand-paper\)/, `${selector} ${property} is "${value}"`);
    assert.doesNotMatch(value, /247,\s*248,\s*252|#f4f0e6/i);
  });
}

test("--brand-paper flips: dark ink on the light sidebar, paper on the dark one", () => {
  const variable = (name, variableName) =>
    [...css.matchAll(new RegExp(`\\${name}\\s*\\{([^}]*)\\}`, "g"))]
      .map((match) => match[1].match(new RegExp(`${variableName}:\\s*([^;]+);`))?.[1]?.trim())
      .filter(Boolean)
      .at(-1);
  const paper = (name) => variable(name, "--brand-paper");
  const ink = (name) => variable(name, "--brand-ink");
  assert.equal(paper(":root"), "#172033");
  assert.equal(ink(":root"), "#ffffff");
  assert.equal(paper(".dark"), "#f7f8fc");
  assert.equal(ink(".dark"), "#101726");
});

import test from "node:test";
import assert from "node:assert/strict";
import { latexToPlain, mathExpressions, looksLikeStandaloneLatex, repairMath, splitRichTokens } from "../src/lib/mathText.ts";

test("mathExpressions recognises every accepted math delimiter", () => {
  assert.deepEqual(mathExpressions("$E = mc^2$"), ["E = mc^2"]);
  assert.deepEqual(mathExpressions("$$E = mc^2$$"), ["E = mc^2"]);
  assert.deepEqual(mathExpressions("\\(E = mc^2\\)"), ["E = mc^2"]);
  assert.deepEqual(mathExpressions("\\[E = mc^2\\]"), ["E = mc^2"]);
});

test("mathExpressions returns an empty list when there is no maths", () => {
  assert.deepEqual(mathExpressions("The motor's torque. (b) About n = 200 turns."), []);
});

test("splitRichTokens keeps plain text and maths spans separate", () => {
  const tokens = splitRichTokens("v = $\\frac{a}{b}$ m/s");
  assert.deepEqual(tokens, [
    { text: "v = " },
    { math: "\\frac{a}{b}" },
    { text: " m/s" },
  ]);
});

test("splitRichTokens marks bold and italic outside maths", () => {
  assert.deepEqual(splitRichTokens("**Bold** and *italic* and ***both***"), [
    { text: "Bold", bold: true },
    { text: " and " },
    { text: "italic", italic: true },
    { text: " and " },
    { text: "both", bold: true, italic: true },
  ]);
  assert.deepEqual(splitRichTokens("$x$ **is** *bold*"), [
    { math: "x" },
    { text: " " },
    { text: "is", bold: true },
    { text: " " },
    { text: "bold", italic: true },
  ]);
});

test("standalone LaTeX blocks are recognised", () => {
  assert.equal(looksLikeStandaloneLatex("\\tau = 0.20\\,\\mathrm{N\\,m}"), true);
  assert.equal(looksLikeStandaloneLatex("t = \\dfrac{2.5 - 0}{3.5 - 0} = 0.714\\,\\mathrm{s}."), true);
  assert.equal(looksLikeStandaloneLatex("The motor's torque. (b) \\tau = 0.20"), false);
  assert.equal(looksLikeStandaloneLatex("Question 3 heading"), false);
});

test("latexToPlain converts fractions, greek letters, symbols and units", () => {
  assert.equal(latexToPlain("\\dfrac{GM T^{2}}{4\\pi^{2}}"), "(GM T\u00b2)/(4\u03c0\u00b2)");
  assert.equal(latexToPlain("y = ut + \\tfrac{1}{2}at^{2} = 0.5 \\times 9.8 \\times (0.714)^{2} = 2.5\\,\\mathrm{m}"), "y = ut + (1)/(2)at\u00b2 = 0.5 \u00d7 9.8 \u00d7 (0.714)\u00b2 = 2.5 m");
  assert.equal(latexToPlain("\\tau = 1.96 \\times 0.10 = 0.196 \\approx 0.20\\,\\mathrm{N\\,m}"), "\u03c4 = 1.96 \u00d7 0.10 = 0.196 \u2248 0.20 N m");
});

test("repairMath collapses doubled corrupted commands", () => {
  assert.equal(repairMath("\\fracrac{1}{2}"), "\\frac{1}{2}");
  assert.equal(repairMath("\\anglengle BAC"), "\\angle BAC");
  assert.equal(repairMath("\\anglelpha"), "\\alpha");
  assert.equal(repairMath("\\tanec a"), "\\vec a");
  assert.equal(repairMath("\\alpharg(z)"), "\\arg(z)");
  assert.equal(repairMath("\\pprox2.3"), "\\approx2.3");
  assert.equal(repairMath("\\gerac4s"), "\\ge\\frac4s");
  assert.equal(repairMath("\\binomnk"), "\\binom{n}{k}");
});

test("repairMath restores commands mangled by decoded Python escapes", () => {
  // \alpha -> BEL + "lpha", \frac -> LF/FF + "rac", \theta -> TAB/space + "heta"
  assert.equal(repairMath("\u0007lpha"), "\\alpha");
  assert.equal(repairMath("\u0008eta"), "\\beta");
  assert.equal(repairMath("\nrac{1}{2}"), "\\frac{1}{2}");
  assert.equal(repairMath("\u000crac{1}{2}"), "\\frac{1}{2}");
  assert.equal(repairMath(" heta"), "\\theta");
  assert.equal(repairMath("2 imes 3"), "2 \\times 3");
  assert.equal(repairMath("rac{1}{2}"), "\\frac{1}{2}");
});

test("repairMath fixes double backslashes, stray \\f, primes and braces", () => {
  assert.equal(repairMath(String.raw`\\frac{1}{2}`), "\\frac{1}{2}");
  assert.equal(repairMath("\\f=\\frac{1}{2}"), "\\frac{1}{2}");
  assert.equal(repairMath("y\\'\\'"), "y''");
  assert.equal(repairMath("\\frac{20}{\\sin 40^\\circ"), "\\frac{20}{\\sin 40^\\circ}");
  assert.equal(
    repairMath("\\begin{pmatrix}x\\y\\z\\end{pmatrix}"),
    "\\begin{pmatrix}x\\\\y\\\\z\\end{pmatrix}"
  );
  // Legitimate \\ row separators inside environments are preserved.
  assert.equal(
    repairMath("\\begin{pmatrix}1\\\\4\\end{pmatrix}"),
    "\\begin{pmatrix}1\\\\4\\end{pmatrix}"
  );
});

test("escaped dollars do not split a math span", () => {
  const tokens = splitRichTokens("$A_3=\\$8554.54$ done");
  assert.deepEqual(tokens, [{ math: "A_3=\\$8554.54" }, { text: " done" }]);
  assert.deepEqual(mathExpressions("$\\fracrac12$"), ["\\frac12"]);
});

test("prose between currency dollars is not treated as maths", () => {
  const text = "$10.6 bn surplus. In Year 2 the current account balance is in a $3.5 bn surplus";
  const tokens = splitRichTokens(text);
  assert.ok(tokens.every((t) => "text" in t));
  assert.equal(tokens.map((t) => t.text ?? "").join(""), text);
});

test("bare LaTeX blocks render as one math token", () => {
  assert.deepEqual(splitRichTokens("\\frac4{a+1}"), [{ math: "\\frac4{a+1}" }]);
  assert.deepEqual(splitRichTokens("\\text{Root}=0.9\\text{ to 1 decimal place.}"), [
    { math: "\\text{Root}=0.9\\text{ to 1 decimal place.}" },
  ]);
  assert.deepEqual(splitRichTokens("to the left."), [{ text: "to the left." }]);
});

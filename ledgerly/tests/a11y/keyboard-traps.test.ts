import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// WCAG 2.1.2 No Keyboard Trap. A handler that calls preventDefault() on Tab stops
// keyboard users from leaving the page. Some widgets need it (a modal dialog that
// wraps focus). Those opt in with a comment on the line above the handler:
//   // allow-tab-preventdefault: <why focus cannot leave, and how Escape exits>

const ALLOW = /allow-tab-preventdefault:\s*\S/;

function findTabTraps(source: string): number[] {
  const hits: number[] = [];
  for (const match of source.matchAll(/(["'`])Tab\1/g)) {
    const start = Math.max(0, match.index - 160);
    const before = source.slice(start, match.index);
    const after = source.slice(match.index, match.index + 400);
    if (ALLOW.test(before)) continue;
    if (/preventDefault\s*\(/.test(after)) hits.push(source.slice(0, match.index).split("\n").length);
  }
  return hits;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(tsx?|jsx?)$/.test(entry.name) ? [full] : [];
  });
}

describe("no keyboard traps in source", () => {
  const files = ["app", "components"].flatMap((dir) => sourceFiles(path.join(process.cwd(), dir)));

  it.each(files.map((file) => ({ file: path.relative(process.cwd(), file) })))(
    "$file does not preventDefault on Tab",
    ({ file }) => {
      expect(findTabTraps(readFileSync(file, "utf8"))).toEqual([]);
    },
  );
});

describe("tab trap checker", () => {
  it("flags a document keydown that cancels Tab", () => {
    const source = `document.addEventListener("keydown", (event) => {\n  if (event.key === "Tab") event.preventDefault();\n});`;
    expect(findTabTraps(source)).toEqual([2]);
  });

  it("flags a Tab handler that cancels the event on a later line", () => {
    const source = `onKeyDown={(event) => {\n  if (event.key === 'Tab') {\n    focusSkipLink();\n    event.preventDefault();\n  }\n}}`;
    expect(findTabTraps(source)).toHaveLength(1);
  });

  it("accepts Tab handling that never cancels the event, and Escape handlers", () => {
    expect(findTabTraps(`if (event.key === "Tab") track("tab");`)).toEqual([]);
    expect(findTabTraps(`if (event.key === "Escape") event.preventDefault();`)).toEqual([]);
  });

  it("accepts a documented focus wrap", () => {
    const source = `// allow-tab-preventdefault: modal dialog wraps focus; Escape closes it\nif (event.key === "Tab") event.preventDefault();`;
    expect(findTabTraps(source)).toEqual([]);
  });
});

/*
Session 12 - regression tests for DEF-22: `.map(x=<option` (missing ">") crashed the complaint form and
the feedback form in the browser, although the build succeeded.
*/
import fs from "node:fs";
import path from "node:path";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ComplaintForm from "../src/pages/ComplaintForm";

const pages = path.resolve(import.meta.dirname, "../src/pages");

describe("Pages", () => {
  it("RT-01 | FR-07 | complaint form renders with all six categories", () => {
    const html = renderToString(<MemoryRouter><ComplaintForm /></MemoryRouter>);
    expect(html.match(/<option/g)).toHaveLength(6);
  });
  it.each(fs.readdirSync(pages))("RT-02 | FR-38 | %s has no assignment where an arrow function belongs", file => {
    expect(fs.readFileSync(path.join(pages, file), "utf8")).not.toMatch(/\(\w+=</);
  });
});

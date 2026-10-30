import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import GregorianDatePicker from "../src/components/GregorianDatePicker";

// Exercises the real controlled component, including the parent rerender after
// every onChange. Run at /tests/gregorian-date-picker.html with npm run dev.
const fixture = document.getElementById("fixture")!;
const root = createRoot(fixture);
const results: string[] = [];
let instance = 0;

export function Form({ initialValue }: { initialValue: string }) {
  const [value, setValue] = useState(initialValue);
  return <>
    <GregorianDatePicker value={value} onChange={setValue} />
    <output>{value}</output>
    <button data-action="replace" onClick={() => setValue("2027-01-02")}>Replace date</button>
    <button data-action="reset" onClick={() => setValue("")}>Reset date</button>
  </>;
}

function mount(value = "") {
  flushSync(() => root.render(<Form key={++instance} initialValue={value} />));
}

function assertEqual(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

function choose(index: number, value: string) {
  const select = fixture.querySelectorAll("select")[index];
  flushSync(() => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  assertEqual(select.value, value);
}

function values() {
  return Array.from(fixture.querySelectorAll("select"), select => select.value);
}

function output() { return fixture.querySelector("output")!.textContent; }

function test(name: string, run: () => void) {
  try { run(); results.push(`PASS ${name}`); }
  catch (error) { results.push(`FAIL ${name}: ${(error as Error).message}`); }
}

for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
  test(`empty date accepts selection order ${order.join(" → ")}`, () => {
    mount();
    const parts = ["15", "11", String(new Date().getFullYear())];
    order.forEach((index, position) => {
      choose(index, parts[index]);
      assertEqual(output(), position === 2 ? `${parts[2]}-11-15` : "");
    });
    assertEqual(values(), parts);
  });
}

test("editing an existing date updates the parent ISO date", () => {
  mount("2026-11-15"); choose(0, "20"); assertEqual(output(), "2026-11-20");
});

test("clearing one part preserves the other selections and clears the parent", () => {
  mount("2026-11-15"); choose(1, "");
  assertEqual(values(), ["15", "", "2026"]); assertEqual(output(), "");
  choose(1, "12"); assertEqual(output(), "2026-12-15");
});

test("external value replacement and reset update all dropdowns", () => {
  mount("2026-11-15");
  flushSync(() => fixture.querySelector<HTMLButtonElement>('[data-action="replace"]')!.click());
  assertEqual(values(), ["02", "01", "2027"]);
  flushSync(() => fixture.querySelector<HTMLButtonElement>('[data-action="reset"]')!.click());
  assertEqual(values(), ["", "", ""]);
});

test("unrelated parent rerenders retain an incomplete date", () => {
  mount(); choose(0, "15");
  flushSync(() => root.render(<Form key={instance} initialValue="" />));
  assertEqual(values(), ["15", "", ""]); assertEqual(output(), "");
});

document.getElementById("results")!.textContent = results.join("\n");
document.title = results.some(result => result.startsWith("FAIL")) ? "FAIL date picker" : "PASS date picker";

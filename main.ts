// Flatten a JSON array of objects into dotted-column CSV.
// Nested plain objects flatten with '.' keys; arrays stay compact JSON;
// null/missing become empty cells; columns sort by JS default string order.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const NEEDS_QUOTE = /[",\n\r]/;
const esc = (s) =>
  NEEDS_QUOTE.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;

function flatten(obj, prefix, row, cols) {
  for (const key of Object.keys(obj)) {
    const v = obj[key];
    const name = prefix + key;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      flatten(v, name + ".", row, cols);
    } else {
      cols.add(name);
      row.push([
        name,
        v === null ? "" : typeof v === "string" ? esc(v)
          : Array.isArray(v) ? esc(JSON.stringify(v)) : String(v),
      ]);
    }
  }
}

function solve(text) {
  const data = JSON.parse(text);
  const cols = new Set();
  const rows = new Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const row = [];
    flatten(data[i], "", row, cols);
    rows[i] = row;
  }
  const names = [...cols].sort();
  const index = new Map();
  for (let i = 0; i < names.length; i++) index.set(names[i], i);
  const lines = new Array(rows.length + 1);
  lines[0] = names.map(esc).join(",");
  const cells = new Array(names.length);
  for (let i = 0; i < rows.length; i++) {
    cells.fill("");
    for (const [name, value] of rows[i]) cells[index.get(name)] = value;
    lines[i + 1] = cells.join(",");
  }
  return lines.join("\n") + "\n";
}

let inputName = null;
try {
  inputName = readdirSync("/input")[0] ?? null;
} catch {
  inputName = null;
}
if (inputName === null) {
  process.stdout.write(solve(readFileSync(0, "utf8")));
} else {
  const out = solve(readFileSync("/input/" + inputName, "utf8"));
  const outName = inputName.endsWith(".in")
    ? inputName.slice(0, -3) + ".out"
    : inputName + ".out";
  writeFileSync("/output/" + outName, out);
}

#!/usr/bin/env node
/**
 * pixel-world-engine Final Mile — finite-state model check for save schema version lifecycle.
 * Model derived from: world-client/src/world/save.ts migration chain + save-fingerprint.test.ts
 * (v1..v8 frozen samples, stepwise migration vN -> vN+1, unknown-field rejection).
 * Proves (within the abstract model): reachability of current version v8 from every historical
 * version, acyclicity/monotonicity, unique successor, v8 absorbing. NOT a proof of TS implementation.
 */
import fs from 'node:fs';
import path from 'node:path';

const MIN = 1, MAX = 8;
const versions = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);

// transitions: version -> next version (single step migration)
const next = (v) => (v < MAX ? [v + 1] : []);

// BFS reachability
function reachableFrom(start) {
  const seen = new Set([start]);
  const q = [start];
  while (q.length) {
    const v = q.shift();
    for (const n of next(v)) if (!seen.has(n)) { seen.add(n); q.push(n); }
  }
  return [...seen].sort((a, b) => a - b);
}

const results = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  model: 'save-schema-version-lifecycle(v1..v8)',
  states: versions.length,
  edges: versions.flatMap((v) => next(v).map((n) => `${v}->${n}`)),
  perVersionReach: Object.fromEntries(versions.map((v) => [v, reachableFrom(v)])),
  invariants: {
    everyVersionReachesV8: versions.every((v) => reachableFrom(v).includes(MAX)),
    acyclic: versions.every((v) => next(v).every((n) => n > v)),
    uniqueSuccessor: versions.every((v) => v === MAX || next(v).length === 1),
    v8Absorbing: next(MAX).length === 0,
    singlePathPerVersion: versions.every((v) => {
      // with unique successor and strict increase, path length = MAX - v
      let cur = v, steps = 0;
      while (cur !== MAX) { cur = next(cur)[0]; steps++; if (steps > MAX) return false; }
      return steps === MAX - v;
    }),
  },
};
console.log(JSON.stringify(results, null, 2));
const outArg = process.argv[2];
if (outArg) fs.writeFileSync(outArg, JSON.stringify(results, null, 2), 'utf8');

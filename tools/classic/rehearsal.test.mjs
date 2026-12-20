import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("./rehearsal.js",import.meta.url),"utf8");
const outcome=Function(source+"\nreturn rehearsalOutcome")();
assert.deepEqual(outcome([1,3,4]),{delta:1,verdict:"Revision preferred"});
assert.deepEqual(outcome([4,2,4]),{delta:0,verdict:"Tied best solo"});
assert.deepEqual(outcome([2,3,0]),{delta:-3,verdict:"Solo preferred"});
for(const scores of [[0,1],[1,null,4],[1,2,5],[-1,2,3],[1,2.5,3]])
  assert.equal(outcome(scores),null);
console.log("Rehearsal comparison passed");

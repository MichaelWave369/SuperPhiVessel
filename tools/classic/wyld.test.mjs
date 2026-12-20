import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MODES} from "./vendor/cfd/field.mjs";

const code=readFileSync(new URL("./wyld.js",import.meta.url),"utf8");
const {mutatePath,crossPath,readGarden}=Function("MODES",code+"\nreturn {mutatePath,crossPath,readGarden}")(MODES);
assert.equal(mutatePath("123"),"121");
assert.equal(crossPath("12","33"),"1233");
assert.throws(()=>crossPath("1","1"));
assert.equal(crossPath("1".repeat(12),"1"),"1".repeat(11));
assert.equal(crossPath("1".repeat(12),"2".repeat(12)),"111111222222");
const seed={path:"1",mode:"vortex",zoom:1,op:"seed",parents:[]};
const mutation={...seed,path:"2",op:"mutate",parents:[0]};
const hybrid={...seed,path:"12",op:"cross",parents:[0,1]};
const load=nodes=>readGarden(JSON.stringify({version:1,nodes}));
const valid=[seed,mutation,hybrid];
assert.deepEqual(load(valid),valid);
assert.deepEqual(load([{...seed,metadata:"dropped"}]),[seed]);
for(const patch of [{parents:[0,2]},{parents:[1]},{path:"21"},{path:"0"},{zoom:4},{mode:"unknown"},{op:"other"}])
  assert.throws(()=>load([seed,mutation,{...hybrid,...patch}]));
assert.throws(()=>load(Array(257).fill(seed)));
assert.throws(()=>readGarden("x".repeat(65537)));
console.log("Wyld recipe and ancestry checks passed");

const familySource=readFileSync(new URL("./family.js",import.meta.url),"utf8");
const index=Function(familySource+"\nreturn familyIndex")();
const relatives=index([...valid,{parents:[0,1]},{parents:[0,3]},{parents:[]}]);
assert.deepEqual(relatives.map(r=>r.depth),[0,1,2,2,3,0]);
assert.deepEqual(relatives[0].children,[1,2,3,4]);
assert.deepEqual([...relatives[3].siblings],[1,2,4]);
assert.equal(relatives[5].siblings.size,0);
assert.equal(index(Array.from({length:256},(_,i)=>({parents:i?[i-1]:[]}))).at(-1).depth,255);
console.log("Garden generations, sibling deduplication and 256-level traversal passed");

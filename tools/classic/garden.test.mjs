import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as PhiChord from "./vendor/phichord/music.mjs";

const code=readFileSync(new URL("./garden.js",import.meta.url),"utf8");
const {grow,tripColors}=Function("PhiChord","TAU",code+"\nreturn {grow,tripColors}")(PhiChord,Math.PI*2);
const seeds=new Set();
function verify(path) {
  const {seed,style,project,voices}=grow(path);
  assert(!seeds.has(seed));
  seeds.add(seed);
  assert.deepEqual(PhiChord.validate(JSON.parse(JSON.stringify(project))),project);
  assert.equal(PhiChord.totalBeats(project),18);
  assert(voices.every(notes=>notes.length===4 && notes.every(n=>n>=36 && n<=84)));
  for(const c of project.chords) {
    const palette=tripColors(style,c.root/12);
    assert.equal(palette.length,6);
    assert(palette.every(rgb=>/^rgb\(\d+,\d+,\d+\)$/.test(rgb)));
  }
  if(path.length<6) for(const child of "123") verify(path+child);
}
for(const child of "123") verify(child);
verify("333333333333");
console.log(seeds.size,"distinct field seeds passed PhiChord project round trips");

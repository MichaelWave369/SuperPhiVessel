import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as PhiChord from "./vendor/phichord/music.mjs";
const code=["garden","team"].map(f=>readFileSync(new URL(f+".js",import.meta.url),"utf8")).join("\n");
const {grow,seedArrangement}=Function("PhiChord",code+"\nreturn {grow,seedArrangement}")(PhiChord);
for(const path of ["1","2","3","12","21","33","123123123123"]) {
  const original=grow(path).project;
  const {original:input,result,voices}=seedArrangement(path);
  assert.deepEqual(input.project,original);
  assert.deepEqual(PhiChord.validate(result),result);
  assert.equal(PhiChord.totalBeats(result),18);
  assert.equal(voices.length,4);
  const expected=original.chords.map(c=>c.root);
  for(const digit of path) {
    if(digit==="1") expected.forEach((v,i)=>expected[i]=(v+7)%12);
    if(digit==="2") expected.push(expected.shift());
    if(digit==="3") expected.reverse();
  }
  assert.deepEqual(result.chords.map(c=>c.root),expected);
}
for(const path of ["","4","1".repeat(13)]) assert.throws(()=>seedArrangement(path));
console.log("Team variations passed order, timing, original preservation and export checks");

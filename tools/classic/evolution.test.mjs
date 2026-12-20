import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as PhiChord from "./vendor/phichord/music.mjs";
import {MODES} from "./vendor/cfd/field.mjs";
const source=["garden","wyld","evolution"].map(name=>readFileSync(new URL(name+".js",import.meta.url),"utf8")).join("\n");
const {gardenIdeas,readGarden}=Function("PhiChord","MODES",source+"\nreturn {gardenIdeas,readGarden}")(PhiChord,MODES);
const seed=path=>({mode:"nested",zoom:1,path,op:"seed",parents:[]});
const nodes=["1","2","21","3","13","13"].map(seed);
const before=JSON.stringify(nodes);
for(const goal of ["balanced","explore","familiar"]) {
  const ideas=gardenIdeas(nodes,2,goal);
  assert.deepEqual(ideas,gardenIdeas(nodes,2,goal));
  assert.equal(new Set(ideas.map(i=>i.recipe.path)).size,ideas.length);
  assert(ideas.some(i=>i.recipe.op==="cross"));
  for(const [i,{score,recipe}] of ideas.entries()) {
    assert(score>=0 && score<=1 && (!i || score<=ideas[i-1].score));
    assert(!nodes.some(n=>n.path===recipe.path));
    assert.equal(recipe.parents[0],2);
    readGarden(JSON.stringify({version:1,nodes:[...nodes,{...nodes[2],...recipe}]}));
  }
}
assert.equal(JSON.stringify(nodes),before);
assert.deepEqual(gardenIdeas([],0),[]);
assert(gardenIdeas([seed("123123123123")],0).every(i=>i.recipe.path.length<=12));
assert.notDeepEqual(gardenIdeas(nodes,2,"explore").map(x=>x.score),gardenIdeas(nodes,2,"familiar").map(x=>x.score));
console.log("Garden suggestion ranking, novelty, immutability and replay passed");

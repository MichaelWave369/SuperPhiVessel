import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
let raw=null;
const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v}};
const React={useState:init=>[typeof init==="function"?init():init,()=>{}],useEffect:()=>{}};
const {readEnsembleMemory,ensembleHistory,useEnsembleMemory}=Function("localStorage","React",
  read("rehearsal.js")+"\n"+read("memory.js")+"\nreturn {readEnsembleMemory,ensembleHistory,useEnsembleMemory}")(storage,React);
const {remember}=useEnsembleMemory();
const seats=["a","b"].map(model=>({model,digest:model,role:"utility",draft:"SECRET"}));
function add(grantId,scores=[1,2,3],pair=seats,profile="Music"){
  remember({profile,receipts:[...pair,{}, {grantId}],critique:"SECRET"},scores);
}
add("one");add("one");add("two",[3,1,3]);add("three",[2,4,1]);
assert.equal(raw.includes("SECRET"),false);
add("reverse",[1,1,1],[...seats].reverse());
add("version",[1,1,1],[seats[0],{...seats[1],digest:"new"}]);
add("task",[1,1,1],seats,"Coding");
const groups=ensembleHistory(readEnsembleMemory());
assert.equal(groups.length,4);
const g=groups.find(g=>g.runs.length===3);
assert.deepEqual([g.wins,g.ties,g.losses,g.sum],[1,1,1,-2]);
for(let i=0;i<201;i++) add(String(i));
assert.equal(readEnsembleMemory().length,200);
assert.equal(readEnsembleMemory().at(-1).id,"1");
for(const bad of ["invalid","[{}]","null","{}"]){
  raw=bad;add("no");assert.equal(raw,bad);assert.equal(readEnsembleMemory(),null);
}
console.log("Ensemble Memory grouping, deduplication, retention and invalid storage passed");

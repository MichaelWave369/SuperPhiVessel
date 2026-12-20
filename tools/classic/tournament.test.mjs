import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("./tournament.js",import.meta.url),"utf8");
const rank=Function(source+"\nreturn tournamentRanking")();
const models=["a","b"].map(name=>({name,digest:name}));
const rows=models.flatMap(({name})=>[0,1].map(round=>({
  role:"utility",model:name,modelDigest:name,round,status:"COMPLETED",
  strictShape:true,contract:{contractScore:1},latencyMs:name==="a"?5:100
})));
const result=(data,eligible=()=>true)=>rank(models,["utility"],data,eligible)[0];
assert.equal(result(rows).pick,null);
assert.equal(result(rows,name=>name==="b").pick,"b");
assert.equal(result(rows.slice(1)).pick,"b");
for(const change of [{modelDigest:"new"},{status:"UNAVAILABLE"},{round:1},
    {strictShape:false},{contract:{contractScore:.95}}]) {
  assert.equal(result([{...rows[0],...change},...rows.slice(1)]).pick,"b");
}
assert.equal(result([],()=>true).pick,null);
console.log("Tournament scoring passed");

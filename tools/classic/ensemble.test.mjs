import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
const {composeEnsembles,ensembleProfiles,creativeScenes}=Function(read("creative.js")+"\n"+read("ensemble.js")+"\nreturn {composeEnsembles,ensembleProfiles,creativeScenes}")();
const models=["a","b","c"].map(name=>({name,digest:name}));
const ratings=models.map(({name,digest})=>({model:name,digest,total:50,
  dimensions:creativeScenes.flatMap(scene=>scene[2].map(([name])=>({name,rating:2,status:"COMPLETED"})))}));
const tech=Object.keys(ensembleProfiles).flatMap(profile=>ensembleProfiles[profile].map(([role])=>({
  role,scores:models.map(m=>({model:m.name,eligible:true,complete:true,passes:2}))
})));
const plans=()=>composeEnsembles(models,tech,ratings);
assert.ok(plans().every(p=>p.count===6 && p.best===50 && p.pairs.length===3));
ratings[0].dimensions[2].rating=4;
ratings[1].dimensions[5].rating=4;
assert.deepEqual(plans()[0].pairs[0].map(s=>s.name),["a","b"]);
assert.equal(plans()[0].best,87.5);
tech[0].scores[0].eligible=false;
assert.equal(plans()[0].pairs[0][0].name,"c");
tech[0].scores[2].passes=1;
ratings[0].digest="changed";
assert.equal(plans()[0].count,1);
ratings[2].total=null;
assert.equal(plans()[0].count,0);
ratings[2].total=50;
models[2].digest=ratings[2].digest="b";
assert.equal(plans()[0].count,0);
assert.ok(composeEnsembles(models,[],ratings).every(p=>!p.count));
console.log("Ensemble pairing, scoring, ties and exclusions passed");

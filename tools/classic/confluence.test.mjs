import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src=["confluence.js","projects.js"].map(f=>readFileSync(new URL(f,import.meta.url),"utf8")).join("\n");
const {combineProjects,archiveRows,restoreProjects,projectRecord,deriveProject,writeProject}=Function(
  "ensembleProfiles","localStorage",src+"\nreturn {combineProjects,archiveRows,restoreProjects,projectRecord,deriveProject,writeProject}"
)({Music:[]},{getItem:()=>raw,setItem:(_,value)=>{raw=value}});
const pair=["a","b"].map(name=>({name,digest:name,role:"utility"}));
const turn=answer=>({prompt:"question",draft:"draft",review:"review",answer});
const a=projectRecord({id:"a",updated:1,title:"Left",brief:"A",decisions:"96",profile:"Music",pair,turns:["one","two","three"].map(turn)});
const b=projectRecord({...a,id:"b",title:"Right",pair:pair.slice().reverse(),turns:["one","four","five"].map(turn)});
const options={title:"Duet",brief:"new",decisions:"both",teamSource:1,indices:[[2],[1]]};
const c=combineProjects(a,b,options,"c",2);
assert.deepEqual(c.turns.map(t=>t.answer),["one","three","four"]);
assert.deepEqual(c.pair,b.pair);
assert.throws(()=>combineProjects(a,b,{...options,indices:[[0],[]]},"x",2));
assert.throws(()=>combineProjects(a,a,options,"x",2));
let raw=JSON.stringify([a,b]);
assert.throws(()=>writeProject(null,c,[a,{...b,title:"stale"}]),/Source changed/);
assert.deepEqual(writeProject(null,c,[a,b]),[c,a,b]);
const fork=deriveProject(c,"Variation","branch",1,"d",3);
const data={version:"vessie-projects-v1",projects:[fork,c,a,b]};
let n=0;
const copy=restoreProjects(data,data.projects,()=>"copy"+n++);
assert.deepEqual(copy.slice(4),data.projects);
assert.equal(copy[0].parentId,copy[1].id);
assert.deepEqual(copy[1].sources.map(s=>s.id),copy.slice(2,4).map(r=>r.id));
const orphan=restoreProjects({...data,projects:[c]},[a,b],()=>"orphan"+n++);
assert.ok(orphan[0].sources.every(s=>!orphan.some(r=>r.id===s.id)));
for(const projects of [[a,a],[{...fork,parentId:"c"},{...c,sources:[{...c.sources[0],id:"d"},c.sources[1]]}],
  [{...c,sources:[]}],[{...a,turns:[{}]}],[]]) assert.throws(()=>archiveRows({...data,projects}));
assert.throws(()=>restoreProjects(data,[a],()=>"a"));
console.log("Two-parent merge, archive isolation, stale sources and cycle rejection passed");

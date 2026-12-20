// Only explicit saves enter this browser-local collection.
const projectStorageKey="vessel_live_projects_v1";
function projectRecord(p){
  function text(x,max){
    if(typeof x!=="string" || x.length>max) throw Error("Invalid project field");
    return x;
  }
  if(!p.id || !p.title?.trim() || !Object.hasOwn(ensembleProfiles,p.profile) ||
     !Number.isSafeInteger(p.updated) || !Array.isArray(p.turns) ||
     !Array.isArray(p.pair) || p.pair.length!==2 || p.pair[0].digest===p.pair[1].digest)
    throw Error("Invalid project");
  const kind=p.kind===undefined?"project":p.kind;
  if(!["project","checkpoint","branch","confluence"].includes(kind)) throw Error("Invalid version");
  const lineage=kind==="project"?{}:kind==="confluence"?mergeMetadata(p):{parentId:text(p.parentId,128),parentVersion:p.parentVersion,branchTurn:p.branchTurn};
  if(["branch","checkpoint"].includes(kind) && (!lineage.parentId || lineage.parentId===p.id || !Number.isSafeInteger(lineage.parentVersion) ||
     !Number.isSafeInteger(lineage.branchTurn) || lineage.branchTurn<0 || lineage.branchTurn>p.turns.length))
    throw Error("Invalid ancestry");
  return {kind,...lineage,id:text(p.id,128),updated:p.updated,title:text(p.title,80),
    brief:text(p.brief,1500),decisions:text(p.decisions,1500),profile:text(p.profile,40),
    pair:p.pair.map(({name,digest,role})=>({name:text(name,512),digest:text(digest,512),role:text(role,64)})),
    turns:p.turns.map(t=>({prompt:text(t.prompt,3000),answer:text(t.answer,6000),
      draft:text(t.draft,6000),review:text(t.review,6000),contextIncluded:t.contextIncluded===true,
      notesIncluded:t.notesIncluded===true}))};
}
function readProjects(){
  try{
    const raw=localStorage.getItem(projectStorageKey);
    const rows=raw===null?[]:JSON.parse(raw).map(projectRecord);
    if(new Set(rows.map(r=>r.id)).size!==rows.length) return null;
    return rows;
  }catch{return null}
}
function writeProject(original,next,source=null){
  const rows=readProjects();
  if(!rows) throw Error("Storage unavailable or invalid. No changes made.");
  for(const version of source?[].concat(source):[])
    if(JSON.stringify(rows.find(r=>r.id===version.id))!==JSON.stringify(version))
    throw Error("Source changed. Reopen before branching.");
  if(next && original && (original.kind==="checkpoint" || next.id!==original.id))
    throw Error("Cannot replace this version.");
  const id=original?.id??next.id;
  if(JSON.stringify(rows.find(r=>r.id===id)??null)!==JSON.stringify(original))
    throw Error("Project changed elsewhere. Export your work before reopening.");
  const result=rows.filter(r=>r.id!==id);
  if(next) result.unshift(projectRecord(next));
  try{localStorage.setItem(projectStorageKey,JSON.stringify(result))}
  catch{throw Error("Save failed. Check browser storage and export your work.")}
  return result;
}
function projectLineage(row,rows){
  const seen=new Set([row.id]),names=[row.title];
  while(row.parentId){
    if(seen.has(row.parentId)){names.unshift("Cycle detected");break}
    seen.add(row.parentId);
    row=rows.find(r=>r.id===row.parentId);
    if(!row){names.unshift("Source unavailable");break}
    names.unshift(row.title);
  }
  if(row?.sources){
    const titles=row.sources.map(s=>rows.find(r=>r.id===s.id)?.title||"Source unavailable");
    names.unshift(titles.join(" + "));
  }
  return names.join(" → ");
}
function deriveProject(source,title,kind,limit,id,updated){
  if(!["checkpoint","branch"].includes(kind) || !Number.isInteger(limit) ||
     limit<0 || limit>source.turns.length || (kind==="checkpoint" && limit!==source.turns.length))
    throw Error("Invalid branch point");
  return projectRecord({...source,id,updated,title:title.trim(),kind,parentId:source.id,
    parentVersion:source.updated,branchTurn:limit,turns:source.turns.slice(0,limit)});
}
function ProjectComparison({rows,busy,commit}){
  const h=React.createElement;
  const [left,setLeft]=React.useState("");
  const [right,setRight]=React.useState("");
  const a=rows.find(r=>r.id===left),b=rows.find(r=>r.id===right);
  function picker(label,value,set){
    return h("label",null,label,h("select",{value,onChange:e=>set(e.target.value),style:{maxWidth:"100%"}},
      h("option",{value:""},"Select saved version"),
      rows.map(r=>h("option",{key:r.id,value:r.id},r.title+" · "+r.kind+" · "+r.id.slice(-6)))));
  }
  function comparison(){
    const common=sharedOpening(a,b);
    const fields=[["Brief",r=>r.brief],["Decisions",r=>r.decisions],
      ["Team",r=>r.profile+" · "+r.pair.map(s=>s.role+" "+s.name+" "+s.digest).join(" → ")],
      ["Latest answer",r=>r.turns.at(-1)?.answer||""]];
    return h("div",null,
      h("p",null,common+" matching opening turns · "+a.turns.length+" vs "+b.turns.length+" total"),
      fields.map(([label,get])=>h("div",{key:label},
        h("strong",null,label+" · "+(get(a)===get(b)?"same":"changed")),
        h("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,180px),1fr))",gap:8}},
          [a,b].map(r=>h("div",{key:r.id,style:{whiteSpace:"pre-wrap",overflowWrap:"anywhere",padding:6,border:"1px solid #567"}},
            h("b",null,r.title),h("div",null,get(r)||"—")))))));
  }
  return h("details",{id:"project-comparison"},
    h("summary",null,"Compare saved versions"),
    picker("Left version",left,setLeft),picker("Right version",right,setRight),
    a&&b&&(a===b?h("p",null,"Choose two different versions."):h("div",null,comparison(),
      h(ProjectMerge,{key:JSON.stringify([a.id,a.updated,b.id,b.updated]),a,b,busy,commit}))));
}
function ProjectFork({source,busy,create}){
  const h=React.createElement;
  const [label,set]=React.useState("");
  const [limit,at]=React.useState(source.turns.length);
  return h("details",{id:"project-fork"},
    h("summary",null,"Branches and checkpoints"),
    h("p",null,"Uses the last saved version of "+source.title+". Save edits first. Branches inherit the saved brief and decisions even when starting at an earlier turn."),
    h("label",null,"Version name",h("input",{maxLength:80,value:label,disabled:busy,onChange:e=>set(e.target.value)})),
    source.kind!=="checkpoint" && h("button",{disabled:busy||!label.trim(),
      onClick:()=>create(label,"checkpoint",source.turns.length)},"Save read-only checkpoint"),
    h("label",null,"Branch through turn",h("select",{disabled:busy,value:limit,onChange:e=>at(Number(e.target.value))},
      h("option",{value:0},"0 · notes only"),source.turns.map((t,i)=>h("option",{key:i,value:i+1},(i+1)+" · "+t.prompt.slice(0,42))))),
    h("button",{disabled:busy||!label.trim(),onClick:()=>create(label,"branch",limit)},"Create branch"));
}
function useLiveProjects({team,turns,prompt,restore,busy}){
  const h=React.createElement;
  const [rows,list]=React.useState(readProjects);
  const [active,setActive]=React.useState(null);
  const [title,name]=React.useState("");
  const [brief,describe]=React.useState("");
  const [decisions,decide]=React.useState("");
  const [share,toggle]=React.useState(false);
  const [status,say]=React.useState("");
  const notes=share && (brief||decisions)?{brief,decisions}:undefined;
  function open(project,nextTeam=null){
    if((team || prompt) && !window.confirm("Replace the open workspace? Unsaved changes and unsent text will be discarded.")) return;
    setActive(project);name(project?.title||"");describe(project?.brief||"");decide(project?.decisions||"");
    toggle(false);say("");
    restore(project?{profile:project.profile,pair:project.pair}:nextTeam,project?.turns||[]);
  }
  function save(copy){
    if(!team || !title.trim()) return;
    const original=copy?null:active;
    if(!window.confirm((original?"Update "+original.title:"Save a new project")+" in this browser? Includes notes, preferred team and all completed requests, drafts, reviews and answers in plain text. Unsent text is excluded.")) return;
    try{
      const next=projectRecord({id:original?.id||makeId("project"),updated:Date.now(),
        ...(original?{kind:original.kind,sources:original.sources,teamSource:original.teamSource,shared:original.shared,parentId:original.parentId,parentVersion:original.parentVersion,branchTurn:original.branchTurn}:{}),
        title:title.trim(),brief,decisions,profile:team.profile,pair:team.pair,turns});
      const latest=writeProject(original,next);
      list(latest);setActive(next);name(next.title);say("Saved locally. Save again after edits.");
    }catch(e){say(e.message)}
  }
  function commit(a,b,selection){
    if(!window.confirm("Save "+selection.title.trim()+" as a separate local project? Both sources and the open workspace will stay unchanged.")) return;
    try{
      const next=combineProjects(a,b,selection,makeId("project"),Date.now());
      list(writeProject(null,next,[a,b]));
      say("Combined project saved. Resume "+next.title+" to work on it.");
    }catch(e){say(e.message)}
  }
  const frozen=active?.kind==="checkpoint";
  function create(label,kind,limit){
    const branch=kind==="branch";
    if(!window.confirm("Save "+kind+" “"+label.trim()+"” locally from "+active.title+" with notes, team and "+limit+
      " completed turns in plain text?"+(branch?" Opening it discards unsaved edits and unsent text.":""))) return;
    try{
      const next=deriveProject(active,label,kind,limit,makeId("project"),Date.now());
      list(writeProject(null,next,active));
      if(branch){
        setActive(next);name(next.title);describe(next.brief);decide(next.decisions);toggle(false);
        restore({profile:next.profile,pair:next.pair},next.turns);
      }
      say(branch?"Branch opened. Source unchanged.":"Checkpoint saved. Original remains open.");
    }catch(e){say(e.message)}
  }
  function remove(row){
    if(!window.confirm("Delete saved project "+row.title+"? Open copies and separately saved descendants remain.")) return;
    try{
      list(writeProject(row,null));
      if(active?.id===row.id) setActive(null);
      say("Saved project deleted.");
    }catch(e){say(e.message)}
  }
  function field(label,value,set,max){
    return h("label",{style:{display:"block"}},label,
      h(max===80?"input":"textarea",{"aria-label":label,value,disabled:busy||frozen,maxLength:max,
        style:{width:"100%",boxSizing:"border-box"},onChange:e=>set(e.target.value)}));
  }
  const panel=h("details",{id:"living-projects"},
    h("summary",null,"Living Project Memory"+(active?" · "+active.title:"")),
    h("p",null,"Manual saves only. Plain text in this browser. Opening a project sends nothing. To continue, preview the same recommended team first."),
    h(ProjectArchive,{busy,list}),
    rows?.length>0 && h(ProjectMap,{rows,open,busy,active}),
    !rows?h("p",null,"Storage unavailable or invalid. Existing data left untouched."):
    rows.map(row=>h("div",{key:row.id},
      h("div",null,row.kind+" · "+projectLineage(row,rows)+" · "+row.id.slice(-6)),
      row.parentId && h("div",null,"Through turn "+row.branchTurn+" · source saved "+new Date(row.parentVersion).toLocaleString()),
      h("button",{disabled:busy,onClick:()=>open(row)},"Resume "+row.title),
      h("button",{disabled:busy,onClick:()=>remove(row)},"Delete "+row.title),
      h("div",null,row.profile+" · "+row.pair.map(s=>s.name+" "+s.digest.slice(0,12)).join(" → ")+
        " · "+row.turns.length+" turns · "+new Date(row.updated).toLocaleString()))),
    rows?.length>1 && h(ProjectComparison,{rows,busy,commit}),
    active && h(ProjectFork,{key:active.id+active.updated,source:active,busy,create}),
    frozen && h("p",null,"Read-only checkpoint. Create a branch to continue."),
    team && h("div",null,
      field("Project name",title,name,80),field("Project brief",brief,describe,1500),
      field("Project decisions",decisions,decide,1500),
      !frozen && h("button",{disabled:busy||!rows||!title.trim(),onClick:()=>save(false)},active?"Update project":"Save project"),
      active && !frozen && h("button",{disabled:busy||!rows||!title.trim(),onClick:()=>save(true)},"Save as copy"),
      h("button",{disabled:busy,onClick:()=>open(null,team)},"New project with this team")),
    h("p",{"aria-live":"polite"},status));
  return {panel,open,notes,frozen,resetShare:()=>toggle(false),metadata:{title,brief,decisions,versionId:active?.id,kind:active?.kind,sources:active?.sources,teamSource:active?.teamSource,shared:active?.shared,parentId:active?.parentId,parentVersion:active?.parentVersion,branchTurn:active?.branchTurn},
    consent:(brief||decisions)?h("label",{style:{display:"block"}},
      h("input",{type:"checkbox",checked:share,disabled:busy,onChange:e=>toggle(e.target.checked)}),
      " Include current brief and decisions this turn"):null};
}

// Phase 2S–2U. All changes operate on saved versions, never on live model state.
function versionParents(row){
  if(row.kind==="confluence") return row.sources;
  return row.parentId?[{id:row.parentId,updated:row.parentVersion}]:[];
}
function mergeMetadata(p){
  if(!Array.isArray(p.sources) || p.sources.length!==2 ||
     ![0,1].includes(p.teamSource) || !Number.isSafeInteger(p.shared) || p.shared<0)
    throw Error("Invalid confluence");
  const sources=p.sources.map(s=>{
    if(typeof s.id!=="string" || !s.id || s.id.length>128 || s.id===p.id ||
       !Number.isSafeInteger(s.updated) || !Array.isArray(s.indices) ||
       !s.indices.every((v,i)=>Number.isSafeInteger(v)&&v>=p.shared&&(!i||v>s.indices[i-1])))
      throw Error("Invalid contribution");
    return {id:s.id,updated:s.updated,indices:[...s.indices]};
  });
  if(sources[0].id===sources[1].id || p.shared+sources[0].indices.length+sources[1].indices.length>p.turns.length)
    throw Error("Invalid parent selection");
  return {sources,shared:p.shared,teamSource:p.teamSource};
}
function sharedOpening(a,b){
  let i=0;
  while(i<Math.min(a.turns.length,b.turns.length) &&
    JSON.stringify(a.turns[i])===JSON.stringify(b.turns[i])) i++;
  return i;
}
function combineProjects(a,b,{title,brief,decisions,teamSource,indices},id,updated){
  const parents=[a,b],team=parents[teamSource],shared=sharedOpening(a,b);
  const sources=parents.map((r,i)=>({id:r.id,updated:r.updated,indices:indices[i]}));
  const turns=a.turns.slice(0,shared).concat(...parents.map((r,i)=>indices[i].map(j=>r.turns[j])));
  return projectRecord({kind:"confluence",id,updated,title:title.trim(),brief,decisions,
    profile:team.profile,pair:team.pair,turns,sources,shared,teamSource});
}

function ProjectMerge({a,b,busy,commit}){
  const h=React.createElement,parents=[a,b],common=sharedOpening(a,b);
  const [title,name]=React.useState("");
  const [team,choose]=React.useState("");
  const [selected,pick]=React.useState([[],[]]);
  const [fields,edit]=React.useState({brief:a.brief===b.brief?a.brief:null,
    decisions:a.decisions===b.decisions?a.decisions:null});
  function resolve(key,label){
    const set=value=>edit(old=>({...old,[key]:value}));
    return h("fieldset",null,h("legend",null,label+(fields[key]===null?" · resolve difference":"")),
      ["Left","Right"].map((side,i)=>h("button",{key:side,onClick:()=>set(parents[i][key])},"Use "+side.toLowerCase()+" "+label.toLowerCase())),
      h("button",{onClick:()=>set("")},"Clear "+label.toLowerCase()),
      h("textarea",{"aria-label":"Combined "+key,style:{width:"100%"},maxLength:1500,
        placeholder:"Choose a side or write a resolution",value:fields[key]??"",onChange:e=>set(e.target.value)}));
  }
  function contributions(row,i){
    return h("div",{key:row.id},h("strong",null,(i?"Right":"Left")+" · "+row.title),
      row.turns.slice(common).map((turn,k)=>{
        const j=common+k;
        return h("div",{key:j},
          h("label",null,h("input",{type:"checkbox",checked:selected[i].includes(j),
            onChange:e=>{
              const yes=e.target.checked;
              pick(old=>old.map((list,n)=>n!==i?list:yes?[...list,j].sort((x,y)=>x-y):list.filter(x=>x!==j)));
            }}),"Keep "+(i?"right":"left")+" turn "+(j+1)),
          h("details",null,h("summary",null,turn.prompt.slice(0,80)),
            h("div",{style:{whiteSpace:"pre-wrap"}},[turn.prompt,turn.draft,turn.review,turn.answer].join("\n\n"))));
      }));
  }
  const count=common+selected[0].length+selected[1].length;
  return h("details",{id:"project-merge"},
    h("summary",null,"Project Confluence"),
    h("p",null,"Create a new project from saved versions. Both originals stay intact. Shared turns appear once, then selected left and right turns in order. Each includes its draft, review and answer."),
    h("label",null,"Combined project name",h("input",{value:title,maxLength:80,onChange:e=>name(e.target.value)})),
    resolve("brief","Brief"),resolve("decisions","Decisions"),
    h("label",null,"Preferred team",h("select",{value:team,onChange:e=>choose(e.target.value)},
      h("option",{value:""},"Choose a team"),parents.map((r,i)=>h("option",{key:i,value:i},
        (i?"Right":"Left")+" · "+r.profile+" · "+r.pair.map(s=>s.name).join(" + "))))),
    parents.map(contributions),
    h("p",null,count+" completed turns · "+common+" shared · "+selected[0].length+" left · "+selected[1].length+" right"),
    h("button",{disabled:busy||!title.trim()||team===""||Object.values(fields).includes(null),
      onClick:()=>commit(a,b,{title,...fields,teamSource:Number(team),indices:selected})},"Save combined project"));
}

function ProjectMap({rows,open,busy,active}){
  const h=React.createElement;
  const [focus,move]=React.useState(null);
  const byId=new Map(rows.map(r=>[r.id,r]));
  const row=byId.get(focus)||byId.get(active?.id)||rows[0];
  const parents=versionParents(row);
  const children=rows.filter(r=>versionParents(r).some(p=>p.id===row.id));
  function node(r,caption){
    return h("button",{key:r.id,style:{flex:"1 1 110px",overflowWrap:"anywhere",padding:7},
      onClick:()=>move(r.id)},caption+" · "+r.title+" · "+r.kind+" · "+r.id.slice(-6));
  }
  const strip={display:"flex",gap:6,flexWrap:"wrap",justifyContent:"center"};
  return h("details",{id:"project-map"},
    h("summary",null,"Project lineage"),
    h("label",null,"Focus version",h("select",{style:{maxWidth:"100%"},value:row.id,onChange:e=>move(e.target.value)},
      rows.map(r=>h("option",{key:r.id,value:r.id},r.title+" · "+r.id.slice(-6))))),
    h("div",{style:{textAlign:"center",padding:8}},
      h("div",{style:strip},parents.length?parents.map((p,i)=>{
        const source=byId.get(p.id);
        const label=p.indices?(i?"Right":"Left")+" · turns "+(p.indices.map(n=>n+1).join(", ")||"none"):"Parent";
        return source?node(source,label+(source.updated===p.updated?"":" · since edited")):
          h("span",{key:p.id},label+" · source unavailable "+p.id.slice(-6));
      }):"Root project"),
      h("div",null,"↓"),
      h("div",{style:{border:"1px solid var(--teal)",padding:10,borderRadius:8}},
        h("strong",null,row.title+" · "+row.kind),h("div",null,row.turns.length+" turns · "+row.profile),
        row.kind==="confluence" && h("div",null,row.shared+" shared turns · "+(row.teamSource?"right":"left")+" team"),
        h("button",{disabled:busy,onClick:()=>open(row)},"Open focused version")),
      children.length>0 && h("div",null,"↓"),
      h("div",{style:strip},children.map(r=>node(r,"Child")))));
}

const projectArchiveVersion="vessie-projects-v1";
const projectArchiveBytes=16*1024*1024;
function archiveRows(data){
  if(data?.version!==projectArchiveVersion || !Array.isArray(data.projects) ||
     !data.projects.length || data.projects.length>2000) throw Error("Unsupported or empty archive");
  const rows=data.projects.map(p=>{
    if(!p.turns.every(t=>typeof t.contextIncluded==="boolean" && typeof t.notesIncluded==="boolean") ||
       !p.pair.every(s=>s.name && s.role && s.digest)) throw Error("Invalid project");
    return projectRecord(p);
  });
  const ids=new Set(rows.map(r=>r.id));
  if(ids.size!==rows.length) throw Error("Duplicate version");
  // Only links within the archive participate in cycle checks. Deleted sources stay missing.
  const pending=new Map(rows.map(r=>[r.id,versionParents(r).map(p=>p.id)]));
  while(pending.size){
    const before=pending.size;
    for(const [id,parents] of pending) if(!parents.some(p=>pending.has(p))) pending.delete(id);
    if(before===pending.size) throw Error("Ancestry cycle");
  }
  return rows;
}
function restoreProjects(data,existing,generate){
  const rows=archiveRows(data);
  const used=new Set(existing.flatMap(r=>[r.id,...versionParents(r).map(p=>p.id)]));
  const ids=new Map();
  function fresh(id){
    if(!ids.has(id)){
      const next=generate();
      if(used.has(next)) throw Error("Duplicate generated ID");
      used.add(next);ids.set(id,next);
    }
    return ids.get(id);
  }
  const imported=rows.map(r=>projectRecord({...r,id:fresh(r.id),
    parentId:r.parentId?fresh(r.parentId):undefined,
    sources:r.sources?.map(p=>({...p,id:fresh(p.id)}))}));
  return [...imported,...existing];
}
function ProjectArchive({busy,list}){
  const h=React.createElement;
  const [pending,stage]=React.useState(null);
  const [message,say]=React.useState("");
  const [reading,wait]=React.useState(false);
  function download(){
    try{
      const data={version:projectArchiveVersion,projects:readProjects()};
      archiveRows(data);
      const blob=new Blob([JSON.stringify(data)],{type:"application/json"});
      if(blob.size>projectArchiveBytes) throw Error();
      const a=document.createElement("a");
      a.href=URL.createObjectURL(blob);a.download="Vessie-projects.json";a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      say("Exported "+data.projects.length+" saved versions.");
    }catch{say("Could not export. Check saved projects and archive limits.")}
  }
  async function inspect(event){
    const file=event.target.files[0];event.target.value="";
    if(!file) return;
    wait(true);stage(null);say("");
    try{
      if(file.size>projectArchiveBytes) throw Error();
      const projects=archiveRows(JSON.parse(await file.text()));
      stage({version:projectArchiveVersion,projects});
    }catch{say("Invalid or unsupported archive. Nothing restored.")}
    finally{wait(false)}
  }
  function restore(){
    try{
      const existing=readProjects();
      if(!existing) throw Error();
      const next=restoreProjects(pending,existing,()=>makeId("project"));
      localStorage.setItem(projectStorageKey,JSON.stringify(next));
      list(next);stage(null);say("Restored "+pending.projects.length+" independent copies.");
    }catch{say("Restore failed. Check browser storage. No projects replaced.")}
  }
  return h("details",{id:"project-archive"},
    h("summary",null,"Portable project archive"),
    h("p",null,"All saved versions, notes, model identifiers and completed conversations in plain text. Keep private. Excludes unsaved edits and model settings. Limit 16 MiB and 2,000 versions."),
    h("button",{disabled:busy||reading,onClick:download},"Export all saved projects"),
    h("label",null,"Inspect archive",h("input",{type:"file",accept:".json,application/json",disabled:busy||reading,onChange:inspect})),
    pending && h("div",null,
      h("p",null,pending.projects.length+" versions · new IDs · existing projects unchanged. Only restore trusted files."),
      h("ul",{style:{maxHeight:160,overflow:"auto"}},pending.projects.map(r=>h("li",{key:r.id},r.title+" · "+r.kind+" · "+r.turns.length+" turns"))),
      h("button",{disabled:busy,onClick:restore},"Restore as new copies"),
      h("button",{onClick:()=>stage(null)},"Cancel restore")),
    h("p",{"aria-live":"polite"},message));
}

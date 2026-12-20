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
  return {id:text(p.id,128),updated:p.updated,title:text(p.title,80),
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
function writeProject(original,next){
  const rows=readProjects();
  if(!rows) throw Error("Storage unavailable or invalid. No changes made.");
  const id=original?.id??next.id;
  if(JSON.stringify(rows.find(r=>r.id===id)??null)!==JSON.stringify(original))
    throw Error("Project changed elsewhere. Export your work before reopening.");
  const result=rows.filter(r=>r.id!==id);
  if(next) result.unshift(projectRecord(next));
  try{localStorage.setItem(projectStorageKey,JSON.stringify(result))}
  catch{throw Error("Save failed. Check browser storage and export your work.")}
  return result;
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
        title:title.trim(),brief,decisions,profile:team.profile,pair:team.pair,turns});
      const latest=writeProject(original,next);
      list(latest);setActive(next);name(next.title);say("Saved locally. Save again after edits.");
    }catch(e){say(e.message)}
  }
  function remove(row){
    if(!window.confirm("Delete saved project "+row.title+"? Any open copy remains in this panel.")) return;
    try{
      list(writeProject(row,null));
      if(active?.id===row.id) setActive(null);
      say("Saved project deleted.");
    }catch(e){say(e.message)}
  }
  function field(label,value,set,max){
    return h("label",{style:{display:"block"}},label,
      h(max===80?"input":"textarea",{"aria-label":label,value,disabled:busy,maxLength:max,
        style:{width:"100%",boxSizing:"border-box"},onChange:e=>set(e.target.value)}));
  }
  const panel=h("details",{id:"living-projects"},
    h("summary",null,"Living Project Memory"+(active?" · "+active.title:"")),
    h("p",null,"Manual saves only. Plain text in this browser. Opening a project sends nothing. To continue, preview the same recommended team first."),
    !rows?h("p",null,"Storage unavailable or invalid. Existing data left untouched."):
    rows.map(row=>h("div",{key:row.id},
      h("button",{disabled:busy,onClick:()=>open(row)},"Resume "+row.title),
      h("button",{disabled:busy,onClick:()=>remove(row)},"Delete "+row.title),
      h("div",null,row.profile+" · "+row.pair.map(s=>s.name+" "+s.digest.slice(0,12)).join(" → ")+
        " · "+row.turns.length+" turns · "+new Date(row.updated).toLocaleString()))),
    team && h("div",null,
      field("Project name",title,name,80),field("Project brief",brief,describe,1500),
      field("Project decisions",decisions,decide,1500),
      h("button",{disabled:busy||!rows||!title.trim(),onClick:()=>save(false)},active?"Update project":"Save project"),
      active && h("button",{disabled:busy||!rows||!title.trim(),onClick:()=>save(true)},"Save as copy"),
      h("button",{disabled:busy,onClick:()=>open(null,team)},"New project with this team")),
    h("p",{"aria-live":"polite"},status));
  return {panel,open,notes,resetShare:()=>toggle(false),metadata:{title,brief,decisions},
    consent:(brief||decisions)?h("label",{style:{display:"block"}},
      h("input",{type:"checkbox",checked:share,disabled:busy,onChange:e=>toggle(e.target.checked)}),
      " Include current brief and decisions this turn"):null};
}

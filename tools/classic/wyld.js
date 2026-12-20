// Append-only until explicit clear. Array positions are stable parent IDs.
const WYLD_KEY="phi369.wyld.v1";
const WYLD_LIMIT=256;
function mutatePath(path) {
  return path.slice(0,-1)+(Number(path.at(-1))%3+1);
}
function crossPath(a,b) {
  if(a===b) throw Error("Choose a different seed.");
  // Prefer a balanced splice. Reject clones of either parent.
  for(let width=Math.min(12,a.length+b.length);width>=2;width--) {
    const splits=Array.from({length:width-1},(_,i)=>i+1);
    splits.sort((x,y)=>Math.abs(width-2*x)-Math.abs(width-2*y));
    for(const cut of splits) {
      if(cut>a.length || width-cut>b.length) continue;
      const child=a.slice(0,cut)+b.slice(cut-width);
      if(child!==a && child!==b) return child;
    }
  }
  throw Error("No distinct splice within 12 levels. Choose another seed.");
}
function readGarden(raw) {
  if(raw===null) return [];
  if(raw.length>65536) throw Error("Oversized garden");
  const doc=JSON.parse(raw);
  if(doc?.version!==1 || !Array.isArray(doc.nodes) || doc.nodes.length>WYLD_LIMIT)
    throw Error("Invalid garden");
  const nodes=[];
  for(const n of doc.nodes) {
    const {path,mode,zoom,op,parents}=n;
    if(typeof path!=="string" || !/^[123]{1,12}$/.test(path) ||
       !MODES.some(m=>m.id===mode) || !Number.isFinite(zoom) || zoom<.5 || zoom>3 ||
       Math.abs(zoom*20-Math.round(zoom*20))>1e-8 ||
       !Array.isArray(parents) || parents.length>2 ||
       !parents.every(i=>Number.isInteger(i) && i>=0 && i<nodes.length))
      throw Error("Invalid checkpoint");
    const [a,b]=parents.map(i=>nodes[i].path);
    const valid=(op==="seed" && !parents.length) ||
      (op==="branch" && parents.length===1 && path.startsWith(a) && path.length>a.length) ||
      (op==="view" && parents.length===1 && path===a) ||
      (op==="mutate" && parents.length===1 && path===mutatePath(a)) ||
      (op==="cross" && parents.length===2 && path===crossPath(a,b));
    if(!valid) throw Error("Invalid ancestry");
    nodes.push({path,mode,zoom,op,parents});
  }
  return nodes;
}

function wyldStation(container, current, restore, audition) {
  container.innerHTML=`
    <h4>Wyld Station</h4>
    <small>Save locally. Mutation and crossing save both the current view and the result.</small>
    <p><button id="saveSeed">Checkpoint</button> <button id="mutate">Mutate &amp; save</button></p>
    <label>Saved seeds<select id="seeds"></select></label>
    <button id="recall">Recall</button> <button id="cross">Cross with selected &amp; save</button>
    <p id="ancestry"></p><p id="wyldStatus" role="status"></p>
    <details id="team"></details>
    <details id="evolution"></details>
    <details id="family"></details>
    <button id="backup">Backup JSON</button> <button id="clearSeeds">Clear local garden</button>
    <label>Restore into an empty garden<input id="restoreSeeds" type="file" accept=".json"></label>`;
  const find=id=>container.querySelector("#"+id);
  const list=find("seeds"), status=find("wyldStatus");
  const tree=familyTree(find("family"),recall,audition);
  let nodes=[], raw, anchor=null, blocked=false;
  try {
    raw=localStorage.getItem(WYLD_KEY);
    nodes=readGarden(raw);
  } catch {
    blocked=true;
    status.textContent="Local storage unavailable or invalid. Existing data left untouched.";
  }
  const suggest=evolutionPanel(find("evolution"),audition,recipe=>{
    const source=nodes[recipe.parents[0]];
    write([...nodes,{...source,...recipe}]);
    refresh();
    recall(nodes.length-1);
    status.textContent="Saved suggestion #"+nodes.length+" · "+recipe.path;
  });
  const preview=seedTeam(find("team"),audition);
  function selectionChanged(){
    suggest(nodes,list.selectedIndex);
    preview(nodes[list.selectedIndex]);
  }
  list.onchange=selectionChanged;
  function write(next) {
    if(next.length>WYLD_LIMIT) throw Error("Garden full. Back up before clearing.");
    const value=JSON.stringify({version:1,nodes:next});
    const checked=readGarden(value);
    if(localStorage.getItem(WYLD_KEY)!==raw) throw Error("Garden changed elsewhere. Reopen CFD.");
    localStorage.setItem(WYLD_KEY,value);
    raw=value;
    nodes=checked;
  }
  function update() {
    const {path}=current();
    if(anchor!==null && !path.startsWith(nodes[anchor].path)) anchor=null;
    for(const id of ["saveSeed","mutate"]) find(id).disabled=blocked || !path;
    for(const id of ["recall","backup","clearSeeds"]) find(id).disabled=!nodes.length;
    find("cross").disabled=!nodes.length || !path;
    find("restoreSeeds").disabled=blocked || !!nodes.length;
    const ancestry=find("ancestry");
    ancestry.replaceChildren();
    if(anchor===null) return;
    const n=nodes[anchor];
    ancestry.textContent=(path===n.path?"Seed ":"Descends from ")+"#"+(anchor+1)+" · "+n.op+" ";
    n.parents.forEach((id,i)=>{
      const button=document.createElement("button");
      button.textContent="Parent "+(i?"B":"A")+" · #"+(id+1);
      button.onclick=()=>recall(id);
      ancestry.append(button);
    });
  }
  function refresh() {
    tree.rebuild(nodes);
    list.replaceChildren();
    nodes.forEach((n,i)=>list.add(new Option("#"+(i+1)+" · "+n.path+" · "+n.op+" · "+n.mode,i)));
    selectionChanged();
    update();
  }
  function recall(id) {
    tree.choose(id,true);
    anchor=id;
    list.value=String(id);
    selectionChanged();
    restore(nodes[id]);
    status.textContent="Recalled #"+(id+1)+" · music off";
  }
  function save(op) {
    const view=current(), next=nodes.slice();
    const other=Number(list.value);
    let id=anchor;
    if(id===null || ["path","mode","zoom"].some(k=>nodes[id][k]!==view[k])) {
      const kind=id===null?"seed":nodes[id].path===view.path?"view":"branch";
      id=next.push({...view,op:kind,parents:id===null?[]:[id]})-1;
    }
    if(op!=="saveSeed") {
      const path=op==="mutate"?mutatePath(view.path):crossPath(view.path,nodes[other].path);
      id=next.push({...view,path,op,parents:op==="mutate"?[id]:[id,other]})-1;
    }
    write(next);
    refresh();
    recall(id);
    status.textContent="Saved #"+(id+1)+" · "+nodes.length+"/"+WYLD_LIMIT;
  }
  for(const op of ["saveSeed","mutate","cross"]) find(op).onclick=()=>{
    try {save(op)} catch(e) {status.textContent="Save failed. "+e.message}
  };
  find("recall").onclick=()=>recall(Number(list.value));
  find("backup").onclick=()=>{
    const link=document.createElement("a");
    link.download="Wyld-Garden.json";
    link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,nodes})],{type:"application/json"}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  find("clearSeeds").onclick=()=>{
    if(!confirm("Clear all saved Wyld checkpoints in this browser? Back up first.")) return;
    try {
      write([]);
      anchor=null;
      refresh();
      status.textContent="Local garden cleared.";
    } catch {status.textContent="Could not clear. Reopen the field."}
  };
  find("restoreSeeds").onchange=async e=>{
    const file=e.target.files[0];
    e.target.value="";
    if(!file) return;
    try {
      if(file.size>65536) throw Error();
      const incoming=readGarden(await file.text());
      if(!container.isConnected || nodes.length || !incoming.length) throw Error();
      write(incoming);
      refresh();
      status.textContent="Restored "+nodes.length+" checkpoints. Choose one to recall.";
    } catch {status.textContent="Restore rejected. Reopen CFD and check the backup."}
  };
  refresh();
  return update;
}

const ensembleMemoryKey="vessel_ensemble_memory_v1";
const ensembleMemoryLimit=200;

function memoryRecord({id,at,profile,seats,scores}) {
  const text=x=>typeof x==="string" && x.length>0 && x.length<=512;
  if(!text(id) || !Number.isSafeInteger(at) || at<=0 || !Object.hasOwn(rehearsalTasks,profile) ||
     typeof profile!=="string" || !Array.isArray(scores) || !rehearsalOutcome(scores) ||
     !Array.isArray(seats) || seats.length!==2 ||
     !seats.every(s=>s && text(s.model) && text(s.digest) && text(s.role)) ||
     seats[0].digest===seats[1].digest || seats[0].model===seats[1].model)
    throw Error("Invalid rehearsal record");
  return {id,at,profile,seats:seats.map(({model,digest,role})=>({model,digest,role})),scores:[...scores]};
}
function readEnsembleMemory() {
  try {
    const raw=localStorage.getItem(ensembleMemoryKey);
    const rows=raw===null?[]:JSON.parse(raw);
    if(!Array.isArray(rows) || rows.length>ensembleMemoryLimit ||
       new Set(rows.map(r=>r.id)).size!==rows.length) throw Error();
    return rows.map(memoryRecord);
  } catch {return null}
}
function ensembleHistory(rows) {
  const groups=new Map();
  for(const row of rows){
    const {profile,seats,scores}=row;
    const key=JSON.stringify([profile,seats]);
    const g=groups.get(key)||{key,profile,seats,wins:0,ties:0,losses:0,sum:0,runs:[]};
    const {delta}=rehearsalOutcome(scores);
    g[delta>0?"wins":delta<0?"losses":"ties"]++;
    g.sum+=delta;
    g.runs.push(row);
    groups.set(key,g);
  }
  return [...groups.values()];
}
function useEnsembleMemory(){
  const [rows,update]=React.useState(readEnsembleMemory);
  const [message,say]=React.useState("");
  React.useEffect(()=>{
    function refresh(e){
      if(e.key===null || e.key===ensembleMemoryKey){update(readEnsembleMemory());say("")}
    }
    window.addEventListener("storage",refresh);
    return ()=>window.removeEventListener("storage",refresh);
  },[]);
  function remember(session,scores){
    try {
      const latest=readEnsembleMemory();
      if(!latest){update(null);return}
      const row=memoryRecord({id:session.receipts[3].grantId,at:Date.now(),
        profile:session.profile,seats:session.receipts.slice(0,2),scores});
      if(latest.some(r=>r.id===row.id)){update(latest);say("Already remembered.");return}
      const next=[row,...latest].slice(0,ensembleMemoryLimit);
      localStorage.setItem(ensembleMemoryKey,JSON.stringify(next));
      update(next);say("Saved in this browser.");
    } catch {say("Could not save. Export the rehearsal ratings before leaving.")}
  }
  function clear(){
    if(!window.confirm("Delete all Ensemble Memory from this browser? Separate grant receipts and exported files remain.")) return;
    try {
      localStorage.removeItem(ensembleMemoryKey);
      update([]);say("Ensemble Memory cleared.");
    } catch {say("Could not clear browser storage.")}
  }
  return {rows,remember,clear,message};
}
function EnsembleMemory({memory}){
  const h=React.createElement;
  const {rows,clear,message}=memory;
  function save(){
    const a=document.createElement("a");
    a.download="Vessie-ensemble-memory.json";
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:"rehearsal-v1",authority:"NONE",
      scoreOrder:["lead","partner","revision"],rows},null,2)],{type:"application/json"}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  return h("details",{id:"ensemble-memory"},
    h("summary",null,"Ensemble Memory · "+(rows?rows.length+" saved":"unavailable")),
    h("p",null,"Last 200 manually saved comparisons in this browser. Lead first. Change is revision minus best solo, on a 0–4 scale. These preferences never change routing."),
    message && h("p",null,message),
    !rows?h("p",null,"Storage unavailable or history invalid. Saving disabled to preserve existing data."):
      !rows.length?h("p",null,"Lock a rehearsal and choose Remember result."):
      h("div",null,ensembleHistory(rows).map(g=>h("details",{key:g.key},
        h("summary",null,g.profile+" · "+g.seats.map(s=>s.model+" ("+s.digest.slice(0,12)+")").join(" → ")),
        h("p",null,g.runs.length+" trials · "+g.wins+" wins · "+g.ties+" ties · "+g.losses+
          " losses · mean change "+(g.sum/g.runs.length).toFixed(2)),
        g.seats.map(s=>h("div",{key:s.model},s.role+" · "+s.digest)),
        g.runs.map(r=>h("p",{key:r.id},new Date(r.at).toLocaleString()+" · lead "+r.scores[0]+
          " · partner "+r.scores[1]+" · revision "+r.scores[2])))),
        h("button",{onClick:save},"Export ensemble history")),
    (!rows || rows.length>0) && h("button",{onClick:clear},"Clear ensemble history"));
}

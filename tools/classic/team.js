// Display-only mapping. Musical operators run on a disposable project copy.
const gardenSteps = {
  1:{label:"Transpose up a fifth",system:"dreamer",role:"synthesis",seat:"Research Scientist"},
  2:{label:"Rotate chords left",system:"translator",role:"translator",seat:"Mathematician"},
  3:{label:"Reverse chord order",system:"builder",role:"builder",seat:"Software Engineer"}
};

function seedArrangement(path) {
  if(!/^[123]{1,12}$/.test(path)) throw Error("Invalid path");
  const original=grow(path);
  const {project}=original;
  const chords=project.chords.map(c=>({...c}));
  let key=project.key;
  for(const digit of path) {
    if(digit==="1") {
      key=(key+7)%12;
      for(const c of chords) c.root=(c.root+7)%12;
    } else if(digit==="2") chords.push(chords.shift());
    else chords.reverse();
  }
  // Keep the four original timing slots even when their harmonies move.
  chords.forEach((c,i)=>{c.beats=project.chords[i].beats});
  const result=PhiChord.validate({...project,key,chords,title:"Team "+path});
  const voices=[];
  for(const c of result.chords) voices.push(PhiChord.voicing(c,voices.at(-1)));
  return {original,result,voices};
}

function cachedAssignment(role) {
  try {
    const name=lsGet(ollamaRoleStorageKey(role),"");
    if(!name) return "Unassigned";
    const row=ollamaCatalogEntry(name);
    if(!row || row.location!=="LOCAL" || !row.digest || !(Number(row.size)>0) ||
       row.remote_model || row.remote_host || /cloud|embed/i.test(name) ||
       !Array.isArray(row.capabilities) || !row.capabilities.includes("completion"))
      return "Local completion model unconfirmed";
    const pool=brainApprovedModelsState();
    if(!pool.initialized || !pool.models.includes(name)) return "Outside explicit model pool";
    const fit=chamberFitnessEligibility(name,role);
    if(fit.excluded) return "Excluded by Chamber Fitness";
    return name+" · "+(fit.evaluatedAttempts ? fit.passes+"/"+fit.evaluatedAttempts+" historical passes" : "untested");
  } catch { return "Inventory unavailable" }
}

function seedTeam(panel,audition) {
  panel.innerHTML=`
    <summary>Seed team · preview</summary>
    <small>Choose a saved seed above. Suggested PhiMadaPrime roles and cached local assignments only. No workers or models run.</small>
    <div class="plan"></div><p role="status"></p>`;
  const plan=panel.querySelector(".plan"), status=panel.querySelector('[role="status"]');
  let node;
  function line(title,body) {
    const p=document.createElement("p"), b=document.createElement("b");
    b.textContent=title+" ";
    p.append(b,body);
    plan.append(p);
  }
  function action(title,handler) {
    const button=document.createElement("button");
    button.textContent=title;
    button.onclick=handler;
    plan.append(button," ");
  }
  function render() {
    plan.replaceChildren();
    status.textContent="";
    if(!panel.open) return;
    if(!node) return line("No checkpoint.","Save a seed to begin.");
    const {path}=node;
    const {original,result,voices}=seedArrangement(path);
    const progression=p=>p.chords.map(PhiChord.label).join(" · ");
    const steps=[...path].map(d=>gardenSteps[d]);
    line("Path "+path,steps.map(s=>s.label).join(" → "));
    line("Original",progression(original.project));
    line("PhiChord variation",progression(result));
    if(progression(result)===progression(original.project)) line("Same chords.","These operations cancel or preserve this progression.");
    action("Hear original",()=>audition(original.voices,"original "+path,status));
    action("Hear variation",()=>audition(voices,"variation "+path,status));
    action("Save variation JSON",()=>{
      const link=document.createElement("a");
      link.download="Team-"+path+".json";
      link.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    });
    const team=[...new Set(steps),{system:"ledger",role:"ledger",seat:"Verification Engineer"}];
    try {
      const systems=window.PhiSystemMap.snapshot().items;
      const required=team.map(t=>t.system);
      let complete=true;
      for(const member of team) {
        const entry=systems.find(s=>s.id===member.system);
        if(!entry || entry.status!=="LIVE") complete=false;
        line(member.seat,(entry?.name||member.system)+" · catalog "+(entry?.status||"missing"));
        line(member.role,cachedAssignment(member.role));
      }
      const organs=window.PhiProtocolOrgans;
      const contract=organs.contract({organId:"seed-"+path,purpose:"Inspect a harmonic variation",
        trigger:"Manual preview",inputs:["PhiChord v1"],outputs:["PhiChord v1"],
        requiredCapabilities:required,allowedExecutors:[],budgets:{}});
      const check=organs.validate(contract);
      line("Contract structure",check.status+" · authority "+check.authority+" · no executors");
      if(!complete) line("Catalog gap","At least one requested system is missing or not marked live.");
    } catch {line("Team unavailable","System map or contract validation unavailable.")}
    line("Local tools","PhiChord voicing · CFD display · PhiTrip colors. Model availability is unverified.");
    action("Refresh assignments",render);
  }
  panel.ontoggle=render;
  return selected=>{node=selected;render()};
}

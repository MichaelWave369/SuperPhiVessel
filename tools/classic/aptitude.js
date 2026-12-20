// A pairwise, operator-initiated measurement. No grant for normal execution.
function LocalAptitude({url,models,stage}) {
  const h=React.createElement;
  const [role,setRole]=React.useState("builder");
  const [first,setFirst]=React.useState("");
  const [second,setSecond]=React.useState("");
  const [message,notify]=React.useState("");
  const [report,publish]=React.useState(null);
  const [busy,setBusy]=React.useState(false);
  const active=React.useRef(null);
  const candidates=localAutoFabricRows(models).filter(r=>r.digest && r.size>0 &&
    !r.remote_host && !r.remote_model && !/cloud/i.test(r.name));
  const a=first || candidates[0]?.name;
  const b=second || candidates.find(r=>r.name!==a)?.name;
  const base=url||"http://localhost:11434";
  const selected=[a,b].map(name=>candidates.find(r=>r.name===name));
  const identity=JSON.stringify([base,role,selected.map(r=>[r?.name,r?.digest])]);
  React.useEffect(()=>{
    publish(null);
    notify("");
    setBusy(false);
    return ()=>{active.current?.abort();active.current=null};
  },[identity]);

  async function checkedInventory(signal) {
    const scan=await localFitInventory(base);
    signal.throwIfAborted();
    for(const item of selected) {
      const live=scan.rows.filter(r=>r.name===item.name);
      if(live.length!==1 || live[0].digest!==item.digest ||
          ollamaCatalogEntry(item.name)?.digest!==item.digest || !modelChallengerInstalledLocal(item.name))
        throw Error("Inventory changed or unavailable. Scan again.");
    }
    return scan;
  }

  async function run(apply) {
    if(active.current || a===b || selected.some(r=>!r)) return;
    const ctl=new AbortController(), signal=ctl.signal;
    active.current=ctl;
    setBusy(true);
    if(!apply) publish(null);
    try {
      notify("Checking loopback inventory…");
      const scan=await checkedInventory(signal);
      const fixture=modelChallengerFixture(role);
      if(apply) {
        const name=report.winner;
        const pool=brainApprovedModelsState();
        if(!pool.initialized || !pool.models.includes(name) || chamberFitnessEligibility(name,role).excluded)
          throw Error("This model is outside the approved pool or excluded by Chamber Fitness.");
        if(!window.confirm("Stage "+name+" for "+role+" only? Review the role and thinking settings before Save Settings.")) {
          notify("No changes.");return;
        }
        if(!await scan.unchanged()) throw Error("Inventory changed. Retest.");
        signal.throwIfAborted();
        stage(role,name);
        notify("Staged "+name+" for "+role+". Review and Save Settings to keep it.");
        return;
      }
      if(!window.confirm(["Run two local Ollama trials at "+scan.base+"?",
        role+" · "+a+" then "+b,fixture.user,
        "Fixed prompts only. GPU preflight may load or unload models. Up to 180 seconds per inference.",
        "A temporary bench grant and measurement receipts are recorded. No role changes."].join("\n\n"))) {
        notify("Cancelled. No inference.");return;
      }
      const grant=modelChallengeGrantCreate(role,a,b,activeVesselContextId()||"settings");
      appendReceipt(grant);
      const results=[];
      for(const item of selected) {
        signal.throwIfAborted();
        if(!await scan.unchanged() || ollamaCatalogEntry(item.name)?.digest!==item.digest)
          throw Error("Inventory changed. Retest.");
        signal.throwIfAborted();
        notify("Testing "+item.name+" · "+(results.length+1)+"/2");
        const result=await modelChallengerBenchOne(scan.base,item.name,role,fixture,grant,signal);
        signal.throwIfAborted();
        if(result.modelDigest!==item.digest || !await scan.unchanged())
          throw Error("Inventory changed during measurement. Results discarded.");
        results.push(result);
      }
      signal.throwIfAborted();
      const passes=results.filter(r=>r.contract.contractScore===1 && r.strictShape);
      const winner=passes.length===1 ? passes[0].model : null;
      appendReceipt({receiptType:"LocalAptitudePair",grantId:grant.id,role,results,createdAt:Date.now(),
        authority:"BENCH_MEASUREMENT_ONLY",promotionAuthority:"NONE",routingMutation:false});
      publish({results,winner,identity});
      notify(winner?"Only "+winner+" passed this fixture.":passes.length?"Both passed. No preference.":"Neither passed. No preference.");
    } catch(error) {
      if(active.current===ctl) {
        publish(null);
        notify(signal.aborted?"Stopped. No assignment changed.":"Trial unavailable · "+String(error.message).slice(0,220));
      }
    } finally {
      if(active.current===ctl) {active.current=null;setBusy(false)}
    }
  }

  const select=(label,value,change,choices)=>h("label",null,label,
    h("select",{className:"ki",style:{width:"100%"},disabled:busy,value:value||"",
      onChange:e=>change(e.target.value)},choices.map(x=>h("option",{key:x,value:x},x))));
  return h("details",{id:"local-aptitude",style:{padding:10,marginBottom:10,fontSize:13,lineHeight:1.55,color:"var(--text2)"}},
    h("summary",{style:{cursor:"pointer",color:"var(--teal)"}},"Local aptitude · compare two models"),
    h("p",null,"One fixed task per model. Checks response structure and required values, not overall ability. Latency includes local runtime effects."),
    candidates.length<2 ? h("p",null,"Scan installed models first. Two local completion models with digests are required.") :
      h("div",null,select("Chamber",role,setRole,["utility","lensPrimary","lensChallenger","synthesis","translator","builder","ledger"]),
        select("Model A",a,setFirst,candidates.map(r=>r.name)),select("Model B",b,setSecond,candidates.map(r=>r.name)),
        busy ? h("button",{onClick:()=>active.current?.abort()},"Stop trial") :
          h("button",{disabled:a===b||selected.some(r=>!r),onClick:()=>run(false)},"Run local comparison")),
    h("p",{role:"status"},message),
    report && report.identity===identity && h("div",null,
      report.results.map(r=>h("p",{key:r.model},r.model+" · "+r.modelDigest.slice(0,12)+" · "+
        (r.strictShape && r.contract.contractScore===1?"PASS":"FAIL")+" · "+
        Math.round(r.latencyMs)+" ms · "+(r.completionTokens??"unknown")+" output tokens")),
      report.winner && h("button",{disabled:busy,onClick:()=>run(true)},"Stage passing model")));
}

function aptitudeShape(fixture,text) {
  try {
    const value=JSON.parse(text);
    if(!value || typeof value!=="object" || Array.isArray(value)) return false;
    if(fixture.fixtureId?.startsWith("aptitude_check_v1_") && Object.keys(value).length!==2) return false;
    return fixture.requiredKeys.every(key=>{
      const v=value[key];
      if((fixture.arrayKeys||[]).includes(key))
        return Array.isArray(v) && (key==="supported" || v.length>0);
      return typeof v==="string" && v.trim().length>0;
    });
  } catch {return false}
}

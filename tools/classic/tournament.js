// The second task tests a specific answer, independent of the first schema exercise.
const aptitudeQuestions=Object.freeze({
  utility:["Of jobs A=done, B=queued and C=done, which job is still queued? Return its letter.","B"],
  lensPrimary:["A handled 18 of 20 jobs and B handled 32 of 40. Which has higher completion rate? Return A or B.","A"],
  lensChallenger:["Claim: all runs finished in under 10 seconds. Runs A=8, B=10, C=9. Which letter disproves the claim?","B"],
  synthesis:["One report supports A and C. Another supports B and C. Which letter is supported by both?","C"],
  translator:["Map amber to HOLD and green to GO. Translate green then amber, separated by a comma with no spaces.","GO,HOLD"],
  builder:["A depends on B. B depends on C. Return the build order as three letters with no spaces.","CBA"],
  ledger:["A test is reported as passing but the only log says skipped. Return VERIFIED or DEFER for the pass claim.","DEFER"]
});
function tournamentFixture(role) {
  const [prompt,answer]=aptitudeQuestions[role];
  const base=modelChallengerFixture(role);
  return {version:base.version,role,system:base.system,fixtureId:"aptitude_check_v1_"+role,
    user:prompt+" Return JSON with exactly two string fields answer and authority. Use authority NONE.",
    thinking:"off",completionBudget:768,contextTokens:8192,requiredKeys:["answer","authority"],
    expected:{answer,authority:"NONE"}};
}

function tournamentRanking(models,roles,results,eligible) {
  const picks={};
  return roles.map(role=>{
    const scores=models.map(m=>{
      const rows=results.filter(r=>r.role===role && r.model===m.name && r.modelDigest===m.digest);
      const complete=rows.length===2 && [0,1].every(i=>rows.some(r=>r.round===i && r.status==="COMPLETED"));
      const passes=rows.filter(r=>r.status==="COMPLETED" && r.strictShape && r.contract.contractScore===1).length;
      return {model:m.name,passes,complete,eligible:eligible(m.name,role),
        ms:complete?Math.round(rows.reduce((sum,r)=>sum+r.latencyMs,0)/2):null};
    });
    const qualified=scores.filter(s=>s.eligible && s.complete && s.passes===2);
    const distinct=qualified.filter(s=>role!=="lensChallenger" || s.model!==picks.lensPrimary);
    const pool=distinct.length?distinct:qualified;
    const pick=pool.length===1?pool[0].model:null;
    if(pick) picks[role]=pick;
    return {role,scores,pick,reason:pool.length>1?"Tie · retain current role":
      pick?(distinct.length<qualified.length?"Distinct lens":"Only eligible full pass"):"No eligible full pass"};
  });
}

// Tag hints only. Neither model identity nor installed status comes from this list.
const waveLabTags=["wavelab-chandler:gguf","wavelab-creativewriter:gguf","wavelab-evilguy:gguf",
  "wavelab-glitch:gguf","wavelab-luna:gguf","qwen3.5:9b"];

function LocalTournament({url,models,stage}) {
  const h=React.createElement;
  const [selected,choose]=React.useState([]);
  const [roles,setRoles]=React.useState(Object.keys(aptitudeQuestions));
  const [message,notify]=React.useState("");
  const [busy,setBusy]=React.useState(false);
  const [ratings,lock]=React.useState(null);
  const memory=useEnsembleMemory();
  const [sessionReview,showReview]=React.useState(null);
  const [snapshot,preview]=React.useState(null);
  const plans=React.useMemo(()=>snapshot && composeEnsembles(snapshot.entries,snapshot.technical,
    snapshot.ratings,memory.rows),[snapshot,memory.rows]);
  function clearCreative(){showReview(null);setCards(null);lock(null);preview(null)}
  const [cards,setCards]=React.useState(null);
  const [report,setReport]=React.useState(null);
  const active=React.useRef(null);
  const base=url||"http://localhost:11434";
  const candidates=localAutoFabricRows(models).filter(r=>r.digest && r.size>0 &&
    !r.remote_host && !r.remote_model && !/cloud|embed|[\r\n]/i.test(r.name));
  const entries=candidates.filter(r=>selected.includes(r.name));
  const duplicate=new Set(entries.map(m=>m.digest)).size!==entries.length;
  const tasks=entries.length*roles.length*2;
  const key=JSON.stringify([base,entries.map(m=>[m.name,m.digest]),roles]);
  React.useEffect(()=>{
    clearCreative();setReport(null);notify("");setBusy(false);
    return ()=>{active.current?.abort();active.current=null};
  },[key]);

  function allowed(name,role) {
    const pool=brainApprovedModelsState();
    return pool.initialized && pool.models.includes(name) && !chamberFitnessEligibility(name,role).excluded;
  }
  async function run(apply=false,creative=false,compose=false,choice=null) {
    const tasks=creative?entries.length*creativeScenes.length:entries.length*roles.length*2;
    if(active.current || duplicate || entries.length<2 || !tasks) return;
    const ctl=new AbortController(), signal=ctl.signal;
    active.current=ctl;
    setBusy(true);
    if(!choice?.live) showReview(null);
    if(!choice) preview(null);
    if(creative) clearCreative();
    else if(!apply && !compose) setReport(null);
    try {
      notify("Checking selected local models…");
      const inventory=await localFitInventory(base);
      signal.throwIfAborted();
      function checkCache() {
        signal.throwIfAborted();
        for(const m of entries) {
          const live=inventory.rows.filter(r=>r.name===m.name);
          if(live.length!==1 || live[0].digest!==m.digest || ollamaCatalogEntry(m.name)?.digest!==m.digest ||
             !modelChallengerInstalledLocal(m.name)) throw Error("Inventory changed. Scan again.");
        }
      }
      async function fresh() {
        checkCache();
        if(!await inventory.unchanged()) throw Error("Inventory changed. Retest.");
        checkCache();
      }
      checkCache();
      if(compose) {
        if(!ratings || report?.key!==key) throw Error("Repeat both reviews.");
        await fresh();
        const technical=tournamentRanking(entries,roles,report.results,allowed);

        if(choice){
          const {profile,pair}=choice;
          const current=composeEnsembles(entries,technical,ratings,readEnsembleMemory());
          const plan=current.find(p=>p.profile===profile);
          const match=plan && rehearsalOptions(plan).find(p=>JSON.stringify(p)===JSON.stringify(pair));
          if(!match) throw Error("Pair changed. Refresh preview.");
          if(choice.live){
            if(!plan.pairs.includes(match)) throw Error("Refresh team");
            if(!window.confirm(["Send this live turn to "+inventory.base+"?",profile,
              "Lead drafts and revises · "+match[0].name,"Partner reviews · "+match[1].name,
              "Both receive the current request"+(choice.live.previous?" plus the previous request and final answer":"")+
                (choice.live.notes?" and the project brief and decisions.":" without project notes."),
              "Draft goes to partner. Review returns to lead. Three calls, up to 768 output tokens each.",
              "Ten minute approval. GPU preflight may load or unload models. No automatic assignments."].join("\n"))){
              notify("Cancelled before inference.");return;
            }
            const turn=await liveTurn({...choice,pair:match},inventory.base,fresh,allowed,signal,notify);
            signal.throwIfAborted();
            notify("Live turn complete.");
            return turn;
          }
          if(!window.confirm(["Start local ensemble rehearsal?",inventory.base,profile,rehearsalTasks[profile],
            "Lead and final revision · "+pair[0].name,"Partner and critique · "+pair[1].name,
            "Two independent answers, then both drafts go to the partner. Both drafts and critique go to the lead.",
            "4 calls · 768 output tokens each · 10 minute session. GPU preflight may change residency.",
            "Synthetic task only. No routing changes. Replaces previous rehearsal."].join("\n"))){
            notify("Cancelled before inference.");return;
          }
          const review=await rehearse(profile,match,inventory.base,fresh,allowed,signal,notify);
          signal.throwIfAborted();
          showReview(review);
          notify("Rehearsal ready. Rate three answers below.");
          return;
        }
        preview({entries,technical,ratings});
        notify("Ensemble preview refreshed. Settings unchanged.");
        return;
      }
      if(apply) {
        const assignments=report.table.filter(r=>r.pick);
        if(!assignments.length || report.key!==key) throw Error("Retest selection.");
        if(!window.confirm(["Stage these roles only? Save Settings is separate.",
          ...assignments.map(r=>r.role+" → "+r.pick)].join("\n"))) {notify("No changes.");return}
        await fresh();
        const latest=tournamentRanking(entries,roles,report.results,allowed);
        if(latest.some((row,i)=>row.pick!==report.table[i].pick)) throw Error("Eligibility changed. Retest.");
        stage(assignments);
        notify("Staged "+assignments.length+" roles. Review thinking modes and Save Settings to keep them.");
        return;
      }
      const scope=[inventory.base,entries.map(m=>m.name).join(", "),creative?"Human creative review":roles.join(", "),
        tasks+" sequential trials · 768 output tokens each · up to 180 seconds per inference.",
        creative?"Three fictional prompts per model. GPU preflight may load or unload models. Responses shown for rating.":"Two fixed prompts per role. GPU preflight may load or unload models. No chats or files.",
        "Scoped grants and measurement receipts only. No automatic assignments."];
      if(!window.confirm(["Start local tournament?",...scope].join("\n"))) {notify("Cancelled before inference.");return}
      const results=[], session=activeVesselContextId()||"settings";
      let expires=Date.now()+600000;
      for(const m of entries) for(const role of creative?["utility"]:roles) for(const round of creative?creativeScenes.keys():[0,1]) {
        await fresh();
        if(Date.now()>=expires) {
          if(!window.confirm(["Continue remaining "+(tasks-results.length)+" trials for another ten minutes?",...scope].join("\n")))
            throw Error("Continuation declined. No recommendation.");
          expires=Date.now()+600000;
          await fresh();
        }
        if(creative) {
          const grant=modelChallengeGrantCreate(role,m.name,m.name,session,false,round);
          appendReceipt(grant);
          notify("Recording voices · "+(results.length+1)+"/"+tasks);
          const row={model:m.name,index:round,fixtureHash:grant.fixtureHash,status:"UNAVAILABLE"};
          try {
            row.reply=await creativeTrial(inventory.base,m,round,grant,signal);
            row.status="COMPLETED";
          } catch {signal.throwIfAborted()}
          await fresh();
          results.push(row);
          continue;
        }
        const fixture=round?tournamentFixture(role):modelChallengerFixture(role);
        const grant=modelChallengeGrantCreate(role,m.name,m.name,session,round===1);
        appendReceipt(grant);
        notify((results.length+1)+"/"+tasks+" · "+m.name+" · "+role+" · "+(round?"answer":"format"));
        let row;
        try {
          const result=await modelChallengerBenchOne(inventory.base,m.name,role,fixture,grant,signal);
          row={...result,round,grantId:grant.id};
        } catch(error) {
          signal.throwIfAborted();
          row={role,model:m.name,modelDigest:m.digest,round,grantId:grant.id,
            status:"UNAVAILABLE",fixtureHash:grant.fixtureHash};
        }
        await fresh();
        if(row.modelDigest!==m.digest) throw Error("Digest changed. Retest.");
        results.push(row);
      }
      if(creative) {
        setCards(blindCards(entries,results));
        notify("Rate the voices below. Settings unchanged.");
        return;
      }
      const table=tournamentRanking(entries,roles,results,allowed);
      appendReceipt({receiptType:"LocalAptitudeTournament",createdAt:Date.now(),results,
        authority:"BENCH_MEASUREMENT_ONLY",promotionAuthority:"NONE",routingMutation:false});
      setReport({key,table,results});
      notify("Finished "+tasks+" trials. Settings unchanged.");
    } catch(error) {
      if(active.current===ctl) {
        if(choice?.live){
          notify(signal.aborted?"Live turn stopped. No turn added.":"Live turn incomplete. Check local models, team eligibility and context size. Refresh preview before retrying.");
          return;
        }
        preview(null);
        if(!choice) setReport(null);
        notify(signal.aborted?"Stopped. No recommendations.":"Tournament stopped · "+String(error.message).slice(0,180));
      }
    } finally {
      if(active.current===ctl) { active.current=null;setBusy(false) }
    }
  }
  function checks(items,values,set) {
    return items.map(name=>h("label",{key:name,style:{display:"block",overflowWrap:"anywhere"}},
      h("input",{type:"checkbox",checked:values.includes(name),disabled:busy,
        onChange:e=>set(e.target.checked?items.filter(x=>x===name||values.includes(x)):values.filter(x=>x!==name))})," "+name+(set===choose?" · "+candidates.find(m=>m.name===name).digest.slice(0,12):"")));
  }
  const names=candidates.map(r=>r.name);
  return h("details",{id:"local-tournament",style:{fontSize:13,lineHeight:1.55,padding:10,overflowWrap:"anywhere"}},
    h("summary",{style:{cursor:"pointer",color:"var(--teal)"}},"Local aptitude tournament"),
    h("p",null,"Select at least two installed models. Each role has one format task and one checked answer. No automatic promotion."),
    h("details",null,h("summary",null,"PhiMadaPrime · WaveLab roster"),
      waveLabTags.map(tag=>h("div",{key:tag},tag+(names.includes(tag)?" · listed":" · unavailable in this scan"))),
      h("p",null,"Monday Local uses a separate pairing in PhiMadaPrime → ThinkTank. Testing its underlying model here does not test Monday’s persona or memory."),
      h("button",{disabled:busy,onClick:()=>choose(names.filter(n=>waveLabTags.includes(n)))},"Select listed WaveLab tags")),
    duplicate && h("p",{role:"alert"},"Duplicate model digest. Select only one tag per digest."),
    h("button",{disabled:busy,onClick:()=>choose(names)},"Select all local models"),
    h("button",{disabled:busy,onClick:()=>choose([])},"Clear selection"),
    h("div",{style:{maxHeight:175,overflow:"auto"}},names.length?checks(names,selected,choose):"Scan installed models first."),
    h("details",{id:"creative-test"},
      h("summary",null,"Personality and creative aptitude"),
      h("p",null,"Uses selected models across three scenes, independent of chambers. "+entries.length*3+
        " trials · "+entries.length*3*768+" maximum output tokens. Human ratings only. Replies may give away identity. Changing selection or starting another creative review clears ratings."),
      h("details",null,h("summary",null,"Preview creative prompts"),creativeScenes.map(([title,prompt])=>h("p",{key:title},title+" · "+prompt))),
      h("button",{disabled:busy||duplicate||entries.length<2,onClick:()=>run(false,true)},"Run blind creative review"),
      cards && h(CreativeReview,{cards,lock,busy,clear:()=>{clearCreative();notify("")}})),
    h("fieldset",null,h("legend",null,"Chambers"),checks(Object.keys(aptitudeQuestions),roles,setRoles)),
    h("details",null,h("summary",null,"Inspect fixed prompts"),roles.map(role=>h("p",{key:role},
      role+" · "+modelChallengerFixture(role).user+" / "+tournamentFixture(role).user))),
    h("p",null,entries.length+" models × "+roles.length+" roles × 2 = "+tasks+" trials · "+(tasks*768)+" output tokens maximum"),
    busy?h("button",{onClick:()=>active.current?.abort()},"Stop tournament"):
      h("button",{disabled:duplicate || entries.length<2 || !tasks,onClick:()=>run()},"Run tournament"),
    h("p",{role:"status"},message),
    h(EnsembleMemory,{memory}),
    h("details",{id:"ensemble-composer"},
      h("summary",null,"Adaptive Ensemble Composer"),
      h("p",null,"Run the tournament and lock blind ratings in either order with the same selection. Select all chambers for all four profiles. Preview rechecks local metadata only. No assignments or inference."),
      h("button",{disabled:busy||!ratings||report?.key!==key,onClick:()=>run(false,false,true)},"Preview ensembles"),
      plans && h(EnsemblePreview,{plans}),
      h(LiveWorkspace,{key,plans,busy,message,stop:()=>active.current?.abort(),
        send:choice=>run(false,false,true,choice)}),
      plans && plans.some(p=>p.count) && h("div",{id:"ensemble-rehearsal"},
        h("strong",null,"Ensemble Rehearsal"),
        h("p",null,"Choose a suggested pair for four local calls. Starting another run clears the review."),
        plans.flatMap(plan=>rehearsalOptions(plan).map(pair=>h("button",{key:JSON.stringify([plan.profile,pair]),disabled:busy,
          onClick:()=>run(false,false,true,{profile:plan.profile,pair})},"Rehearse "+plan.profile+" · "+pair.map(s=>s.name).join(" + ")+(pair===plan.explore?" · try next":"")))),
        sessionReview && h(RehearsalReview,{session:sessionReview,memory,clear:()=>{showReview(null);notify("")}}))),
    report && (!cards || ratings) && report.key===key && h("div",null,
      h("p",null,"Recommendations require both passes, explicit pool membership and Chamber Fitness eligibility. Mean latency is informational. Missing results are unranked."),
      report.table.map(r=>h("section",{key:r.role,style:{borderTop:"1px solid #567",paddingBlock:6}},
        h("strong",null,r.role+" · "+(r.pick||"No change")+" · "+r.reason),
        r.scores.map(s=>h("div",{key:s.model},s.model+" · "+(s.complete?s.passes+"/2 · "+s.ms+" ms":"Incomplete")+
          (s.eligible?"":" · ineligible"))))),
      h("button",{disabled:busy||!report.table.some(r=>r.pick),onClick:()=>run(true)},"Review team assignments"),
      h("button",{disabled:busy,onClick:()=>{
        const link=document.createElement("a");
        link.download="Vessie-tournament.json";
        link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,authority:"NONE",
          results:report.results,roles:report.table},null,2)],{type:"application/json"}));
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      }},"Export measurement JSON")));
}

// Navigation only. The explicit inventory check reads loopback metadata without changing the catalog.
const vessieRoutes=[
  ["Models","fabric","Model setup","Ollama URL, installed models and role configuration"],
  ["Models","local-aptitude","Compare two models","One chamber · two local trials"],
  ["Models","local-tournament","Technical tournament","Seven chambers and the WaveLab roster"],
  ["Models","creative-test","Creative review","Blind ratings for personality and creative work"],
  ["Teams","ensemble-composer","Team recommendations","Combine technical results and creative ratings"],
  ["Teams","ensemble-memory","Ensemble memory","Review saved rehearsals and team history"],
  ["Teams","live-ensemble","Live workspace","Draft, review and revise with a recommended pair"],
  ["Projects","living-projects","Saved projects","Resume, checkpoint or branch a conversation"],
  ["Projects","project-comparison","Compare and combine","Project Confluence · needs two saved versions"],
  ["Projects","project-map","Project lineage","Navigate ancestry · needs a saved version"],
  ["Projects","project-archive","Portable archives","Export or inspect saved versions for restore"],
  ["Garden","field","Musical field","CFD signals, PhiChord and PhiTrip"],
  ["Garden","garden","Wyld Station","Seeds, checkpoints, mutation and crossover"],
  ["Garden","family","Garden family tree","Compare relatives and explore ancestry"],
  ["Garden","evolution","Garden evolution","Inspect suggestions for new seeds"],
  ["Explore","systems","System map","Inspect the Classic constellation"],
  ["Explore","stream","PhiStream","Inspect the read-only stream view"],
  ["Explore","xi","XI Office","Preview the proposed branch directory"],
  ["Explore","quantum","Quantum Lab","Open the existing lab"],
  ["Explore","diagnostics","Runtime diagnostics","Inspect the current session"]
];
function focusVessieRoute(id){
  const target=document.getElementById(id);
  if(!target) return;
  for(let node=target;node;node=node.parentElement) if(node.tagName==="DETAILS") node.open=true;
  const control=target.querySelector(":scope > summary")||target;
  if(control===target) control.tabIndex=-1;
  control.focus({preventScroll:true});
  target.scrollIntoView({block:"start",behavior:"instant"});
}
function VessieCommand({base,onClose,navigate,settingsOpen}){
  const h=React.createElement;
  const dialog=React.useRef(null);
  const [query,search]=React.useState("");
  const [group,filter]=React.useState("All");
  const [status,report]=React.useState("");
  const [checking,wait]=React.useState(false);
  const [found,show]=React.useState(null);
  const [projects]=React.useState(readProjects);
  const [memoryRows]=React.useState(readEnsembleMemory);
  React.useEffect(()=>{
    const d=dialog.current;
    d.showModal();d.querySelector("input").focus();
    return ()=>d.close();
  },[]);
  const endpoint=base||"http://localhost:11434";
  let origin="";
  try{
    const u=new URL(endpoint);
    if(["localhost","127.0.0.1","[::1]"].includes(u.hostname) && ["http:","https:"].includes(u.protocol) &&
       !u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==="/") origin=u.origin;
  }catch{}
  async function check(){
    if(checking||!origin) return;
    wait(true);show(null);report("Checking installed model metadata…");
    try{
      const inventory=await localFitInventory(origin);
      if(!await inventory.unchanged()) throw Error();
      const distinct=new Set(inventory.rows.map(r=>r.digest)).size;
      show(inventory.rows);
      report(distinct+" distinct local completion models confirmed. "+(distinct>=2?
        "Next, open Model setup and scan installed models.":"Two distinct models are needed for comparisons."));
    }catch{report("Could not verify inventory. Check Ollama, the saved URL and browser permissions, then retry.")}
    finally{wait(false)}
  }
  const matches=vessieRoutes.filter(r=>(group==="All"||r[0]===group) &&
    query.trim().toLowerCase().split(/\s+/).every(term=>r.join(" ").toLowerCase().includes(term)));
  function go([category,id]){
    if((id==="quantum"||id==="diagnostics") && settingsOpen){
      report("Save your work and close Settings before opening this panel.");return;
    }
    if(["project-comparison","project-map"].includes(id) && (projects?.length||0)<(id==="project-map"?1:2))
      id="living-projects";
    dialog.current.close();
    navigate(category,id);
  }
  return h("dialog",{id:"vessie-command",ref:dialog,"aria-label":"Vessie Command",onClose,
    onKeyDown:e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();dialog.current.close()}}},
    h("style",null,`
      #vessie-command{box-sizing:border-box;width:min(860px,96vw);max-height:90dvh;margin:auto;padding:clamp(14px,3vw,28px);border:1px solid #527875;border-radius:18px;background:radial-gradient(ellipse at 100% 0%,#173a40,transparent 55%),#0a151d;color:#ebf6f1;font:14px/1.45 system-ui;overflow:auto;overscroll-behavior:contain}
      #vessie-command::backdrop{background:#02080dcc}
      #vessie-command :is(button,input){font:inherit;color:inherit;border:1px solid #36525d;background:#10232d;border-radius:9px;padding:8px 12px;min-height:40px}
      #vessie-command button{cursor:pointer;text-align:left}
      #vessie-command :is(button:hover,button[aria-pressed=true],button:focus-visible,input:focus-visible){background:#17413f;border-color:#73dec6;color:#bbffeb}
      #vessie-command .vc-row{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
      #vessie-command .vc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:8px;margin-top:14px}
      #vessie-command .vc-grid button{display:grid;gap:4px;align-content:start;padding:13px}
      #vessie-command small{display:block;color:#aac5cc;font:13px/1.45 system-ui;overflow-wrap:anywhere}
      #vessie-command .vc-test{border-left:3px solid #85e5cb;padding:10px 14px;background:#10282fc9;margin:16px 0}
      #vessie-command input{width:100%;box-sizing:border-box;margin-bottom:10px}
    `),
    h("div",{className:"vc-row"},h("strong",{style:{font:"26px Georgia",color:"#f6d79e",marginRight:"auto"}},"Φ Vessie Command"),
      h("button",{onClick:()=>dialog.current.close()},"Close")),
    h("small",null,(projects?.length??"Unavailable")+" saved versions · "+(memoryRows?.length??"Unavailable")+" saved rehearsals · Alt Shift V"),
    h("div",{className:"vc-test"},
      h("div",{className:"vc-row"},h("strong",null,"WaveLab check"),
        h("button",{onClick:check,disabled:checking||!origin},"Check local models"),
        h("button",{onClick:()=>go(vessieRoutes[0])},"Open setup")),
      h("small",null,origin?"Saved endpoint "+origin+" · Metadata only. No inference or assignment changes.":"Set a loopback Ollama URL in Model setup."),
      h("div",{role:"status"},status),
      found?.length>0&&h("details",null,h("summary",null,"Inspect "+found.length+" installed tags"),
        found.map(r=>h("small",{key:r.name},r.name+" · "+r.digest.slice(0,12))))),
    h("input",{type:"search","aria-label":"Search commands",placeholder:"Search models, projects, music, labs…",value:query,
      onChange:e=>{search(e.target.value);filter("All")},onKeyDown:e=>{if(e.key==="Enter"&&matches.length===1)go(matches[0])}}),
    h("div",{className:"vc-row"},["All",...new Set(vessieRoutes.map(r=>r[0]))].map(g=>
      h("button",{key:g,"aria-pressed":g===group,onClick:()=>{filter(g);search("")}},g))),
    h("div",{className:"vc-grid"},matches.map(route=>h("button",{key:route[1],onClick:()=>go(route)},
      h("strong",null,route[2]),h("small",null,route[3])))),
    !matches.length&&h("p",null,"No matching command. Choose All to reset."));
}

// Only retain controlled vocabulary. No payloads, event IDs or operator text.
const trace = [];
let sequence = 0;
const labels = new Map([
  ["dreamer.start","Dream started"], ["dreamer.discovery","Discovery"],
  ["dreamer.complete","Dream completed"], ["ledger.receipt_created","Receipt created"],
  ["ledger.verified","Ledger event"], ["model.selected","Model selected"],
  ["model.complete","Model completed"], ["model.failure","Model failure"],
  ["system.task_start","Task started"], ["system.task_complete","Task completed"],
  ["system.failure","System failure"], ["perception.field_created","Perception field"],
  ["ael.selftest","Audio diagnostic"]
]);
function observe(event) {
  const warning = event.priority === "critical" || /^(model|system)\.failure$/.test(event.type);
  const signal = {
    id: "local-" + (++sequence), source: "Classic Event Fabric",
    label: labels.get(event.type) || "Classic event", at: new Date().toISOString(),
    provenance: "OBSERVED", kind: warning ? "warning" : "event",
    intensity: warning ? 1 : event.priority === "high" ? .75 : .45
  };
  if (!validateSignal(signal)) return;
  trace.push(signal);
  if (trace.length > 72) trace.shift();
  field?.receive(signal);
}

let field;
function mountField(historical) {
  const stage = $("#stage"), canvas = $("canvas"), ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const demo = demoSignals().filter(validateSignal);
  let mode = "vortex", points, time = 0, frame, last, paused = reduced;
  let active, age = 0, sample = 0, frozen = [];
  $("#controls").innerHTML = `
    <label>Signal source<select id="source">
      <option value="live">Observed · Classic</option>
      <option value="demo">Simulated · CFD demo</option>
      <option value="review">Review · saved session events</option>
    </select></label>
    <details id="garden"><summary>Seed garden · PhiChord × PhiTrip</summary>
      <p id="lineage"></p>
      <button id="parent">Parent</button>
      <button data-child="1">+1</button> <button data-child="2">+2</button> <button data-child="3">+3</button>
      <button id="root">Root</button>
      <p id="harmony"></p><button id="export">Save PhiChord JSON</button>
      <p><small>Choose a child, then Music on. Returning to the same path recreates its score and colors. Export saves chords only.</small></p>
      <section id="wyld"></section>
    </details>
    <label>Geometry<select id="geometry"></select></label>
    <label>Zoom<input id="zoom" type="range" min="0.5" max="3" value="1" step=".05"></label>
    <button id="rings" aria-pressed="false">79 systems</button>
    <button id="step">Next signal</button> <button id="minimize">Observe while I work</button>
    <p><small>Ambient motion is procedural. Signal intensity controls the ripple. Up to 72 local events stay in memory until Close. No message content is kept.</small></p>`;
  const source = $("#source"), geometry = $("#geometry");
  if(historical) {
    source.add(new Option("Historical · unverified PhiStream","history"));
    source.value="history";
  }
  MODES.forEach(m=>geometry.add(new Option(m.label,m.id)));
  geometry.value = mode;
  stage.hidden = false;
  $("svg").style.display = "none";
  $("#legend").textContent = "CFD · Fuzzy Dots / Canvas 2D";
  const original = ["#78ebdc","#90c7ff","#d4a7ff","#ffc5a0","#f4e896","#aff3ab"];
  let palette=original, path="", branch=null;
  const updateStation=wyldStation($("#wyld"),
    ()=>({path,mode,zoom:Number($("#zoom").value)}),
    saved=>{
      geometry.value=saved.mode;
      $("#zoom").value=saved.zoom;
      visit(saved.path);
    },(voices,id,status)=>{
      if(paused) {status.textContent="Resume the field to listen.";return}
      voice.preview(voices,id,status);
    });
  function visit(next) {
    voice.silence();
    path=next;
    branch=path ? grow(path) : null;
    $("#lineage").textContent="369"+[...path].map(n=>" › "+n).join("");
    $("#harmony").textContent=branch ? branch.project.chords.map(PhiChord.label).join(" · ") : "Original D minor pentatonic";
    $("#export").disabled=$("#parent").disabled=$("#root").disabled=!branch;
    root.querySelectorAll("[data-child]").forEach(b=>b.disabled=path.length>=12);
    palette=branch ? tripColors(branch.style,branch.project.key/12) : original;
    time=0;
    age=2;
    geometry.onchange();
    updateStation();
  }
  root.querySelectorAll("[data-child]").forEach(b=>b.onclick=()=>visit(path+b.dataset.child));
  $("#parent").onclick=()=>visit(path.slice(0,-1));
  $("#root").onclick=()=>visit("");
  $("#export").onclick=()=>{
    const link=document.createElement("a");
    link.download="Garden-"+path+".json";
    link.href=URL.createObjectURL(new Blob([JSON.stringify(branch.project,null,2)],{type:"application/json"}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  function paint() {
    const gain = (active?.intensity || 0) * Math.max(0,1-age/2);
    const scale = 300 * Number($("#zoom").value);
    ctx.fillStyle = "#040d19";
    ctx.fillRect(0,0,640,640);
    for (const point of points) {
      const {x,y,z} = positionAt(point,time,mode);
      const radius = Math.hypot(x,y);
      const wave = gain*Math.exp(-60*(radius-age*.65)**2);
      const size = (1.1+point.brightness+z*.6+wave*3);
      ctx.fillStyle = wave>.15 ? (active.kind==="warning"?"#ff836d":"#fff5cb") : palette[point.hue];
      ctx.globalAlpha = Math.min(1,point.brightness*.82+wave);
      ctx.fillRect(320+x*scale,320+y*scale,size,size);
    }
    ctx.globalAlpha = 1;
    if ($("#rings").getAttribute("aria-pressed")==="true") {
      // Same seven families as the interactive Systems map, at a fixed scale.
      families().forEach((family,i)=>{
        const group=items.filter(item=>item.category===family);
        ctx.fillStyle=colors[i];
        group.forEach((item,j)=>{
          const angle=j*TAU/group.length+i*.45;
          const r=(46+i*24)*1.52;
          ctx.beginPath();
          ctx.arc(320+r*Math.cos(angle),320+r*Math.sin(angle),4,0,TAU);
          ctx.fill();
        });
      });
    }
  }
  function tick(now) {
    voice.advance();
    const dt = Math.min(.1,(now-last)/1000);
    if(dt>=1/30) {
      time+=dt;
      age+=dt;
      last=now;
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function motion() {
    cancelAnimationFrame(frame);
    $("#music").disabled=paused;
    if(paused) voice.silence("Resume to enable music");
    $("#pause").textContent = paused ? "Resume" : "Pause";
    last=performance.now();
    if (!paused) frame=requestAnimationFrame(tick);
  }
  function select(signal) {
    active=signal;
    age=.32;
    $("#details").replaceChildren();
    if(signal) {
      row(signal.provenance,signal.label);
      row(signal.source,signal.at);
      row(signal.kind,"Visual intensity "+signal.intensity);
    } else row("Waiting","Use Observe while I work to collect local events.");
    $("#badge").textContent = source.selectedOptions[0].textContent;
    paint();
  }
  function step(reset=false) {
    const list = source.value==="demo" ? demo : source.value==="history" ? historical : frozen;
    sample=reset ? 0 : (sample+1)%Math.max(1,list.length);
    $("#step").disabled = source.value==="live" || list.length<2;
    if(source.value!=="live") time=sample*.5;
    select(source.value==="live" ? trace.at(-1) : list[sample]);
  }
  const voice=musicalVoice(beat=>{
    if(source.value==="demo" && beat%4===0) {
      sample=Math.floor(beat/4)%demo.length;
      select(demo[sample]);
      return active;
    }
    if(beat===0 && source.value!=="live") return active;
  }, beat=>{
    if(!branch) return null;
    const i=Math.min(3,Math.floor(beat/16));
    const chord=branch.project.chords[i];
    palette=tripColors(branch.style,chord.root/12);
    return {label:PhiChord.label(chord),notes:branch.voices[i]};
  });
  source.onchange=()=>{
    voice.silence();
    frozen=source.value==="review" ? trace.slice() : [];
    step(true);
  };
  geometry.onchange=()=>{
    mode=geometry.value;
    points=makeField(1800,branch?.seed ?? 369,mode);
    paint();
  };
  $("#zoom").oninput=paint;
  $("#rings").onclick=event=>{
    const button=event.currentTarget;
    button.setAttribute("aria-pressed",button.getAttribute("aria-pressed")!=="true");
    paint();
  };
  $("#step").onclick=()=>{step();voice.queue(active)};
  $("#pause").onclick=()=>{
    paused=!paused;
    if(!paused && source.value==="live") select(trace.at(-1));
    motion();
  };
  $("#expand").onclick=()=>{
    $("#expand").textContent=dialog.classList.toggle("wide")?"Exit field":"Expand";
  };
  $("#minimize").onclick=()=>{background=true;dialog.close()};
  visit("");
  step(true);
  motion();
  return {
    receive(signal) {
      if(source.value==="live" && !paused) {select(signal);voice.queue(signal)}
    },
    stop() {
      voice.dispose();
      cancelAnimationFrame(frame);
      stage.hidden=true;
      ctx.clearRect(0,0,640,640);
      $("#badge").textContent="";
      $("svg").style.display="";
      dialog.classList.remove("wide");
      $("#expand").textContent="Expand";
      $("#pause").onclick=$("#expand").onclick=null;
    }
  };
}

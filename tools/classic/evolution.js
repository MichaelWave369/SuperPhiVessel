// Every candidate is a reproducible v1 Wyld operation. No state or randomness.
function gardenIdeas(nodes, parent, goal="balanced") {
  if(!nodes[parent]) return [];
  const path=nodes[parent].path, original=grow(path);
  const known=new Set(nodes.map(n=>n.path));
  const recipes=new Map();
  function add(next,op,parents) {
    if(!known.has(next) && !recipes.has(next))
      recipes.set(next,{path:next,op,parents});
  }
  add(mutatePath(path),"mutate",[parent]);
  if(path.length<12) for(const digit of "123") add(path+digit,"branch",[parent]);
  nodes.forEach((n,i)=>{
    if(path===n.path) return;
    let child;
    try {child=crossPath(path,n.path)} catch {return}
    add(child,"cross",[parent,i]);
  });
  const weights={balanced:[.4,.3,.3],familiar:[.8,.1,.1],explore:[.1,.35,.55]}[goal];
  const source=original.voices.map(notes=>new Set(notes.map(n=>n%12)));
  const results=[];
  for(const recipe of recipes.values()) {
    const seed=grow(recipe.path);
    let common=0, changed=0, distance=1;
    for(let i=0;i<4;i++) {
      for(const pitch of seed.voices[i]) if(source[i].has(pitch%12)) common++;
      if(PhiChord.label(seed.project.chords[i])!==PhiChord.label(original.project.chords[i])) changed++;
    }
    for(const other of known) {
      const length=Math.max(other.length,recipe.path.length);
      let different=0;
      for(let i=0;i<length;i++) if(other[i]!==recipe.path[i]) different++;
      distance=Math.min(distance,different/length);
    }
    const score=weights[0]*common/16+weights[1]*changed/4+weights[2]*distance;
    results.push({recipe,seed,common,changed,distance,score});
  }
  return results.sort((a,b)=>b.score-a.score || a.recipe.path.localeCompare(b.recipe.path));
}

function evolutionPanel(el, audition, commit) {
  el.innerHTML=`
    <summary>Garden Evolution</summary>
    <small>Choose a saved seed above. Explore up to three new paths without changing the field.</small>
    <label>Preference<select>
      <option value="balanced">Balanced</option>
      <option value="familiar">Keep shared tones</option>
      <option value="explore">Explore distant paths</option>
    </select></label>
    <p class="basis"></p><div class="ideas"></div><p role="status"></p>`;
  const goal=el.querySelector("select"), status=el.querySelector('[role="status"]');
  const cards=el.querySelector(".ideas");
  let nodes=[], parent=-1;
  function render() {
    cards.replaceChildren();
    status.textContent="";
    const basis=el.querySelector(".basis");
    if(!nodes[parent]) {basis.textContent="Save a checkpoint to begin.";return}
    if(!el.open) return;
    const ideas=gardenIdeas(nodes,parent,goal.value);
    basis.textContent="From #"+(parent+1)+" · "+nodes[parent].path+" · "+ideas.length+" new paths";
    if(!ideas.length) status.textContent="No new paths here. Try a different checkpoint.";
    for(const {recipe,seed,common,changed,distance,score} of ideas.slice(0,3)) {
      const card=document.createElement("section");
      const title=document.createElement("b"), stats=document.createElement("p");
      title.textContent=recipe.path+" · "+recipe.op+" "+recipe.parents.map(i=>"#"+(i+1)).join(" × ");
      stats.textContent="Preference "+Math.round(score*100)+"/100 · "+common+"/16 shared tones · "+
        changed+"/4 chords changed · "+Math.round(distance*100)+"% nearest path difference";
      const strip=document.createElement("div");
      strip.className="swatches";
      for(const color of tripColors(seed.style,seed.project.key/12)) {
        const swatch=document.createElement("span");
        swatch.style.backgroundColor=color;
        strip.append(swatch);
      }
      const hear=document.createElement("button"), save=document.createElement("button");
      hear.textContent="Listen";
      hear.onclick=()=>audition(seed.voices,"idea "+recipe.path,status);
      save.textContent="Save & recall "+recipe.path;
      save.disabled=nodes.length>=WYLD_LIMIT;
      save.onclick=()=>{
        if(!card.isConnected) return;
        try {commit(recipe)} catch(e) {status.textContent="Save failed. "+e.message}
      };
      card.append(title,strip,seed.project.chords.map(PhiChord.label).join(" · "),stats,hear," ",save);
      cards.append(card);
    }
    if(nodes.length>=WYLD_LIMIT) status.textContent="Garden full. Back up before clearing.";
  }
  goal.onchange=render;
  el.ontoggle=render;
  return (records,id)=>{nodes=records;parent=id;render()};
}

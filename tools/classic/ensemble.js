// Technical results are admission requirements. Human ratings rank eligible pairs.
const ensembleProfiles={
  Music:[["synthesis","Creative collaboration"],["translator","Conversational timing"]],
  Research:[["lensPrimary","Independent reasoning"],["lensChallenger","Drift resistance"]],
  Coding:[["builder","Technical competence"],["ledger","Independent reasoning"]],
  Conversation:[["utility","Emotional intelligence"],["synthesis","Personality consistency"]]
};

function composeEnsembles(entries,technical,ratings) {
  function candidates([role,cue]) {
    const chamber=technical.find(t=>t.role===role);
    if(!chamber) return [];
    return entries.flatMap(({name,digest})=>{
      const score=chamber.scores.find(s=>s.model===name);
      const human=ratings.find(r=>r.model===name && r.digest===digest);
      if(!digest || !score?.eligible || !score.complete || score.passes!==2 ||
         !Number.isFinite(human?.total) || human.dimensions.length!==9 ||
         !human.dimensions.every(d=>d.status==="COMPLETED" && Number.isInteger(d.rating) &&
           d.rating>=0 && d.rating<=4)) return [];
      const focus=human.dimensions.find(d=>d.name===cue);
      if(!focus) return [];
      return [{name,digest,role,cue,rating:focus.rating,total:human.total,
        fit:(75*focus.rating+human.total)/4}];
    });
  }
  return Object.entries(ensembleProfiles).map(([profile,seats])=>{
    const [leads,partners]=seats.map(candidates);
    let best=-1,count=0;
    const pairs=[];
    for(const lead of leads) for(const partner of partners) {
      if(lead.digest===partner.digest || lead.name===partner.name) continue;
      const value=(lead.fit+partner.fit)/2;
      if(value<best) continue;
      if(value>best) {best=value;count=0;pairs.length=0}
      count++;
      if(pairs.length<3) pairs.push([lead,partner]);
    }
    const missing=seats.filter((_,i)=>![leads,partners][i].length).map(([role])=>role);
    return {profile,seats,pairs,count,best:count?best:null,
      reason:count?"":missing.length?"No qualifying evidence for "+missing.join(", "):
        "A second qualified model with a different digest is needed."};
  });
}

function EnsemblePreview({plans}) {
  const h=React.createElement;
  return h("div",{id:"ensemble-preview"},
    h("p",null,"Snapshot only. Each seat requires 2/2 technical passes and current eligibility. Fit uses 75% focal rating and 25% overall creative score. Both seats count equally. This estimates preference, not tested teamwork."),
    plans.map(({profile,seats,pairs,count,best,reason})=>h("article",{key:profile,style:{paddingBlock:8}},
      h("strong",null,profile+" · "+seats.map(s=>s[0]).join(" + ")),
      h("div",null,reason || best.toFixed(2)+"/100 · "+(count===1?"Suggested pair":count+" tied pairs · showing "+pairs.length)),
      pairs.map((pair,i)=>h("div",{key:i,style:{borderLeft:"2px solid var(--teal)",paddingLeft:8,marginBlock:6}},
        pair.map(s=>h("div",{key:s.role},s.role+" → "+s.name+" · "+s.digest.slice(0,12)+
          " · "+s.cue+" "+s.rating+"/4 · overall "+s.total+"/100")))))));
}

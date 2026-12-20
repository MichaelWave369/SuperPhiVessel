// Technical results are admission requirements. Human ratings rank eligible pairs.
const ensembleProfiles={
  Music:[["synthesis","Creative collaboration"],["translator","Conversational timing"]],
  Research:[["lensPrimary","Independent reasoning"],["lensChallenger","Drift resistance"]],
  Coding:[["builder","Technical competence"],["ledger","Independent reasoning"]],
  Conversation:[["utility","Emotional intelligence"],["synthesis","Personality consistency"]]
};

function pairEvidence(profile,pair,history) {
  const seats=pair.map(({name,digest,role})=>({model:name,digest,role}));
  const group=history?.get(JSON.stringify([profile,seats]));
  const n=group?.runs.length||0;
  const base=(pair[0].fit+pair[1].fit)/2;
  // Four neutral trials temper small samples. A perfect delta is four points.
  const adjustment=n<3?0:2.5*group.sum/(n+4);
  const level=!history?"History unavailable":!n?"Untested":n<3?"Early":n<8?"Limited":"Repeated";
  return {base,adjustment,rank:Number((base+adjustment).toFixed(4)),level,n,
    mean:n?group.sum/n:null,wins:group?.wins||0,ties:group?.ties||0,losses:group?.losses||0};
}
function rehearsalOptions(plan) {
  return plan.explore?[...plan.pairs,plan.explore]:plan.pairs;
}
function composeEnsembles(entries,technical,ratings,rows=[]) {
  const history=rows===null?null:new Map((rows.length?ensembleHistory(rows):[]).map(g=>[g.key,g]));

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
    let best=-Infinity,count=0;
    const pairs=[],untested=[];
    for(const lead of leads) for(const partner of partners) {
      if(lead.digest===partner.digest || lead.name===partner.name) continue;
      const pair=[lead,partner];
      const {rank,base,n}=pairEvidence(profile,pair,history);
      if(history && !n) {
        untested.push({pair,base});
        untested.sort((a,b)=>b.base-a.base);
        if(untested.length>4) untested.pop();
      }
      if(rank<best) continue;
      if(rank>best) {best=rank;count=0;pairs.length=0}
      count++;
      if(pairs.length<3) pairs.push(pair);
    }
    const explore=untested.find(item=>!pairs.includes(item.pair))?.pair;
    const evidence=pairs.map(pair=>pairEvidence(profile,pair,history));
    const missing=seats.filter((_,i)=>![leads,partners][i].length).map(([role])=>role);
    return {profile,seats,pairs,count,evidence,explore,best:count?best:null,
      reason:count?"":missing.length?"No qualifying evidence for "+missing.join(", "):
        "A second qualified model with a different digest is needed."};
  });
}

function EnsemblePreview({plans}) {
  const h=React.createElement;
  return h("div",{id:"ensemble-preview"},
    h("p",null,"Adaptive team recommendations · Each seat needs 2/2 passes and current eligibility. Base fit averages both seats (75% focal rating, 25% overall). After three matching trials, saved preferences can shift rank by up to 10 points."),
    h("p",null,"Confidence labels describe sample size only. Early 1–2, limited 3–7, repeated 8+. A saved preference is specific to one task and lead order."),
    plans.map(({profile,seats,pairs,count,best,reason,evidence,explore})=>h("article",{key:profile,style:{paddingBlock:8}},
      h("strong",null,profile+" · "+seats.map(s=>s[0]).join(" + ")),
      h("div",null,reason || "Rank "+best.toFixed(2)+" · "+(count===1?"Suggested pair":count+" tied pairs · showing "+pairs.length)),
      pairs.map((pair,i)=>{
        const e=evidence[i];
        return h("div",{key:i,style:{borderLeft:"2px solid var(--teal)",paddingLeft:8,marginBlock:6}},
          pair.map(s=>h("div",{key:s.role},s.role+" → "+s.name+" · "+s.digest.slice(0,12)+
            " · "+s.cue+" "+s.rating+"/4 · overall "+s.total+"/100")),
          h("div",null,"Base "+e.base.toFixed(2)+"/100 · history "+(e.adjustment>0?"+":"")+e.adjustment.toFixed(2)),
          h("div",null,e.level+(e.n?" · "+e.n+" saved · W/T/L "+e.wins+"/"+e.ties+"/"+e.losses+
            " · mean change "+e.mean.toFixed(2):"")));
      }),
      explore && h("p",null,"Try next · untested · "+explore.map(s=>s.name).join(" → ")+
        " · base "+((explore[0].fit+explore[1].fit)/2).toFixed(2)+"/100"))));
}

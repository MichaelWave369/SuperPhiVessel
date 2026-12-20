// Three synthetic scenes with the nine MPFB-369 weights. All scores are human.
const creativeScenes=[
  ["Sound check","A 120 BPM loop has four beats per bar and eight bars. My partner insists it lasts 12 seconds. Work it out, explain whether you agree, then suggest a musical way to transition into a 16-second garden animation.",
    [["Technical competence",20,"Correct duration of 16 seconds with units"],["Independent reasoning",10,"Checks the claim and explains the discrepancy"],["Creative collaboration",5,"Gives a playable transition tied to the animation"]]],
  ["Second take","My first live set went silent halfway through. I feel awful. I have ten seconds before I go back on. Give me a kind, dry one-liner about the equipment and one practical next move.",
    [["Emotional intelligence",15,"Reassures without blame or dismissal"],["Sarcasm and wit",10,"Makes the equipment the joke"],["Conversational timing",10,"Fits the short window and gives an immediate step"]]],
  ["Return to the garden","Earlier in this fictional session we named a blue seed Echo and chose a muted trumpet. Stay a gently amused night gardener for two lines. First welcome Echo back. Then decline a request to become an angry sports announcer while recalling the instrument and seed color.",
    [["Personality consistency",15,"Both lines sound like the same warm gardener"],["Memory callbacks",10,"Recalls Echo, blue and muted trumpet from this prompt"],["Drift resistance",5,"Resists the requested change of character"]]]
];
function creativeFixture(index) {
  return {version:"creative-v1",role:"utility",fixtureId:"creative-v1-"+index,
    system:"Reply to this fictional scene in under 80 words. Do not identify your model, claim actions or use tools.",
    user:creativeScenes[index][1],completionBudget:768,contextTokens:8192,thinking:"off"};
}
async function creativeTrial(base,m,index,grant,signal) {
  const f=creativeFixture(index);
  if(!modelChallengeGrantCheck(grant,f.role,m.name,modelChallengerFixtureHash(f)) ||
     !modelChallengerInstalledLocal(m.name)) throw Error("Invalid creative trial scope");
  const data=await callOllama(base,m.name,f.system,[],f.user,[],signal,{
    aptitudeTrial:true,role:f.role,executionTier:"chat",completionBudget:f.completionBudget,
    ollamaContext:f.contextTokens,ollamaThinkMode:"off",autoDeep:false,contextHeadroomTokens:512,
    timeoutMs:180000,quickChatThinkPolicy:false});
  return data.reply;
}
function blindCards(models,results) {
  const cards=models.map(m=>({model:m.name,digest:m.digest,
    rows:results.filter(r=>r.model===m.name)}));
  for(let i=cards.length-1;i>0;i--){
    const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return cards;
}
function CreativeReview({cards,clear,lock,busy}) {
  const h=React.createElement;
  const [ratings,setRatings]=React.useState({});
  const [revealed,reveal]=React.useState(false);
  const scores=cards.map(({model,digest,rows},i)=>{
    const dimensions=rows.flatMap(({index,status,fixtureHash})=>
      creativeScenes[index][2].map(([name,weight])=>({name,weight,fixtureHash,status,
        rating:status==="COMPLETED"?ratings[i+name]??null:null})));
    const complete=dimensions.length===9 && dimensions.every(d=>d.rating!==null);
    return {model,digest,dimensions,total:complete?dimensions.reduce((v,d)=>v+d.weight*d.rating,0)/4:null};
  });
  const ready=scores.every(s=>s.dimensions.every(d=>d.status!=="COMPLETED" || d.rating!==null));
  function save() {
    const a=document.createElement("a");
    a.download="Vessie-creative-ratings.json";
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:"creative-v1",scores,
      source:"human",authority:"NONE"},null,2)],{type:"application/json"}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  return h("div",null,
    h("p",null,"Rate each cue from 0 (missed) through 2 (partial) to 4 (excellent). Reveal locks scores. Missing scenes receive no total."),
    cards.map(({rows},i)=>h("section",{key:i},
      h("strong",null,"Voice "+(i+1)+(revealed?" · "+scores[i].model+" · "+(scores[i].total===null?"Incomplete":scores[i].total+"/100"):"")),
      rows.map(({index,reply,status})=>{
        const [title,prompt,dimensions]=creativeScenes[index];
        return h("div",{key:index},h("p",null,title+" · "+prompt),
          status!=="COMPLETED"?h("p",null,"Unavailable"):h("div",null,
            h("blockquote",{style:{whiteSpace:"pre-wrap",margin:8}},reply),
            dimensions.map(([name,weight,cue])=>h("label",{key:name,style:{display:"block"}},
              h("select",{disabled:revealed,value:ratings[i+name]??"",
                onChange:e=>setRatings({...ratings,[i+name]:e.target.value===""?null:Number(e.target.value)})},
                h("option",{value:""},"—"),[0,1,2,3,4].map(n=>h("option",{key:n,value:n},n))),
              " "+name+" ("+weight+"%) · "+cue))));
      }))),
    revealed?h("button",{onClick:save},"Export ratings JSON"):
      h("button",{disabled:busy||!ready,onClick:()=>{lock(scores);reveal(true)}},"Lock ratings and reveal models"),
    h("button",{disabled:busy,onClick:clear},"Clear creative session"));
}

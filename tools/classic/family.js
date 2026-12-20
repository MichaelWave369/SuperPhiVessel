// Parent indices have already passed readGarden's earlier-record check.
function familyIndex(nodes) {
  const family=[];
  nodes.forEach(({parents},id)=>{
    const depth=parents.length ? 1+Math.max(...parents.map(p=>family[p].depth)) : 0;
    family.push({depth,children:[],siblings:new Set()});
    for(const p of parents) {
      for(const other of family[p].children) {
        family[id].siblings.add(other);
        family[other].siblings.add(id);
      }
      family[p].children.push(id);
    }
  });
  return family;
}

function familyTree(panel, recall, audition) {
  panel.innerHTML=`
    <summary>Garden family tree</summary>
    <small>Browse saved generations. Pin one seed, then select another to compare.</small>
    <div id="grove" aria-label="Saved generations"></div>
    <div id="pedigree"></div>
    <div id="relatives"></div>
    <button id="pinSeed">Pin for comparison</button>
    <div id="scores"></div>
    <small id="difference"></small>
    <p role="status" id="auditionStatus"></p>`;
  const find=id=>panel.querySelector("#"+id);
  let nodes=[], family=[], selected=0, pinned=null;
  const pin=find("pinSeed");
  function button(name,action) {
    const el=document.createElement("button");
    el.textContent=name;
    el.onclick=action;
    return el;
  }
  function drawFamily(id) {
    const view=find("pedigree");
    view.replaceChildren();
    const parents=nodes[id].parents, children=family[id].children;
    const width=Math.max(210,Math.max(parents.length,children.length)*76);
    const chart=document.createElement("div");
    chart.style.width=width+"px";
    view.append(chart);
    const ns="http://www.w3.org/2000/svg";
    const edges=document.createElementNS(ns,"svg");
    edges.setAttribute("aria-hidden","true");
    edges.setAttribute("viewBox","0 0 "+width+" 156");
    chart.append(edges);
    function place(i,x,y) {
      const node=button("#"+(i+1),()=>choose(i,true));
      node.style.left=x+"px";
      node.style.top=y+"px";
      node.title=nodes[i].op+" · "+nodes[i].path;
      node.setAttribute("aria-label",(y===78?"Selected":y<78?"Parent":"Child")+" #"+(i+1));
      node.setAttribute("aria-pressed",String(i===id));
      chart.append(node);
    }
    function tier(ids,y) {
      ids.forEach((i,k)=>{
        const x=width/2+(k-(ids.length-1)/2)*76;
        const edge=document.createElementNS(ns,"path");
        const mid=(78+y)/2;
        edge.setAttribute("d","M"+width/2+" 78 V"+mid+" H"+x+" V"+y);
        edge.setAttribute("stroke",y<78?"#f9c777":"#70e6c7");
        edge.setAttribute("fill","none");
        edges.append(edge);
        place(i,x,y);
      });
    }
    tier(parents,20);
    place(id,width/2,78);
    tier(children,136);
    view.scrollLeft=(width-view.clientWidth)/2;
  }
  panel.ontoggle=()=>{if(panel.open && nodes.length) drawFamily(selected)};
  function choose(id,scroll=false) {
    selected=id;
    drawFamily(id);
    const n=nodes[id], links=family[id];
    const relatives=find("relatives"), scores=find("scores");
    relatives.replaceChildren();
    scores.replaceChildren();
    find("difference").textContent="";
    pin.textContent=pinned===null?"Pin for comparison":"Unpin #"+(pinned+1);
    for(const el of find("grove").querySelectorAll("button")) {
      const i=Number(el.dataset.seed);
      el.setAttribute("aria-pressed",String(i===id));
      el.classList.toggle("pinned",i===pinned);
      if(scroll && i===id && panel.open) el.scrollIntoView({block:"nearest",inline:"nearest"});
    }
    function row(title,ids) {
      const line=document.createElement("div");
      line.append(title+" ");
      if(!ids.length) line.append("—");
      ids.forEach(i=>line.append(button("#"+(i+1),()=>choose(i,true))));
      relatives.append(line);
    }
    row("Parents ↑",n.parents);
    row("Siblings ↔",[...links.siblings]);
    row("Children ↓",links.children);
    const pair=pinned!==null && pinned!==id;
    const projects=[];
    for(const i of pair?[pinned,id]:[id]) {
      const saved=nodes[i], seed=grow(saved.path);
      const chords=seed.project.chords.map(PhiChord.label);
      projects.push(chords);
      const card=document.createElement("section");
      const heading=document.createElement("b");
      heading.textContent="#"+(i+1)+" · "+saved.path+" · "+saved.op;
      const strip=document.createElement("div");
      strip.className="swatches";
      for(const color of tripColors(seed.style,seed.project.key/12)) {
        const swatch=document.createElement("span");
        swatch.style.backgroundColor=color;
        strip.append(swatch);
      }
      const caption=document.createElement("p");
      caption.textContent=saved.mode+" · "+saved.zoom+"×";
      card.append(heading,strip,chords.join(" · "),caption,
        button("Listen #"+(i+1),()=>audition(seed.voices,i+1,find("auditionStatus"))),
        button("Recall #"+(i+1),()=>recall(i)));
      scores.append(card);
    }
    if(pair) {
      const changed=projects[0].flatMap((c,i)=>c===projects[1][i]?[]:[i+1]);
      const shared=n.parents.filter(i=>nodes[pinned].parents.includes(i));
      find("difference").textContent=(shared.length?"Shared parents "+shared.map(i=>"#"+(i+1)).join(", ")+". ":"")+
        (changed.length?"Changed chord positions "+changed.join(", "):"Same chord progression");
    }
  }
  pin.onclick=()=>{pinned=pinned===null?selected:null;choose(selected)};
  function rebuild(records) {
    nodes=records;
    family=familyIndex(nodes);
    panel.hidden=!nodes.length;
    if(!nodes.length) {pinned=null;selected=0}
    const grove=find("grove");
    grove.replaceChildren();
    const rows=[];
    family.forEach(({depth},i)=>{
      if(!rows[depth]) {
        const row=document.createElement("div");
        row.append("G"+depth+" ");
        rows[depth]=row;
      }
      const el=button("#"+(i+1),()=>choose(i));
      el.dataset.seed=i;
      el.title=nodes[i].path+" · "+nodes[i].op;
      rows[depth].append(el);
    });
    grove.append(...rows);
    if(nodes.length) choose(selected);
    else {
      find("pedigree").replaceChildren();
      find("scores").replaceChildren();
      find("relatives").replaceChildren();
    }
  }
  return {rebuild,choose};
}

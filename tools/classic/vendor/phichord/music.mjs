export const NOTES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
export const QUALITIES={maj:[0,4,7],min:[0,3,7],dim:[0,3,6],aug:[0,4,8],sus2:[0,2,7],sus4:[0,5,7],maj7:[0,4,7,11],m7:[0,3,7,10],7:[0,4,7,10],m7b5:[0,3,6,10],dim7:[0,3,6,9],maj9:[0,4,7,11,14],m9:[0,3,7,10,14],9:[0,4,7,10,14],6:[0,4,7,9],m6:[0,3,7,9],13:[0,4,7,10,14,21],add9:[0,4,7,14]};
export const STYLES=['Deep House','Ambient','Jazz','Funk','Trance','Hip-Hop','Techno','Cinematic'];
export const TRACKS=[{id:'keys',name:'Electric keys',level:.65,color:'#49d9ae'},{id:'bass',name:'Bass',level:.55,color:'#a18bf9'},{id:'pad',name:'Atmospheric pad',level:.36,color:'#58bdfa'},{id:'drums',name:'Drums',level:.57,color:'#f9bb69'},{id:'arp',name:'Arpeggiator',level:.30,color:'#ef8abd'},{id:'melody',name:'Melody',level:.30,color:'#e1df85'}];
export const label=c=>NOTES[c.root]+({maj:'',min:'m'}[c.quality]??c.quality);
export const chord=(root,quality='maj',beats=4,inversion=0)=>({root,quality,beats,inversion});
export const presets={
 'Night drive':[chord(0,'m9'),chord(8,'maj7'),chord(3,'maj7'),chord(10,'13')],
 'Soul lounge':[chord(2,'m7'),chord(7,'7'),chord(0,'maj9'),chord(9,'m7')],
 'Euphoric':[chord(9,'min'),chord(5),chord(0),chord(7)],
 'Suspended space':[chord(0,'sus2'),chord(5,'maj9',8),chord(7,'sus4'),chord(3,'maj7')],
 'Midnight blues':[chord(0,'7'),chord(5,'7'),chord(0,'7'),chord(7,'7')]
};
export function fresh(){return {version:1,title:'Untitled Session',bpm:124,key:0,mode:'minor',style:'Deep House',meter:4,swing:0,humanize:0,volume:.7,voiceLead:true,loop:true, chords:presets['Night drive'].map(c=>({...c})), tracks:TRACKS.map(t=>({id:t.id,level:t.level,enabled:t.id!=='melody'}))};}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const bounded=(v,lo,hi,fallback)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,lo,hi):fallback;
export function validate(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.chords)||!raw.chords.length||raw.chords.length>64)throw new Error('Invalid or unsupported PhiChord project');
 const p=fresh();
 return {...p,title:typeof raw.title==='string'?raw.title.slice(0,120):p.title,bpm:Math.round(bounded(raw.bpm,40,240,p.bpm)),key:Math.round(bounded(raw.key,0,11,0)),mode:raw.mode==='major'?'major':'minor',style:STYLES.includes(raw.style)?raw.style:p.style,meter:[3,4,5,6,7].includes(raw.meter)?raw.meter:4,swing:bounded(raw.swing,0,.45,0),humanize:bounded(raw.humanize,0,1,0),volume:bounded(raw.volume,0,1,.7),voiceLead:raw.voiceLead!==false,loop:raw.loop!==false,
 chords:raw.chords.map(c=>{if(!c||!Number.isInteger(c.root)||c.root<0||c.root>11||!Object.hasOwn(QUALITIES,c.quality)||!Number.isFinite(c.beats)||c.beats<.5||c.beats>16)throw new Error('Invalid chord');return chord(c.root,c.quality,Math.round(c.beats*2)/2,Math.round(bounded(c.inversion,0,QUALITIES[c.quality].length-1,0)));}),
 tracks:p.tracks.map(t=>{const found=Array.isArray(raw.tracks)?raw.tracks.find(x=>x?.id===t.id):null;return {...t,level:bounded(found?.level,0,1,t.level),enabled:typeof found?.enabled==='boolean'?found.enabled:t.enabled};})};
}
export function voicing(c,previous=null){const notes=QUALITIES[c.quality].map(i=>48+c.root+i);for(let i=0;i<c.inversion;i++)notes.push(notes.shift()+12);notes.sort((a,b)=>a-b);
 if(!previous)return notes;
 const candidates=[-12,0,12].map(o=>notes.map(n=>n+o)).filter(ns=>ns[0]>=36&&ns.at(-1)<=84);
 const score=ns=>ns.reduce((s,n,i)=>s+Math.abs(n-previous[Math.min(i,previous.length-1)]),0);
 return candidates.sort((a,b)=>score(a)-score(b))[0]||notes;
}
export function diatonic(key,mode){const roots=mode==='major'?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10];const types=mode==='major'?['maj','min','min','maj','maj','min','dim']:['min','dim','maj','min','min','maj','maj'];return roots.map((r,i)=>chord((r+key)%12,types[i]));}
export const totalBeats=p=>p.chords.reduce((s,c)=>s+c.beats,0);
export function transform(p,type){const cs=p.chords;if(type==='mirror')return [...cs].reverse().map(c=>({...c}));if(type==='transpose')return cs.map(c=>({...c,root:(c.root+1)%12}));if(type==='recursive')return [...cs,...cs.slice().reverse()].slice(0,64).map(c=>({...c}));if(type==='mutate'){const scale=diatonic(p.key,p.mode);return cs.map((c,i)=>i%2?{...c, ...scale[(i*2+2)%7],beats:c.beats}: {...c});}return cs;}
const noise=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n);};
export function arrange(p){
 const events=[];let start=0,prev=null;
 const emit=(track,beat,duration,note,velocity)=>{const t=p.tracks.find(t=>t.id===track);if(!t?.enabled||t.level===0)return;const index=events.length;const offset=(Math.round(beat*2)%2===1?p.swing:0)*.5+(noise(index)-.5)*p.humanize*.06;const at=Math.max(0,beat+offset);const end=totalBeats(p);if(at>=end)return;events.push({track,beat:at,duration:Math.min(duration,end-at),note,velocity:clamp(velocity*(1+(noise(index+200)-.5)*p.humanize*.25),0,1)*t.level});};
 const style=p.style;const ambient=['Ambient','Cinematic'].includes(style);const four=['Deep House','Techno','Trance'].includes(style);
 for(const c of p.chords){const ns=voicing(c,p.voiceLead?prev:null);prev=ns;
 const step=ambient?c.beats:({Jazz:2,Funk:.75,Trance:.5,'Hip-Hop':2,Techno:.5,'Deep House':1}[style]??1);
 for(let b=0;b<c.beats;b+=step)for(const n of ns)emit('keys',start+b,Math.min(c.beats-b,ambient?step:step*.65),n,.55);
 for(const n of ns)emit('pad',start,c.beats,n+12,.38);
 for(let b=0;b<c.beats;b+=ambient?c.beats:four?.5:1){const root=36+c.root;emit('bass',start+b,Math.min(c.beats-b,ambient?c.beats:.4),root+(style==='Trance'&&b%1===.5?12:style==='Funk'&&b%2===1?7:b%2===1&&!four?7:0),.8);}
 for(let b=0;b<c.beats;b+=.5){emit('arp',start+b,.35,ns[Math.floor(b*2)%ns.length]+12,.5);if(b%1===0)emit('melody',start+b,.7,ns[(Math.floor(b)+1)%ns.length]+12,.56);}
 start+=c.beats;
 }
 for(let b=0;b<start;b+=.5){const within=b%p.meter;if(four?within%1===0:within===0||(!ambient&&within===2))emit('drums',b,.22,36,.9);if(!ambient&&(within===1||within===3))emit('drums',b,.16,38,.7);if(style==='Cinematic'&&within===0)emit('drums',b,.16,38,.25);if(!ambient&&(style!=='Jazz'||within%1===.5))emit('drums',b,.08,42,within%1===.5?.52:.26);}
 return events.sort((a,b)=>a.beat-b.beat);
}

// Translate PhiTrip's trip.frag.hlsl palette function to six Canvas swatches.
function tripColors(style, hue) {
  const ramps = [
    null, [[.02,.12,.28],[.22,.98,.91]], [[.19,.012,.06],[1,.68,.19]],
    [[.10,.04,.31],[.97,.29,.97]], [[.015,.15,.20],[.71,.99,.25]]
  ];
  return Array.from({length:6}, (_,i)=>{
    const angle=TAU*(i/6+hue), wave=.5+.5*Math.cos(angle);
    const channels=[0,.31,.63].map((phase,k)=>{
      if(style===0) return .52+.48*Math.cos(angle+phase*TAU);
      if(style===5) return .10+.88*wave;
      const [a,b]=ramps[style];
      return a[k]+(b[k]-a[k])*wave;
    });
    return "rgb("+channels.map(x=>Math.round(x*255)).join(",")+")";
  });
}

// A path is the complete recipe. Only the current path is materialized.
function grow(path) {
  let seed=369, key=2, degree=0, style=0;
  const progression=[0,5,2,6];
  for(const [i,digit] of [...path].entries()) {
    const branch=Number(digit);
    seed=seed*3+branch-1;
    key=(key+[5,7,10][branch-1])%12;
    degree=(degree+branch)%7;
    progression[i%4]=degree;
    style=(style+branch)%6;
  }
  const scale=PhiChord.diatonic(key,"minor");
  const chords=progression.map((d,i)=>{
    const c=scale[d];
    const quality={maj:"maj7",min:"m7",dim:"m7b5"}[c.quality];
    return PhiChord.chord(c.root,quality,i===3?6:4);
  });
  const project=PhiChord.validate({...PhiChord.fresh(),title:"Garden "+(path||"Root"),
    key,mode:"minor",bpm:120,style:"Ambient",chords});
  const voices=[];
  for(const c of project.chords) voices.push(PhiChord.voicing(c,voices.at(-1)));
  return {seed,style,project,voices};
}

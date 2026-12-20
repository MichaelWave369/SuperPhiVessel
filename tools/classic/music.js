// A local, disposable instrument. The Classic audio policy is read-only here.
function fieldVolume() {
  const s = window.PhiAEL?.settings();
  if (!s?.enabled || s.muted || s.theme==="silent" || s.mode!=="normal") return 0;
  const volume = s.masterVolume * s.categories?.ambient;
  return Number.isFinite(volume) ? Math.min(1,Math.max(0,volume)) : 0;
}

function musicalVoice(onBeat, harmony) {
  const button = $("#music"), status = $("#score");
  const pitches = [0,3,5,7,10,12,15,17,19];
  const names = ["D4","F4","G4","A4","C5","D5","F5","G5","A5"];
  const orbit = [0,1];
  while (orbit.length<24) orbit.push((orbit.at(-1)+orbit.at(-2))%9);
  let context, start, lastBeat, pending;
  let previewStatus;
  function silence(message="Music off") {
    if(previewStatus) previewStatus.textContent="";
    previewStatus=null;
    const old = context;
    context = pending = null;
    if (old && old.state!=="closed") old.close().catch(()=>{});
    button.textContent="Music on";
    button.setAttribute("aria-pressed","false");
    status.textContent=message;
  }
  function policy() {
    if (document.hidden || !fieldVolume()) silence();
  }
  function play(tones,now,level,duration=.22) {
    let osc;
    for(const frequency of tones) {
      osc=context.createOscillator();
      const gain=context.createGain(), node=osc;
      osc.frequency.value=frequency;
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(level/tones.length,now+.009);
      gain.gain.exponentialRampToValueAtTime(.00001,now+duration-.01);
      osc.connect(gain).connect(context.destination);
      osc.onended=()=>{node.disconnect();gain.disconnect()};
      osc.start(now);
      osc.stop(now+duration);
    }
    return osc;
  }
  async function preview(voices,id,feedback) {
    silence();
    const volume=fieldVolume();
    if(!volume) {
      feedback.textContent="Enable Classic SFX in normal mode with ambient volume above zero.";
      return;
    }
    let audio;
    try {
      audio=new AudioContext();
      context=audio;
      start=NaN;
      previewStatus=feedback;
      feedback.textContent=status.textContent="Listening to #"+id;
      button.textContent="Stop preview";
      button.setAttribute("aria-pressed","true");
      await audio.resume();
      if(context!==audio) return;
      if(document.hidden || audio.state!=="running") return silence("Preview unavailable");
      const at=audio.currentTime+.02;
      let end;
      voices.forEach((notes,i)=>{
        end=play(notes.map(n=>440*2**((n-69)/12)),at+i*.5,volume*.13,.48);
      });
      end.addEventListener("ended",()=>{if(context===audio) silence()});
    } catch {
      if(context===audio || !audio) {
        silence();
        feedback.textContent="Preview unavailable";
      }
    }
  }
  function advance() {
    if (context?.state!=="running") return;
    const beat = Math.floor((context.currentTime-start)*8);
    if (!Number.isFinite(beat) || beat<=lastBeat) return;
    lastBeat=beat;
    const step = beat%72;
    const signal = onBeat(step) || pending;
    pending=null;
    if (!signal) return;
    const volume=fieldVolume();
    if (!volume || document.hidden) return silence();
    const prefix = "Step "+(step+1)+"/72 · ";
    if (signal.kind==="warning") {
      status.textContent=prefix+"Rest · warning";
      return;
    }
    const index=(orbit[step%24]+Math.floor(step/24)*3+Math.round(signal.intensity*4))%9;
    try {
      const now=context.currentTime;
      const chord=harmony(step);
      const tones=chord ? chord.notes.map(n=>440*2**((n-69)/12)) : [293.6648*2**(pitches[index]/12)];
      play(tones,now,volume*(.08+.08*signal.intensity));
      status.textContent=prefix+(chord?.label ?? names[index]);
    } catch { silence("Audio unavailable"); }
  }
  button.onclick=async()=>{
    if(context) return silence();
    if(!fieldVolume()) return silence("Enable Classic SFX · normal mode · ambient volume above zero");
    let audio;
    try {
      audio=new AudioContext();
      context=audio;
      start=NaN;
      button.textContent="Music off";
      button.setAttribute("aria-pressed","true");
      status.textContent="Starting…";
      await audio.resume();
      if(context!==audio) return;
      if(audio.state!=="running") return silence("Audio unavailable");
      start=audio.currentTime;
      lastBeat=-1;
      status.textContent="Listening · 120 BPM";
      advance();
    } catch { if(!audio || context===audio) silence("Audio unavailable"); }
  };
  window.addEventListener("phivessel:ael-settings",policy);
  document.addEventListener("visibilitychange",policy);
  silence();
  return {
    advance, silence, preview,
    queue(signal) {
      if(context && pending?.kind!=="warning") pending=signal;
    },
    dispose() {
      silence();
      button.onclick=null;
      window.removeEventListener("phivessel:ael-settings",policy);
      document.removeEventListener("visibilitychange",policy);
    }
  };
}

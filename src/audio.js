export class VoiceAudio{
 constructor(){this.ctx=null;this.synthetic=false;this.start=0;this.lastLevel=0;this.source=null;this.utterance=null;}
 async unlock(){
  const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
  if(!this.ctx){const c=this.ctx=new Context();this.voiceIn=c.createGain();this.low=c.createBiquadFilter();this.low.type='peaking';this.low.frequency.value=195;this.low.gain.value=4.5;this.low.Q.value=1.1;this.high=c.createBiquadFilter();this.high.type='peaking';this.high.frequency.value=3100;this.high.gain.value=3;this.high.Q.value=1.4;this.dry=c.createGain();this.dry.gain.value=.88;this.wet=c.createGain();this.wet.gain.value=.12;this.convolver=c.createConvolver();
   const length=Math.floor(c.sampleRate*.35),impulse=c.createBuffer(2,length,c.sampleRate);for(let ch=0;ch<2;ch++){const data=impulse.getChannelData(ch);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/length,3)*.30}this.convolver.buffer=impulse;
   this.analyser=c.createAnalyser();this.analyser.fftSize=256;this.data=new Uint8Array(this.analyser.fftSize);this.voiceIn.connect(this.low).connect(this.high);this.high.connect(this.dry).connect(this.analyser);this.high.connect(this.convolver).connect(this.wet).connect(this.analyser);this.analyser.connect(c.destination);
  }if(this.ctx.state==='suspended')await this.ctx.resume();
 }
 chime(){const c=this.ctx;if(!c)return;[262,392,587,880].forEach((hz,i)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.065;o.type=i<2?'sine':'triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.055,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.31);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.32)})}
 level(){let l=0;if(this.analyser){this.analyser.getByteTimeDomainData(this.data);let sum=0;for(const x of this.data)sum+=((x-128)/128)**2;l=Math.min(1,Math.sqrt(sum/this.data.length)*4.1)}if(this.synthetic){const t=(performance.now()-this.start)*.001;const syllable=Math.pow(Math.max(0,Math.sin(t*12.5+Math.sin(t*3.2))),.72);l=Math.max(l,.11+.64*syllable)}this.lastLevel+=(l-this.lastLevel)*.20;return this.lastLevel}
 async speak(text,lang,allowExternal=true){
  await this.unlock().catch(()=>{});if(allowExternal&&this.ctx){try{const res=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,lang}),signal:AbortSignal.timeout(3500)});if(res.ok&&res.headers.get('content-type')?.includes('audio/')){const buffer=await this.ctx.decodeAudioData(await res.arrayBuffer());if(buffer.duration>0){await new Promise(resolve=>{const source=this.ctx.createBufferSource();this.source=source;source.buffer=buffer;source.connect(this.voiceIn);source.onended=()=>{this.source=null;resolve()};source.start()});return}}}catch{}}
  await this.speakBrowser(text,lang);
 }
 speakBrowser(text,lang){return new Promise(resolve=>{
  this.synthetic=true;this.start=performance.now();let done=false,timer;const finish=()=>{if(done)return;done=true;this.synthetic=false;clearTimeout(timer);this.utterance=null;resolve()};
  const estimate=Math.min(12000,Math.max(1800,text.length*51));
  if(!window.speechSynthesis){timer=setTimeout(finish,estimate);return}
  const utterance=new SpeechSynthesisUtterance(text);utterance.lang=lang;utterance.pitch=.80;utterance.rate=.95;utterance.volume=1;const voices=window.speechSynthesis.getVoices();const candidates=voices.filter(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2).toLowerCase()));utterance.voice=candidates.find(v=>/male|daniel|george|david|andika/i.test(v.name))||candidates.find(v=>v.lang===lang)||candidates[0]||null;
  utterance.onstart=()=>{this.start=performance.now()};utterance.onend=finish;utterance.onerror=()=>{clearTimeout(timer);timer=setTimeout(finish,estimate)};this.utterance=utterance;timer=setTimeout(()=>{window.speechSynthesis.cancel();finish()},Math.min(35000,estimate+8000));window.speechSynthesis.speak(utterance);
 })}
 stop(){this.source?.stop();window.speechSynthesis?.cancel();this.synthetic=false}
}

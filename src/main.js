import './style.css';
import {createScene} from './scene.js';
import {VoiceAudio} from './audio.js';
import {PRODUCTS,matchProduct,isEnglish,parseWake,fallbackAnswer} from './catalog.js';
const $=id=>document.getElementById(id), ui=$('interface'),gate=$('activate'),status=$('mode'),source=$('source'),caption=$('caption'),product=$('product'),notice=$('notice');
const audio=new VoiceAudio(),states={STANDBY:'J.A.R.V.I.S. // STANDBY',LISTENING:'J.A.R.V.I.S. // LISTENING...',THINKING:'J.A.R.V.I.S. // PROCESSING...',SPEAKING:'J.A.R.V.I.S. // VOCALIZING...'};
let scene,mode='STANDBY',enabled=false,busy=false,recognition,recognizing=false,canListen=true,followUpUntil=0,hideTimer,noticeTimer,productTimer,restartTimer,followupTimer,history=[],demoIndex=0;
let recognizerLang='id-ID',voiceRequested=false;
function setMode(value){mode=value;ui.dataset.mode=value;status.textContent=states[value];scene?.setMode(value);if(value==='STANDBY'){hideProduct();source.hidden=true}}
function notify(text){notice.textContent=text;notice.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.hidden=true,4200)}
function showText(text,who='J.A.R.V.I.S.'){clearTimeout(hideTimer);$('speaker').textContent=who;$('subtitle').textContent=text;caption.classList.add('visible')}
function hideText(){clearTimeout(hideTimer);hideTimer=setTimeout(()=>caption.classList.remove('visible'),2000)}
function showProduct(id){const p=PRODUCTS.find(x=>x.id===id);if(!p)return;clearTimeout(productTimer);product.querySelector('.product-code').textContent=p.code;product.querySelector('h1').textContent=p.name;product.querySelector('p').textContent=p.description;product.querySelector('.tags').replaceChildren(...p.tags.map(t=>{const s=document.createElement('span');s.textContent=t;return s}));product.hidden=false;requestAnimationFrame(()=>product.classList.add('visible'))}
function hideProduct(){product.classList.remove('visible');clearTimeout(productTimer);productTimer=setTimeout(()=>product.hidden=true,400)}
async function init(listen=true){if(enabled)return;enabled=true;voiceRequested=listen;gate.hidden=true;try{scene=createScene($('stage'),()=>audio.level());scene.setMode(mode)}catch(e){console.warn('WebGL fallback',e);$('fallback').classList.add('enabled');notify('WebGL tidak tersedia · visual fallback aktif.')}await audio.unlock().catch(()=>{});startRecognition()}
function stopRecognition(){clearTimeout(restartTimer);if(recognition&&recognizing){try{recognition.abort()}catch{}recognizing=false}}
function startRecognition(){if(!enabled||!voiceRequested||busy||!canListen||recognizing||document.hidden)return;const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){canListen=false;notify('Pengenal suara tidak tersedia. Tekan Space / double-click untuk demo.');return}
 if(!recognition){recognition=new Speech();recognition.continuous=true;recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>{recognizing=true};
 recognition.onresult=e=>{const transcript=Array.from(e.results).slice(e.resultIndex).filter(r=>r.isFinal).map(r=>r[0].transcript).join(' ').trim();if(transcript)handleTranscript(transcript)};
 recognition.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){canListen=false;notify('Mikrofon tidak tersedia atau izin ditolak. Tekan Space untuk mode demo.')}else if(e.error==='network'){notify('Speech recognition mengalami gangguan jaringan. Mode demo tetap bisa digunakan.')}};
 recognition.onend=()=>{recognizing=false;if(canListen&&!busy&&enabled){clearTimeout(restartTimer);restartTimer=setTimeout(startRecognition,450)}};
 }
 recognition.lang=recognizerLang;try{recognition.start();recognizing=true}catch{recognizing=false;clearTimeout(restartTimer);restartTimer=setTimeout(startRecognition,700)}
}
function listeningWindow(ms=13000){clearTimeout(followupTimer);followUpUntil=Date.now()+ms;setMode('LISTENING');followupTimer=setTimeout(()=>{if(!busy)setMode('STANDBY');followUpUntil=0},ms)}
function activate(){scene?.activate();audio.chime()}
async function handleTranscript(transcript){if(busy)return;const parsed=parseWake(transcript);if(!parsed.wake&&Date.now()>followUpUntil)return;
 if(parsed.wake)activate();if(!parsed.query){busy=true;stopRecognition();setMode('SPEAKING');showText('Ya, Sir. Ada yang bisa saya bantu?');try{await audio.speak('Ya, Sir. Ada yang bisa saya bantu?','id-ID',false)}finally{busy=false;hideText();listeningWindow();startRecognition()}return}
 await ask(parsed.query);
}
async function ask(query,{demo=false}={}){
 if(busy)return;busy=true;clearTimeout(followupTimer);followUpUntil=0;stopRecognition();const lang=isEnglish(query)?'en-GB':'id-ID';recognizerLang=lang;setMode('THINKING');showText(query,demo?'DEMO // SIR':'SIR');
 let response;
 try{if(demo){await new Promise(r=>setTimeout(r,650));response=fallbackAnswer(query)}else{
  const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,history:history.slice(-6)}),signal:AbortSignal.timeout(13000)});if(!res.ok)throw Error('AI unavailable');response=await res.json();if(typeof response.answer!=='string'||!response.answer.trim())throw Error('Empty response');
 }}catch{response=fallbackAnswer(query)}
 if(!demo&&response.source!=='DEMO'){history.push({role:'user',content:query},{role:'assistant',content:response.answer});history=history.slice(-6)}
 source.textContent=response.source==='DEMO'?'DEMO / LOCAL':response.source==='GEMINI'?'CLOUD / GEMINI':response.source==='OPENAI_LUNA'?'CLOUD / LUNA':'CLOUD / AI';source.hidden=false;
 const match=PRODUCTS.find(p=>p.id===response.product)||matchProduct(query);if(match)showProduct(match.id);
 setMode('SPEAKING');showText(response.answer);try{await audio.speak(response.answer,lang,!demo&&response.source==='GEMINI')}finally{busy=false;hideText();setMode('STANDBY');followUpUntil=demo?0:Date.now()+9000;clearTimeout(followupTimer);followupTimer=setTimeout(()=>followUpUntil=0,9000);startRecognition()}
}
const demos=['Jarvis, perkenalkan diri kamu','Jarvis, jelaskan Smart Farming','Jarvis, apa itu Smart Energy Monitor?','Jarvis, jelaskan proyek Hallo Batam','Jarvis, explain the Internet of Things'];
async function showcase(cloud=false){if(!enabled)await init(false);if(busy)return;activate();await ask(parseWake(demos[demoIndex++%demos.length]).query,{demo:!cloud})}
gate.addEventListener('click',()=>init(true));window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();showcase(e.shiftKey)}});
$('stage').addEventListener('dblclick',()=>showcase(false));document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRecognition();else startRecognition()});window.addEventListener('pagehide',()=>{enabled=false;stopRecognition();audio.stop();scene?.dispose()});

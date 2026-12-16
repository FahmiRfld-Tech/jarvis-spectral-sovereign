import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
const TAU=Math.PI*2, CYAN=0x00f0ff, VIOLET=0x7c3aed;
const COLORS={STANDBY:0x00f0ff,LISTENING:0x22d3ee,THINKING:0xa855f7,SPEAKING:0x7dd3fc};
const add=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
const line=(points,color,opacity=.6)=>new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
const arc=(r,start,end,y=0,n=64)=>Array.from({length:n+1},(_,i)=>{const a=start+(end-start)*i/n;return new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,y)});
const ringMesh=(r,thick,color,opacity)=>new THREE.Mesh(new THREE.TorusGeometry(r,thick,5,144),add(color,opacity));
const rnd=(min,max)=>min+Math.random()*(max-min);
export function createScene(mount,getLevel){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0x000000,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;mount.appendChild(renderer.domElement);
 const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.set(0,.4,8.8);camera.lookAt(0,.1,0);
 const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(1,1),1.15,.65,.22));composer.addPass(new OutputPass());
 const root=new THREE.Group(),ghost=new THREE.Group(),orbital=new THREE.Group(),floor=new THREE.Group();scene.add(root,floor);root.add(ghost,orbital);
 const u={uTime:{value:0},uAudio:{value:0},uState:{value:new THREE.Color(CYAN)}};
 const geom=new THREE.BufferGeometry(),pts=[],idx=[],uv=[];
 const rows=104,cols=112;
 for(let j=0;j<=rows;j++){
  const v=j/rows;
  // Rounded crown, gently tapered shoulders, flaring and pleated cloak hem.
  const radius=v<.31?1.01*Math.sqrt(Math.max(0,1.-Math.pow(1.-v/.31,2))): 1.01-.30*Math.sin((v-.31)/.69*Math.PI)+.48*Math.pow((v-.31)/.69,2);
  for(let i=0;i<=cols;i++){const a=i/cols*TAU;const f=Math.pow(v,2.5);const r=radius*(1+f*(.135*Math.sin(6*a+.8)+.065*Math.sin(11*a)));pts.push(Math.cos(a)*r,1.73-v*3.78+f*.13*Math.sin(a*6+1),Math.sin(a)*r*.78);uv.push(i/cols,v);}
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1)}
 geom.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();
 const cloak=new THREE.Mesh(geom,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
 vertexShader:`uniform float uTime,uAudio;varying vec2 vUv;varying vec3 vN,vView;varying float vWave;
 void main(){vUv=uv;vec3 p=position;float a=uv.x*6.28318;float hem=pow(uv.y,2.8);float wave=sin(a*6.+uTime*1.4)+.5*sin(a*11.-uTime*.9)+.35*sin(uv.y*25.-uTime*2.8);p.x+=cos(a)*hem*wave*(.105+uAudio*.22);p.z+=sin(a)*hem*wave*(.10+uAudio*.24);p.y+=hem*sin(a*7.+uTime*1.5)*(.105+uAudio*.16);vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);vWave=wave;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float uTime,uAudio;uniform vec3 uState;varying vec2 vUv;varying vec3 vN,vView;varying float vWave;
 void main(){float rim=pow(1.-abs(dot(normalize(vN),normalize(vView))),2.6);float lines=.88+.12*sin(vUv.y*244.-uTime*2.);float folds=.5+.5*sin(vUv.x*75.+vUv.y*17.+vWave*.75);float fade=1.-smoothstep(.78,1.,vUv.y);float body=(.045+.09*folds*pow(vUv.y,1.6))*fade;vec3 violet=mix(vec3(.12,.027,.40),vec3(.39,.10,.86),folds);vec3 cyan=mix(vec3(0.,.94,1.),uState,.42);vec3 c=mix(violet,cyan,rim*.78);float glow=(body+rim*.23)*lines+uAudio*.045;gl_FragColor=vec4(c*(.85+rim*.25),glow*fade);}`}));
 ghost.add(cloak);
 // Thin luminous fabric filaments define the ghost's flowing skirt.
 const fibers=[];for(let i=0;i<18;i++){const a=i/18*TAU;const p=[];for(let j=0;j<64;j++){const v=j/63;const r=.28+.80*Math.sin(v*Math.PI*.88)+.64*Math.pow(v,3);p.push(new THREE.Vector3(Math.cos(a)*r,1.52-v*3.50,Math.sin(a)*r*.78))}const l=line(p,i%3?0x6750df:CYAN,.13);ghost.add(l);fibers.push(l)}
 const eyes=new THREE.Group();ghost.add(eyes);eyes.position.set(0,.78,.76);
 for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.14,20,10),add(0xbdfdff,.73));eye.scale.set(1.38,.23,.31);eye.position.x=side*.30;eye.rotation.z=-side*.09;eyes.add(eye);const halo=eye.clone();halo.material=add(CYAN,.12);halo.scale.multiplyScalar(1.8);eyes.add(halo)}
 const core=new THREE.Group();core.position.set(0,.35,.04);ghost.add(core);
 const coreOuter=new THREE.Mesh(new THREE.IcosahedronGeometry(.49,1),new THREE.MeshBasicMaterial({color:0x38bdf8,wireframe:true,transparent:true,opacity:.43,depthWrite:false,blending:THREE.AdditiveBlending}));core.add(coreOuter);
 const coreInner=new THREE.Mesh(new THREE.OctahedronGeometry(.29,0),add(0x75dbff,.33));core.add(coreInner);
 const soul=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,1),add(0xffffff,.40));core.add(soul);
 const coreRing=ringMesh(.61,.009,0x4ecfff,.6);coreRing.rotation.x=Math.PI/2.3;core.add(coreRing);
 const tendrils=[];for(let i=0;i<6;i++){const points=[];for(let j=0;j<=40;j++){const t=j/40,a=i/6*TAU+t*3.6;const r=.16+.65*t;points.push(new THREE.Vector3(r*Math.cos(a),-.01-t*2,r*Math.sin(a)*.82))}const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),55,.016,5,false),add(i%2?0x9970ff:0x38bdf8,.62));tube.position.y=.35;ghost.add(tube);tendrils.push(tube)}
 const rings=[],ringMats=[];const tilts=[[.22,.1,.1],[.88,.48,.2],[1.32,-.72,.8],[.6,1.1,-.55],[1.52,.27,1.1],[.42,-1.12,.7],[.12,.38,-.18]];
 for(let i=0;i<7;i++){const r=1.80+i*.30,g=new THREE.Group();g.rotation.set(...tilts[i]);g.position.y=-.18;const col=i%3===1?VIOLET:CYAN;
  const rim=ringMesh(r,.007,col,.17);g.add(rim);ringMats.push(rim.material);
  for(let k=0;k<9;k++){let a=k*TAU/9+i*.27;const l=line(arc(r,a,a+rnd(.26,.58),0,30),col,.36);g.add(l)}
  const tick=[];for(let k=0;k<84;k++){const a=k/84*TAU;const l=k%7===0?.10:.035;tick.push(Math.cos(a)*(r-l),Math.sin(a)*(r-l),0,Math.cos(a)*r,Math.sin(a)*r,0)}const ticks=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(tick,3)),new THREE.LineBasicMaterial({color:col,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending}));g.add(ticks);
  for(let k=0;k<5;k++){const a=k/5*TAU+i*.8;const n=new THREE.Mesh(new THREE.OctahedronGeometry(.032),add(col,.48));n.position.set(Math.cos(a)*r,Math.sin(a)*r,0);g.add(n)}orbital.add(g);rings.push({g,tilt:tilts[i],speed:(i%2?-1:1)*(.055+i*.012)});
 }
 const beamsPos=new Float32Array(7*3*2*3),beamsGeo=new THREE.BufferGeometry();beamsGeo.setAttribute('position',new THREE.BufferAttribute(beamsPos,3));const beams=new THREE.LineSegments(beamsGeo,new THREE.LineBasicMaterial({color:CYAN,transparent:true,opacity:.085,depthWrite:false,blending:THREE.AdditiveBlending}));beams.frustumCulled=false;root.add(beams);
 for(let i=0;i<4;i++){const x=(i-1.5)*2.45;const p=new THREE.Group();p.position.set(x,-.15,-3.5);scene.add(p);p.add(line([new THREE.Vector3(0,-2.5,0),new THREE.Vector3(0,2.6,0)],0x1a91b4,.2));for(let j=0;j<12;j++)p.add(line([new THREE.Vector3(0,-2.4+j*.43,0),new THREE.Vector3(j%3?.075:.2,-2.4+j*.43,0)],CYAN,.13))}
 floor.position.y=-2.8;floor.rotation.x=-Math.PI/2;
 const discs=[];for(let i=0;i<5;i++){const r=.65+i*.56;const g=new THREE.Group();floor.add(g);const mat=new THREE.ShaderMaterial({uniforms:{uTime:u.uTime,uState:u.uState,uAudio:u.uAudio,uI:{value:i}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vUv;uniform float uTime,uI,uAudio;uniform vec3 uState;void main(){vec2 p=vUv-.5;float r=length(p)*2.;float a=atan(p.y,p.x);float band=smoothstep(.84,.85,r)*(1.-smoothstep(.98,.99,r));float ticks=step(.72,fract(a*(7.+uI*2.)+uTime*.08));float fine=step(.82,fract(r*23.+uI));float trace=band*(.20+.62*ticks)+fine*(1.-smoothstep(.9,1.,r))*.08;vec3 col=mix(uState,vec3(.49,.17,.93),mod(uI,2.)*.7);gl_FragColor=vec4(col*(.8+uAudio),trace*.23);}`});const disc=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),mat);g.add(disc);g.add(ringMesh(r,.008,i%2?VIOLET:CYAN,.27));discs.push(g)}
 const cone=new THREE.Mesh(new THREE.CylinderGeometry(2.05,.78,4.85,96,1,true),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:`varying vec2 vUv;varying vec3 vN,vView;void main(){vUv=uv;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vView=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,fragmentShader:`uniform float uTime,uAudio;uniform vec3 uState;varying vec2 vUv;varying vec3 vN,vView;void main(){float edge=pow(abs(dot(normalize(vN),normalize(vView))),.6);float rays=.40+.6*pow(.5+.5*sin(vUv.x*89.+uTime*.5),3.);float vert=pow(1.-vUv.y,1.8)*smoothstep(0.,.055,vUv.y);gl_FragColor=vec4(mix(uState,vec3(.33,.10,.68),vUv.y),edge*rays*vert*(.025+uAudio*.035));}`}));cone.position.y=-.375;scene.add(cone);
 const shock=ringMesh(1,.018,CYAN,0);shock.rotation.x=-Math.PI/2;shock.position.y=-2.65;scene.add(shock);let shockTime=-10;
 function makeParticles(count,kind){const ps=new Float32Array(count*3),sizes=new Float32Array(count),phase=new Float32Array(count*3);
  for(let i=0;i<count;i++){const a=rnd(0,TAU);const r=kind===0?rnd(.32,1.6):kind===1?rnd(1.85,3.8):rnd(4,10);const h=kind===0?rnd(-2.4,1.8):kind===1?rnd(-2.7,2.7):rnd(-6,6);ps.set([Math.cos(a)*r,h,Math.sin(a)*r],i*3);phase.set([a,r,h],i*3);sizes[i]=rnd(.7,2.3)}
  const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(ps,3)).setAttribute('aSize',new THREE.BufferAttribute(sizes,1)).setAttribute('aPhase',new THREE.BufferAttribute(phase,3));
  const m=new THREE.ShaderMaterial({uniforms:{...u,uKind:{value:kind}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform float uTime,uAudio,uKind;attribute vec3 aPhase;attribute float aSize;varying float vAlpha;varying float vMix;void main(){float a=aPhase.x+uTime*(.16+uKind*.055)+uAudio*.13;float r=aPhase.y;float h=aPhase.z;vec3 p=position;if(uKind<.5){h=mod(h+2.4+uTime*.3,4.2)-2.4;r*=.8+.2*sin(h*1.4+a);p=vec3(cos(a)*r,h,sin(a)*r);}else if(uKind<1.5){p=vec3(cos(a)*r,h*.60+sin(a*1.7)*.45,sin(a)*r);}else{p.z-=5.;p.x+=sin(uTime*.1+a)*.23;}vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*(8./-mv.z)*(1.+uAudio*.75),.7,4.);vAlpha=(.5+.5*sin(a*7.+uTime*2.))*(uKind>1.5?.22:.64);vMix=fract(aPhase.x*3.);}`,fragmentShader:`uniform vec3 uState;varying float vAlpha,vMix;void main(){float d=length(gl_PointCoord-.5);float a=pow(max(0.,1.-d*2.),1.6);gl_FragColor=vec4(mix(uState,vec3(.52,.17,.97),vMix*.65),a*vAlpha);}`});
  const obj=new THREE.Points(geo,m);obj.frustumCulled=false;scene.add(obj);return obj;}
 makeParticles(2000,0);makeParticles(2500,1);makeParticles(2000,2);
 const burstGeo=new THREE.BufferGeometry(),burstPos=new Float32Array(450*3),burstAngles=Array.from({length:450},()=>[rnd(0,TAU),rnd(.4,2.9),rnd(-.22,.26)]);
 burstGeo.setAttribute('position',new THREE.BufferAttribute(burstPos,3));const burstMaterial=new THREE.PointsMaterial({color:CYAN,size:.027,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});const burst=new THREE.Points(burstGeo,burstMaterial);burst.frustumCulled=false;scene.add(burst);
 let mode='STANDBY',level=0,spin=1,active=true,desired=new THREE.Color(CYAN),pointer={x:0,y:0},time=0,last=performance.now();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const resize=()=>{const w=mount.clientWidth,h=mount.clientHeight;renderer.setSize(w,h);composer.setSize(w,h);camera.aspect=w/h;camera.zoom=.86;camera.updateProjectionMatrix();camera.position.z=w/h<.9?Math.min(15,8.8/(w/h/.87)):8.8;};
 window.addEventListener('resize',resize);window.addEventListener('pointermove',e=>{pointer.x=e.clientX/innerWidth*2-1;pointer.y=e.clientY/innerHeight*2-1});resize();
 function frame(now){if(!active)return;requestAnimationFrame(frame);const dt=Math.min(.04,(now-last)/1000);last=now;time+=dt;const motion=reduced?.22:1;level=THREE.MathUtils.lerp(level,THREE.MathUtils.clamp(getLevel()||0,0,1),.18);u.uTime.value=time*motion;u.uAudio.value=level;u.uState.value.lerp(desired,.07);
  const targetSpeed=mode==='THINKING'?2.9:mode==='SPEAKING'?1.9:mode==='LISTENING'?1.4:1;spin=THREE.MathUtils.lerp(spin,targetSpeed,.045);
  camera.position.x=THREE.MathUtils.lerp(camera.position.x,pointer.x*.32*motion,.04);camera.position.y=THREE.MathUtils.lerp(camera.position.y,.4-pointer.y*.20*motion,.04);camera.lookAt(0,.1,0);
  ghost.position.y=Math.sin(time*1.25)*.055*motion;ghost.rotation.y=Math.sin(time*.36)*.10*motion;ghost.scale.setScalar(1+level*.025+Math.sin(time*1.3)*.012);eyes.position.x=THREE.MathUtils.lerp(eyes.position.x,pointer.x*.12,.065);eyes.position.y=.78-pointer.y*.06;eyes.scale.y=mode==='THINKING'?.85:1+level*.14;
  core.scale.setScalar(1+level*.45);coreOuter.rotation.y+=dt*.50*spin;coreOuter.rotation.x+=dt*.27*spin;coreInner.rotation.y-=dt*.65*spin;coreInner.rotation.z+=dt*.37;coreRing.rotation.z+=dt*.8;
  tendrils.forEach((t,i)=>{t.rotation.y=Math.sin(time*.95+i)*(.08+level*.27);t.material.opacity=.34+level*.55+.13*Math.sin(time*3+i)});rings.forEach(({g,speed},i)=>{g.rotateZ(speed*dt*spin*motion);ringMats[i].opacity=.14+level*.19;});
  root.updateMatrixWorld(true);let q=0;const n=new THREE.Vector3();for(let i=0;i<rings.length;i++){for(let k=0;k<3;k++){const a=k*TAU/3+i*.5;n.set(Math.cos(a)*(1.8+i*.3),Math.sin(a)*(1.8+i*.3),0).applyMatrix4(rings[i].g.matrixWorld);beamsPos.set([n.x,n.y,n.z,0,.35,0],q);q+=6}}beamsGeo.attributes.position.needsUpdate=true;
  discs.forEach((d,i)=>d.rotation.z+=dt*(i%2?-1:1)*(.10+i*.05)*spin*motion);
  const t=time-shockTime;if(t<2){shock.scale.setScalar(.15+3.5*t);shock.material.opacity=Math.max(0,.8*(1-t/2));burstMaterial.opacity=Math.max(0,.8*(1-t/2));for(let i=0;i<450;i++){const [a,r,h]=burstAngles[i],rad=r*t*1.9;burstPos.set([Math.cos(a)*rad,-2.58+h+t*.60,Math.sin(a)*rad],i*3)}burstGeo.attributes.position.needsUpdate=true}else{shock.material.opacity=0;burstMaterial.opacity=0}
  composer.render();}
 requestAnimationFrame(frame);return{setMode(m){mode=m;desired.set(COLORS[m]||CYAN)},activate(){shockTime=time},dispose(){active=false;window.removeEventListener('resize',resize);composer.dispose();renderer.dispose()}};
}

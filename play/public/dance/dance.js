/* Pizza Line Dance-Off: a 4-lane rhythm game on the Flavor Friends pizza line.
   Toppings ride the conveyor toward four pizzas; hit them on the beat. */
(function(){'use strict';
const SOLO_SITE=!location.pathname.startsWith('/dance'),KR_URL=SOLO_SITE?'https://kitchen-run-production.up.railway.app/':'../',API=SOLO_SITE?'/':'../';

const cv=document.getElementById('cv'),g=cv.getContext('2d');
// Dance pose sets (5 poses per Friend, rows kko chi garu jang; poses 0-3 go with the lanes, 4 is the Fever finisher). Idol stage is the default; ?moves=bboy|kitchen swaps the set, ?moves=classic brings back the old bounce
const PSETS=['idol','bboy','kitchen'],PROW={kko:0,chi:1,garu:2,jang:3};let POSE=null,PNAME=null;
(function(){let q=null;try{q=new URLSearchParams(location.search).get('moves')}catch(_){}if(q==='classic')return;if(!PSETS.includes(q))q='idol';{PNAME=q;const i=new Image();i.onload=()=>{POSE=i};i.src='poses/'+q+'.png'}})();
const IM={};for(const k in FFS){const i=new Image();i.src='data:image/png;base64,'+FFS[k];IM[k]=i}
const F=Object.assign({},FFONT,{':':'000010000010000','%':'101001010100101','(':'010100100100010',')':'010001001001010','=':'000111000111000','#':'101111101111101','*':'000101010101000'});

// ---------- data ----------
const CH=[
 {k:'kko',name:'KKO-KKO',top:'CRISPY CHICKEN',perk:'EXTRA CRISPY',desc:'WIDER TIMING WINDOW',ad:'KYAH!',col:'#ffcf3a'},
 {k:'chi',name:'CHI-CHI',top:'KIMCHI',perk:'FERMENTED',desc:'COMBO MULTIPLIER UP TO 5X',ad:'OO-WAH!',col:'#4fd65a'},
 {k:'garu',name:'MAEKOMI',top:'GOCHUGARU',perk:'FAN THE FLAMES',desc:'FLAVOR FEVER FILLS FASTER',ad:'KEUH!',col:'#ff3b4f'},
 {k:'jang',name:'HWAKKEUN',top:'GOCHUJANG',perk:'SLOW SIMMER',desc:'A MISS ONLY HALVES YOUR COMBO. HOLDS SCORE 2X',ad:'NYAM-NYAM!',col:'#4aa8ff'}];
const LANE=[{c:'#4fd65a',d:'#1f7a2a',t:'kimchi'},{c:'#ff3b4f',d:'#8a1424',t:'garu'},{c:'#ffcf3a',d:'#9a6a08',t:'chicken'},{c:'#4aa8ff',d:'#1a4f8a',t:'jang'}];
const SONGS=[
 {id:'unite',title:'STADIUM ANTHEM',sub:'THE FILM SONG'},
 {id:'swagger',title:'MINIMAL SWAGGER',sub:'DRY SNARE. Y2K LEAD.'},
 {id:'hazy',title:'HAZY CLOUD RAP',sub:'HALF-TIME. SLIDING 808S.'},
 {id:'firsttake',title:'FIRST TAKE',sub:'THE FIRST SCRATCH TRACK'}];
const DIFFS=['easy','normal','hard'],LEAD={easy:1.9,normal:1.5,hard:1.2};
const KEYS={KeyD:0,KeyF:1,KeyJ:2,KeyK:3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(_){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};

// ---------- state ----------
let W=320,H=200,P=2,port=false,L={};
let scene='title',sel={ch:store.get('ffd-ch',0),song:0,diff:store.get('ffd-diff',1)},offset=store.get('ffd-off',0);
let bg=null,CHARTS=null,ac=null,master=null,buf={},src=null,prevSrc=null,startAt=0,lat=0,G=null,btns=[],focus=0,parts=[],toast=null,lb=null,lbMsg='';
const T0=performance.now();const hz=k=>{if(window.FFH)FFH.buzz(k)};const rt=()=>(performance.now()-T0)/1000;

// ---------- layout ----------
function resize(){const cw=innerWidth,chh=innerHeight;P=Math.max(2,Math.floor(Math.min(cw,chh)/185));W=Math.ceil(cw/P);H=Math.ceil(chh/P);cv.width=W;cv.height=H;cv.style.width=cw+'px';cv.style.height=chh+'px';g.imageSmoothingEnabled=false;
 port=H>W*1.05;
 if(port){const hor=Math.round(H*.34);L={hor,hit:H-34,topW:W*.34,botW:W*.98,cx:W/2,stageY:hor-3,dx:W/2,dy:hor-3,ds:2,bx:[W*.11,W*.28,W*.72],by:hor-3,bs:1,ex:W*.9}}
 else{const hw=Math.min(W*.5,H*1.25),side=(W-hw)/2;L={hor:Math.round(H*.2),hit:H-26,topW:hw*.32,botW:hw,cx:W/2,stageY:H-16,dx:Math.round(side/2),dy:H-16,ds:side>=110&&H>170?3:2,bx:[W-side/2-30,W-side/2,W-side/2+30],by:H-16,bs:1,ex:W-side/2}}
 bg=null}
addEventListener('resize',resize);resize();

// ---------- text ----------
function tw(s,sc){return String(s).length*4*sc-sc}
function txt(s,x,y,sc,col,sh,al){s=String(s).toUpperCase();sc=sc||1;const w=tw(s,sc);if(al==='c')x=Math.round(x-w/2);else if(al==='r')x=Math.round(x-w);x=Math.round(x);y=Math.round(y);
 for(const ch of s){const f=F[ch];if(f)for(let i=0;i<15;i++)if(f[i]==='1'){const px=x+(i%3)*sc,py=y+((i/3)|0)*sc;if(sh){g.fillStyle=sh;g.fillRect(px+Math.max(1,sc>>1),py+Math.max(1,sc>>1),sc,sc)}g.fillStyle=col;g.fillRect(px,py,sc,sc)}x+=4*sc}}
function wrap(s,n){const w=s.split(' '),out=[];let l='';for(const x of w){if((l+' '+x).trim().length>n){out.push(l.trim());l=x}else l+=' '+x}if(l.trim())out.push(l.trim());return out}
function R(c,x,y,w,h){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}

// ---------- audio ----------
function initAudio(){if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.9;master.connect(ac.destination);
 // unlock iOS
 const b=ac.createBuffer(1,1,22050),s=ac.createBufferSource();s.buffer=b;s.connect(master);s.start(0)}
function loadSong(id){if(buf[id])return Promise.resolve(buf[id]);if(buf[id+'_p'])return buf[id+'_p'];
 return buf[id+'_p']=fetch('songs/'+id+'.mp3').then(r=>r.arrayBuffer()).then(a=>new Promise((ok,no)=>ac.decodeAudioData(a,ok,no))).then(b=>buf[id]=b)}
function blip(f,d,type,v,at){if(!ac)return;const o=ac.createOscillator(),gn=ac.createGain(),t=at||ac.currentTime;o.type=type||'square';o.frequency.setValueAtTime(f,t);gn.gain.setValueAtTime(v||.04,t);gn.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(gn);gn.connect(master);o.start(t);o.stop(t+d+.02)}
function stopPrev(){if(prevSrc){try{prevSrc.g.gain.setTargetAtTime(0,ac.currentTime,.08);prevSrc.stop(ac.currentTime+.4)}catch(_){}prevSrc=null}}
function preview(id){if(!ac)return;stopPrev();const want=id;loadSong(id).then(b=>{if(scene!=='song'||SONGS[sel.song].id!==want)return;stopPrev();const s=ac.createBufferSource(),gn=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=6;s.loopEnd=Math.min(b.duration-1,22);gn.gain.value=0;gn.gain.setTargetAtTime(.55,ac.currentTime,.3);s.connect(gn);gn.connect(master);s.g=gn;s.start(0,6);prevSrc=s}).catch(()=>{})}

// ---------- background (cached) ----------
function drawBG(){bg=document.createElement('canvas');bg.width=W;bg.height=H;const b=bg.getContext('2d');let seed=7;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 b.fillStyle='#4a1712';b.fillRect(0,0,W,H);
 for(let y=0;y<H;y+=6){const off=(y/6)%2?6:0;for(let x=-12;x<W;x+=12){const s=rnd();b.fillStyle=s<.33?'#5c1e16':s<.66?'#6a2419':'#55190f';b.fillRect(x+off+1,y+1,11,5)}}
 b.fillStyle='rgba(20,5,3,.35)';b.fillRect(0,0,W,H);
 // shelves of pizza boxes
 const shelfY=port?Math.round(L.hor*.36):Math.round(H*.34);
 for(const side of [0,1]){const x0=side?W-Math.round(W*.22)-4:4,sw=Math.round(W*.22);b.fillStyle='#2b1a14';b.fillRect(x0,shelfY,sw,3);
  for(let i=0;i<Math.floor(sw/16);i++){const h=3+((i*7)%3);for(let j=0;j<h;j++){b.fillStyle=j%2?'#e9e1d0':'#d8cdb6';b.fillRect(x0+2+i*16,shelfY-4-j*3,14,3);b.fillStyle='#b1261d';b.fillRect(x0+6+i*16,shelfY-3-j*3,6,1)}}}
 // ovens near the horizon
 const oy=L.hor-2,ow=Math.round(L.topW*.9);
 for(const s of [-1,1]){const ox=Math.round(L.cx+s*(L.topW/2+ow*.6+4)-ow/2);if(ox<-ow||ox>W)continue;b.fillStyle='#7a2c1d';b.fillRect(ox,oy-ow*.7,ow,ow*.7);b.fillStyle='#3a120d';for(let y=oy-ow*.7;y<oy;y+=4)b.fillRect(ox,y,ow,1);
  b.fillStyle='#160606';b.beginPath();b.ellipse(ox+ow/2,oy-2,ow*.34,ow*.3,0,Math.PI,0);b.fill()}
 // steel counter the conveyor sits on
 b.fillStyle='#2a2b31';b.fillRect(0,L.hor,W,H-L.hor);
 if(port){b.fillStyle='#8f949e';b.fillRect(0,L.hor-3,W,3);b.fillStyle='#c9ced6';b.fillRect(0,L.hor-3,W,1)}
 else{b.fillStyle='#8f949e';b.fillRect(0,L.stageY,W,3);b.fillStyle='#c9ced6';b.fillRect(0,L.stageY,W,1);b.fillStyle='#3a3b42';b.fillRect(0,L.stageY+3,W,H)}
}
function neon(t,beat,fever){const s='PIZZA LINE',sc=port?2:(W>360?3:2),y=port?Math.round(L.hor*.2):6,x=W/2;const on=fever?((beat*2|0)%2?'#ffcf3a':'#ff7ad9'):'#ff7ad9';
 g.globalAlpha=.25;txt(s,x+1,y+1,sc,on,null,'c');txt(s,x-1,y-1,sc,on,null,'c');g.globalAlpha=1;txt(s,x,y,sc,(Math.sin(t*23)>.97)?'#7a2a55':'#ffe2f1',null,'c')}

// ---------- highway ----------
const K=1.7;
function yAt(z){return L.hor+(L.hit-L.hor)*(1-z)/(1+z*K)}
function wAt(y){return L.topW+(L.botW-L.topW)*((y-L.hor)/(L.hit-L.hor))}
function laneX(l,y){const w=wAt(y);return L.cx+(l-1.5)*w/4}
function drawHighway(now,lead,fever,pressed){const y0=L.hor,y1=H;
 // belt
 g.fillStyle=fever?'#24103a':'#1b1b20';g.beginPath();g.moveTo(L.cx-L.topW/2,y0);g.lineTo(L.cx+L.topW/2,y0);const wb=wAt(y1);g.lineTo(L.cx+wb/2,y1);g.lineTo(L.cx-wb/2,y1);g.fill();
 // lane tints
 for(let l=0;l<4;l++){g.globalAlpha=pressed[l]?.22:.07;g.fillStyle=LANE[l].c;g.beginPath();g.moveTo(laneX(l-.5,y0),y0);g.lineTo(laneX(l+.5,y0),y0);g.lineTo(laneX(l+.5,y1),y1);g.lineTo(laneX(l-.5,y1),y1);g.fill()}g.globalAlpha=1;
 // moving slats, locked to the note scroll
 const sp=(G?G.per:.47)/2;const base=Math.floor((now-.2)/sp);
 for(let m=base;m<base+Math.ceil(lead/sp)+3;m++){const z=(m*sp-now)/lead;if(z<-.25||z>1)continue;const y=yAt(z);const w=wAt(y);g.fillStyle=fever?'#3a1d5c':'#2b2b33';g.fillRect(Math.round(L.cx-w/2),Math.round(y),Math.round(w),Math.max(1,Math.round(w/90)))}
 // rails
 for(let l=0;l<=4;l++){g.strokeStyle=l===0||l===4?'#c9ced6':'#4a4b55';g.lineWidth=1;g.beginPath();g.moveTo(laneX(l-.5,y0)+.5,y0);g.lineTo(laneX(l-.5,y1)+.5,y1);g.stroke()}
 // hit bar
 const wh=wAt(L.hit);R('#c9ced6',L.cx-wh/2,L.hit-1,wh,2);
}
function pizzaAt(l,squash,glow){const y=L.hit,x=laneX(l,y),rx=wAt(y)/4*.42,ry=rx*.42*(1-squash*.3);
 if(glow){g.globalAlpha=.35*glow;g.fillStyle=LANE[l].c;g.beginPath();g.ellipse(x,y,rx*1.5,ry*1.8,0,0,7);g.fill();g.globalAlpha=1}
 g.fillStyle='#8a4a16';g.beginPath();g.ellipse(x,y+1,rx,ry,0,0,7);g.fill();
 g.fillStyle='#e0a050';g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();
 g.fillStyle='#c8382a';g.beginPath();g.ellipse(x,y,rx*.8,ry*.75,0,0,7);g.fill();
 g.fillStyle='#ffe08a';for(let i=0;i<5;i++){const a=i*1.3+l;g.fillRect(Math.round(x+Math.cos(a)*rx*.45),Math.round(y+Math.sin(a)*ry*.4),2,1)}
 g.strokeStyle=LANE[l].c;g.lineWidth=1;g.beginPath();g.ellipse(x,y,rx+1.5,ry+1.5,0,0,7);g.stroke()}
// toppings, drawn on a lane-coloured plate
function topping(l,x,y,r,fever,t){x=Math.round(x);y=Math.round(y);const ry=r*.62;
 if(fever){g.globalAlpha=.5+.3*Math.sin(t*14);g.fillStyle='#ffcf3a';g.beginPath();g.ellipse(x,y,r+2,ry+2,0,0,7);g.fill();g.fillStyle='#ff7a1a';g.beginPath();g.moveTo(x-r*.7,y);g.lineTo(x,y-r*1.6-Math.sin(t*20)*2);g.lineTo(x+r*.7,y);g.fill();g.globalAlpha=1}
 g.fillStyle=LANE[l].d;g.beginPath();g.ellipse(x,y+Math.max(1,r*.18),r,ry,0,0,7);g.fill();
 g.fillStyle=LANE[l].c;g.beginPath();g.ellipse(x,y,r,ry,0,0,7);g.fill();
 g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x-r*.6,y-ry*.6,Math.max(1,r*.4),1);
 if(r<4)return;const s=Math.max(1,Math.round(r/5));
 if(l===0){g.fillStyle='#d62a1e';g.fillRect(x-2*s,y-2*s,4*s,3*s);g.fillStyle='#f6efe0';g.fillRect(x-s,y-2*s,s,3*s);g.fillStyle='#2e8f2e';g.fillRect(x+s,y-3*s,s,s)}
 else if(l===1){g.fillStyle='#d27a17';g.fillRect(x-3*s,y-2*s,5*s,3*s);g.fillStyle='#ffd27a';g.fillRect(x-2*s,y-2*s,2*s,s);g.fillStyle='#8a4a10';g.fillRect(x+s,y,s,s)}
 else if(l===2){g.fillStyle='#7a1010';for(let i=0;i<6;i++)g.fillRect(x+((i*5)%7-3)*s,y+((i*3)%4-2)*s,s,s);g.fillStyle='#ff6a3a';g.fillRect(x-s,y-s,s,s)}
 else{g.fillStyle='#7d0e12';g.fillRect(x-2*s,y-s,4*s,2*s);g.fillRect(x-s,y-2*s,2*s,s);g.fillStyle='#ff8a80';g.fillRect(x-s,y-2*s,s,s)}}

// ---------- dancers ----------
const MOVEP={leanL:0,squat:1,hop:2,leanR:3,spin:4};
function poseFor(k,beat,move,mt){if(!POSE)return null;const b=Math.floor(beat);
 if(move==='win')return b%5;if(move==='sad'||move==='flinch')return null;
 if(move in MOVEP&&mt<(move==='spin'?.8:.38))return MOVEP[move];
 if(move==='crew')return b%4===0?((Math.floor(b/4)+PROW[k])%5):null;return null}
function dancer(k,x,y,sc,beat,move,mt,flip,glow){const f=beat-Math.floor(beat);let dy=-Math.abs(Math.sin(Math.PI*beat))*2*sc,rot=0,sx=1,sy=1;
 const pi=poseFor(k,beat,move,mt);if(pi!=null){const e=Math.sin(Math.PI*Math.min(1,mt/.28));if(move!=='crew'&&move!=='win'&&mt<.28)dy-=3*sc*e;
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(Math.round(x-12*sc),Math.round(y),Math.round(24*sc),Math.max(1,sc));
  if(glow){g.globalAlpha=.5;g.fillStyle=glow;g.beginPath();g.ellipse(x,y-14*sc,15*sc,17*sc,0,0,7);g.fill();g.globalAlpha=1}
  g.save();g.translate(Math.round(x),Math.round(y+dy));g.scale(sc*(flip?-1:1),sc);g.drawImage(POSE,pi*48,PROW[k]*48,48,48,-24,-48,48,48);g.restore();return}
 const p=Math.min(1,mt/0.28),e=Math.sin(Math.PI*p);
 if(mt<.28){if(move==='hop')dy-=8*sc*e;else if(move==='leanL')rot=-.35*e;else if(move==='leanR')rot=.35*e;else if(move==='squat'){sy=1-.25*e;sx=1+.15*e}else if(move==='spin')sx=Math.cos(2*Math.PI*p);else if(move==='flinch'){rot=.15*Math.sin(p*20);dy+=2*sc*e}}
 if(move==='win'){dy=-Math.abs(Math.sin(Math.PI*beat))*7*sc;rot=Math.sin(Math.PI*beat)*.2}
 if(move==='sad'){dy=0;rot=.3}
 g.fillStyle='rgba(0,0,0,.35)';g.fillRect(Math.round(x-12*sc),Math.round(y),Math.round(24*sc),Math.max(1,sc));
 if(glow){g.globalAlpha=.5;g.fillStyle=glow;g.beginPath();g.ellipse(x,y-14*sc,15*sc,17*sc,0,0,7);g.fill();g.globalAlpha=1}
 g.save();g.translate(Math.round(x),Math.round(y+dy));g.rotate(rot);g.scale(sc*sx*(flip?-1:1),sc*sy);g.drawImage(IM[k],-16,-32);g.restore()}
function flames(x,y,w,h,t){for(let i=0;i<14;i++){const ph=(t*1.6+i*.37)%1,xx=x+((i*37)%100)/100*w-w/2,hh=h*(1-ph);g.globalAlpha=(1-ph)*.75;g.fillStyle=ph<.3?'#ffe27a':ph<.6?'#ff8a1f':'#d62a1e';g.fillRect(Math.round(xx),Math.round(y-h*ph),3,Math.max(2,Math.round(hh*.25)))}g.globalAlpha=1}

// ---------- particles ----------
function burst(x,y,col,n,sp){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=sp*(.4+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:24+Math.random()*16,c:col})}}
function stepParts(){for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.x+=q.vx;q.y+=q.vy;q.vy+=.12;if(--q.l<=0)parts.splice(i,1)}}
function drawParts(){for(const q of parts){g.globalAlpha=Math.min(1,q.l/12);R(q.c,q.x,q.y,2,2)}g.globalAlpha=1}

// ---------- game ----------
function newGame(){const s=SONGS[sel.song],d=DIFFS[sel.diff],C=CHARTS[s.id],ch=CH[sel.ch];
 const notes=C.charts[d].map((n,i)=>({t:n[0],l:n[1],h:n[2],f:n[3],i,j:0,held:0,hd:false,done:false}));
 // fever phrases: runs of consecutive flagged notes
 const phr=[];let cur=null;notes.forEach(n=>{if(n.f){if(!cur||notes[n.i-1]&&!notes[n.i-1].f){cur={ns:[],ok:true};phr.push(cur)}cur.ns.push(n);n.ph=cur}else cur=null});
 const win=(ch.k==='kko'?1.3:1)*(d==='easy'?1.15:1);
 G={song:s,diff:d,ch,notes,phr,per:C.per,end:C.end,lead:LEAD[d],win:{p:.045*win,g:.09*win,o:.135*win},
  score:0,combo:0,maxc:0,cnt:{p:0,g:0,o:0,m:0},fever:0,fEnd:-1,pressed:[0,0,0,0],squash:[0,0,0,0],glow:[0,0,0,0],judge:null,move:'',mt:9,adlib:null,hype:null,over:false,ended:0,quit:false,
  maxMult:ch.k==='chi'?5:4,fill:ch.k==='garu'?75:50,holdX:ch.k==='jang'?2:1,saver:ch.k==='jang'}}
function mult(){const m=Math.min(G.maxMult,1+Math.floor(G.combo/10));return m*(feverOn()?2:1)}
function feverOn(){return !!G&&G.fEnd>0&&G.fEnd>songNow()}
function songNow(){return ac?ac.currentTime-startAt-lat-offset/1000:0}
function startSong(){stopPrev();lbMsg='';lb=null;newGame();scene='load';
 loadSong(G.song.id).then(b=>{lat=(ac.outputLatency||0)+(ac.baseLatency||0);src=ac.createBufferSource();src.buffer=b;src.connect(master);startAt=ac.currentTime+1.0;src.start(startAt);scene='play';focus=0}).catch(()=>{scene='song';toast={t:'COULD NOT LOAD THE SONG',at:rt()}})}
function stopSong(){if(src){try{src.stop()}catch(_){}src=null}}
function judgeHit(n,dt,now){const a=Math.abs(dt);let k=a<=G.win.p?'p':a<=G.win.g?'g':'o';n.j=k;n.done=!n.h;n.hd=!!n.h;G.cnt[k]++;G.combo++;G.maxc=Math.max(G.maxc,G.combo);
 G.score+=({p:300,g:200,o:100})[k]*mult();G.judge={k,t:rt()};
 const y=L.hit,x=laneX(n.l,y);burst(x,y-2,LANE[n.l].c,k==='p'?14:8,1.6);G.squash[n.l]=1;G.glow[n.l]=1;
 G.move=['leanL','squat','hop','leanR'][n.l];G.mt=0;
 if(n.ph&&n.ph.ok&&n.ph.ns[n.ph.ns.length-1]===n){G.fever=Math.min(100,G.fever+G.fill);G.hype={t:'FLAVOR FEVER READY!',at:rt(),c:'#ffcf3a'};hz('double');blip(660,.08,'square',.05);blip(990,.12,'square',.05,ac.currentTime+.08)}
 if(G.combo%25===0){G.hype={t:G.combo+' COMBO!',at:rt(),c:'#7dffb0'}}
 blip(k==='p'?1760:1320,.03,'triangle',.025);hz(G.combo%25===0?'double':k==='p'?'light':'tap')}
function miss(n){n.j='m';n.done=true;G.cnt.m++;G.combo=G.saver?Math.floor(G.combo/2):0;G.judge={k:'m',t:rt()};G.move='flinch';G.mt=0;if(n.ph)n.ph.ok=false;blip(90,.12,'sawtooth',.03);hz('medium')}
function press(l){if(scene!=='play'||!G)return;G.pressed[l]=1;const now=songNow();let best=null,bd=9;
 for(const n of G.notes){if(n.j||n.l!==l)continue;const d=now-n.t;if(d<-G.win.o)break;if(Math.abs(d)<=G.win.o&&Math.abs(d)<bd){best=n;bd=Math.abs(d)}}
 if(best)judgeHit(best,now-best.t,now);else G.glow[l]=.4}
function release(l){if(!G)return;G.pressed[l]=0;const now=songNow();for(const n of G.notes)if(n.hd&&n.l===l&&!n.done){n.hd=false;n.done=true}}
function fever(){if(scene!=='play'||!G||feverOn()||G.fever<50)return;const now=songNow();G.fEnd=now+G.fever/100*16*G.per;G.fStart=now;G.fAmt=G.fever;G.adlib={t:G.ch.ad,at:rt()};G.move='spin';G.mt=0;hz('success');
 [523,659,784,1047].forEach((f,i)=>blip(f,.12,'square',.05,ac.currentTime+i*.06))}
function update(dt){if(scene!=='play'||!G)return;const now=songNow();
 for(const n of G.notes){if(n.j)continue;if(n.t-now>0)break;if(now-n.t>G.win.o)miss(n)}
 for(const n of G.notes)if(n.hd&&!n.done){const e=n.t+n.h;if(G.pressed[n.l]){const hb=Math.floor((now-n.t)/(G.per/2));if(hb>(n.hb??-1)){n.hb=hb;if(hb>0)hz('beat')}const a=Math.min(now,e)-Math.max(n.t,now-dt);if(a>0){G.score+=Math.round(a*200*G.holdX*mult());n.held+=a}if(now>=e){n.done=true;n.hd=false;burst(laneX(n.l,L.hit),L.hit,'#fff',6,1.2)}}else{n.done=true;n.hd=false}}
 if(feverOn())G.fever=Math.max(0,G.fAmt*(1-(now-G.fStart)/(G.fEnd-G.fStart)));else if(G.fEnd>0&&now>G.fEnd){G.fEnd=-1;G.fever=0}
 for(let l=0;l<4;l++){G.squash[l]*=.82;G.glow[l]*=.88}G.mt+=dt;
 if(now>G.end+1.2&&!G.over){G.over=true;finish()}}
function grade(acc){return acc>=95?'S':acc>=88?'A':acc>=75?'B':acc>=60?'C':'D'}
function finish(){stopSong();const n=G.notes.length,acc=Math.round((G.cnt.p+G.cnt.g*.7+G.cnt.o*.4)/n*1000)/10;G.acc=acc;G.grade=grade(acc);G.full=G.cnt.m===0;
 const key='ffd-best-'+G.song.id+'-'+G.diff,best=store.get(key,null);G.newBest=!best||G.score>best.s;if(G.newBest)store.set(key,{s:G.score,g:G.grade,a:acc});
 startFinale();if(G.grade==='S'||G.full)setTimeout(()=>hz('success'),250);loadLB();const nm=store.get('kr-name-raw',null)||rawName();if(nm)submit(nm)}
// ---------- finale: the whole crew dances in sync to a loop of the song before the results ----------
let fin=null;
function startFinale(){stopSong();const C=CHARTS[G.song.id],per=C.per,beats=Math.max(8,Math.round(6.5/per/4)*4);
 // a beat-aligned stretch near the middle of the song, where it is loudest
 const k0=Math.round((C.end*.45-C.t0)/per/4)*4,off=C.t0+k0*per;fin={per,beats,t0:0,src:null};scene='finale';focus=0;parts.length=0;
 const go=b=>{const s=ac.createBufferSource(),gn=ac.createGain();s.buffer=b;gn.gain.setValueAtTime(0,ac.currentTime);gn.gain.linearRampToValueAtTime(.9,ac.currentTime+.15);
  const st=ac.currentTime+.05,dur=beats*per;gn.gain.setValueAtTime(.9,st+dur-.6);gn.gain.linearRampToValueAtTime(0,st+dur);s.connect(gn);gn.connect(master);s.start(st,off,dur+.1);fin.src=s;fin.t0=st};
 loadSong(G.song.id).then(go).catch(()=>{fin.t0=ac.currentTime})}
function endFinale(){if(fin&&fin.src){try{fin.src.stop()}catch(_){}}fin=null;scene='results';focus=0;G.ended=rt()}
function encore(){if(!G)return;startFinale()}
const ROUTINE=[0,1,2,3,1,0,2,4];
function finDancer(k,x,y,sc,b,flip){const bi=Math.floor(b),f=b-bi,pi=ROUTINE[((bi%8)+8)%8],hop=-Math.sin(Math.PI*Math.min(1,f*2.2))*3*sc*(f<.45?1:0);
 g.fillStyle='rgba(0,0,0,.35)';g.fillRect(Math.round(x-12*sc),Math.round(y),Math.round(24*sc),Math.max(1,sc));
 if(POSE){g.save();g.translate(Math.round(x),Math.round(y+hop));g.scale(sc*(flip?-1:1),sc);g.drawImage(POSE,pi*48,PROW[k]*48,48,48,-24,-48,48,48);g.restore()}
 else dancer(k,x,y,sc,b,['leanL','squat','hop','leanR','spin'][pi],f*fin.per,flip)}
function drawFinale(t){if(!fin)return;const now=ac?ac.currentTime:0,b=fin.t0?(now-fin.t0)/fin.per:-1;
 if(fin.t0&&b>fin.beats+.3){endFinale();return drawResults(t)}
 if(!bg)drawBG();g.drawImage(bg,0,0);neon(t,Math.max(0,b),true);g.globalAlpha=.55;R('#1a0630',0,0,W,H);g.globalAlpha=1;
 const bb=Math.max(0,b);for(let i=0;i<4;i++){g.globalAlpha=.16+((Math.floor(bb)+i)%2)*.12;g.fillStyle=['#ff3b4f','#ffcf3a','#4ad3ff','#ff7ad9'][i];const tx=W/2+Math.sin(bb*Math.PI/2+i*1.6)*W*.4,top=port?H*.12:0;g.beginPath();g.moveTo(W*(.15+i*.23)-3,top);g.lineTo(W*(.15+i*.23)+3,top);g.lineTo(tx+W*.1,H*.86);g.lineTo(tx-W*.1,H*.86);g.fill()}g.globalAlpha=1;
 const floor=Math.round(H*.86);R('#2a2b31',0,floor,W,H-floor);for(let x=0;x<W;x+=16){g.fillStyle=((x/16)+Math.floor(bb))%2?'#3a1d5c':'#4d2470';g.fillRect(x,floor,16,4)}
 // downbeat confetti
 if(b>=0){const bi=Math.floor(b);if(bi!==fin.lastB){fin.lastB=bi;if(bi%2===0)for(let i=0;i<14;i++)parts.push({x:Math.random()*W,y:-4,vx:(Math.random()-.5)*.8,vy:.5+Math.random(),l:90,c:['#ffcf3a','#ff3b4f','#4fd65a','#4aa8ff','#ff7ad9','#fff6e6'][i%6]});if(bi%4===0)hz('beat')}}
 // the crew: the player's Friend front and centre, the other three on the riser behind, the employee keeps time at the side
 const others=CH.filter(c=>c.k!==G.ch.k),bs=port?1:2,fs=port?2:(H>170?3:2);
 // formation: player's Friend front and centre, one backup on a riser above their head, two on low risers either side
 const sx=port?W*.33:W*.27,sy=Math.round(floor-(port?H*.05:H*.06)),cy=Math.round(floor-34*fs-6);
 const spots=port?[[W/2-sx,sy],[W/2,cy],[W/2+sx,sy]]:[[W*.12,sy],[W*.28,sy],[W*.72,sy]];
 spots.forEach(([x,y])=>{R('#5a1e16',x-16*bs,y,32*bs,3);R('#8f949e',x-16*bs,y,32*bs,1)});
 const ex=port?W/2+44:W*.88,ey=port?cy:floor;g.drawImage(IM.emp,Math.round(ex-24),Math.round(ey-48+Math.abs(Math.sin(Math.PI*bb))*1.5));
 finDancer(others[1].k,spots[1][0],spots[1][1],bs,b);finDancer(others[0].k,spots[0][0],spots[0][1],bs,b);finDancer(others[2].k,spots[2][0],spots[2][1],bs,b);
 finDancer(G.ch.k,W/2,floor-2,fs,b,false);
 drawParts();
 // ad-libs, one Friend per beat on the odd counts
 const crew=[G.ch,...others],bi=Math.floor(bb);if(b>=0&&bi%2===1){const c=crew[((bi-1)/2)%4],a=bb-bi;let ax,ay;if(c===G.ch){ax=W/2+(port?0:-40*fs);ay=floor-40*fs}else{const s=spots[others.indexOf(c)];ax=s[0];ay=s[1]-40*bs}txt(c.ad,Math.max(30,Math.min(W-30,ax)),ay-a*6,2,c.col,'#000','c')}
 const head={S:'FLAVOR LEGENDS!',A:'SO SPICY!',B:'NICE MOVES!',C:'CREW CELEBRATION!',D:'CREW CELEBRATION!'}[G.grade];const hy=port?Math.round(H*.2):6;
 txt(head,W/2,hy,port?2:3,'#fff6e6','#c8102e','c');txt(G.song.title,W/2,hy+(port?14:19),1,'#ffcf3a',null,'c');
 if((t*2|0)%2)txt(matchMedia('(pointer:coarse)').matches?'TAP TO SKIP':'CLICK OR ENTER TO SKIP',W/2,H-9,1,'#a88b6a',null,'c');
 btns.push({x:0,y:0,w:W,h:H,fn:endFinale,id:'skip'})}
function rawName(){try{return localStorage.getItem('kr-name')}catch(_){return null}}

// ---------- leaderboard ----------
function loadLB(){const s=G.song.id,d=G.diff;fetch(API+'api/dance?song='+s+'&diff='+d,{cache:'no-store'}).then(r=>r.json()).then(j=>{if(G&&G.song.id===s&&G.diff===d)lb=j.top||[]}).catch(()=>{lb=[]})}
function submit(n){n=String(n).toUpperCase().replace(/[^A-Z0-9 .'-]/g,'').trim().slice(0,12);if(n.length<2){lbMsg='NAME NEEDS 2 TO 12 LETTERS';return}
 try{localStorage.setItem('kr-name',n)}catch(_){}lbMsg='SAVING '+n+'...';
 fetch(API+'api/dance',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({n,song:G.song.id,diff:G.diff,ch:G.ch.k,s:G.score,acc:G.acc,mc:G.maxc})}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{
  if(!ok){lbMsg=(j&&j.error)||'COULD NOT SAVE';return}G.myId=j.id;lb=j.top||lb;lbMsg=(j.rank?'YOU ARE #'+j.rank+' ON THIS SONG':'SAVED')+' ('+n+')'}).catch(()=>{lbMsg='COULD NOT SAVE. CHECK YOUR CONNECTION.'})}
const nameBox=document.getElementById('nm'),nameIn=document.getElementById('nmi');
function askName(){nameBox.classList.add('on');nameIn.value=rawName()||'';if(!matchMedia('(pointer:coarse)').matches)setTimeout(()=>nameIn.focus(),30)}
document.getElementById('nmf').addEventListener('submit',e=>{e.preventDefault();nameBox.classList.remove('on');nameIn.blur();submit(nameIn.value)});
document.getElementById('nmx').addEventListener('click',()=>{nameBox.classList.remove('on');nameIn.blur()});
nameBox.addEventListener('keydown',e=>e.stopPropagation());

// ---------- UI helpers ----------
function button(id,x,y,w,h,label,fn,opt){opt=opt||{};const idx=btns.length;btns.push({x,y,w,h,fn,id});const f=focusOK()&&focus===idx,on=opt.on;
 R(opt.bg||(on?'#ffcf3a':'#1a0e08'),x,y,w,h);g.strokeStyle=f?'#fff':(opt.bd||(on?'#ffcf3a':'#a88b6a'));g.lineWidth=1;g.strokeRect(Math.round(x)+.5,Math.round(y)+.5,Math.round(w)-1,Math.round(h)-1);
 if(label)txt(label,x+w/2,y+h/2-(opt.sc||1)*2.5,opt.sc||1,opt.fg||(on?'#1a0e08':'#fff6e6'),null,'c')}
let kbd=false;function focusOK(){return kbd}
function panel(x,y,w,h,a){g.globalAlpha=a||.86;R('#120806',x,y,w,h);g.globalAlpha=1;g.strokeStyle='#ffcf3a';g.lineWidth=1;g.strokeRect(Math.round(x)+.5,Math.round(y)+.5,Math.round(w)-1,Math.round(h)-1)}

// ---------- scenes ----------
function drawStage(beat,t,fever,mode){if(!bg)drawBG();g.drawImage(bg,0,0);neon(t,beat,fever);
 if(fever){g.globalAlpha=.25+.1*Math.sin(beat*Math.PI);R('#5a1a9a',0,0,W,L.hor);g.globalAlpha=1}
 const others=CH.filter((_,i)=>i!==sel.ch);
 others.forEach((c,i)=>dancer(c.k,L.bx[i],L.by,L.bs,beat+i*.5,mode==='win'?'win':'crew',9,i===1&&!port,null));
 if(port){const nod=Math.abs(Math.sin(Math.PI*beat))*1.5;g.drawImage(IM.emp,Math.round(L.ex-24),Math.round(L.by-48+nod))}
 if(fever)flames(L.dx,L.dy,34*L.ds,30*L.ds,t)}
function frame(){const t=rt();btns=[];g.clearRect(0,0,W,H);
 if(scene==='title')drawTitle(t);else if(scene==='char')drawChar(t);else if(scene==='song')drawSong(t);else if(scene==='play'||scene==='load')drawPlay(t);else if(scene==='results')drawResults(t);else if(scene==='finale')drawFinale(t);
 swapBtn();
 if(toast&&t-toast.at<2.2){const y=H-24;panel(4,y,W-8,14);txt(toast.t,W/2,y+5,1,'#ffcf3a',null,'c')}
 stepParts();requestAnimationFrame(frame)}
function swapBtn(){const pl=scene==='play'||scene==='load',y=pl?(port?26:28):3;g.globalAlpha=.85;button('swap',3,y,22,10,'SWAP',swapGame,{bd:'#7dffb0',fg:'#7dffb0'});g.globalAlpha=1}
function swapGame(){stopSong();stopPrev();location.href=KR_URL}
function drawTitle(t){const per=60/128,beat=t/per;if(!bg)drawBG();g.drawImage(bg,0,0);neon(t,beat,false);
 drawHighway(t,1.6,false,[0,0,0,0]);for(let l=0;l<4;l++)pizzaAt(l,0,.3+.3*Math.sin(beat*Math.PI+l));
 // demo toppings
 for(let i=0;i<10;i++){const tt=i*per*.75,z=1-((t+tt)%(per*7.5))/(per*7.5)*1.05;if(z<0)continue;const y=yAt(z),l=(i*3)%4;topping(l,laneX(l,y),y,wAt(y)/4*.32,i%5===0,t)}
 const sc=port?3:(W>380?5:4),ty=port?Math.round(H*.43):Math.round(H*.24);panel(W/2-tw('DANCE-OFF!',sc)/2-8,ty-6,tw('DANCE-OFF!',sc)+16,sc*5+sc*2+22);
 txt('PIZZA LINE',W/2,ty,Math.max(1,sc-2),'#ffcf3a','#000','c');txt('DANCE-OFF!',W/2,ty+(sc-2)*5+6,sc,'#fff6e6','#c8102e','c');
 CH.forEach((c,i)=>{const x=port?W/2+(i-1.5)*40:(i<2?(i+.5)*(W/2-L.botW/2)/2:W-(3.5-i)*(W/2-L.botW/2)/2);dancer(c.k,x,port?L.hor-3:L.stageY,port?1:((W/2-L.botW/2)>=90?2:1),beat+i*.25,POSE?'crew':((Math.floor(beat)+i)%4===0?'hop':''),(beat%1)*per,i>=2&&!port)});
 if((t*2|0)%2)txt(matchMedia('(pointer:coarse)').matches?'TAP TO START':'PRESS ENTER OR CLICK',W/2,ty+sc*7+(sc-2)*5+22,port?1:2,'#fff6e6','#000','c');
 txt('HORNET X LIAM CHAPPLE X ANDY BAKER',W/2,H-8,1,'#a88b6a',null,'c');
 btns.push({x:0,y:0,w:W,h:H,fn:()=>{initAudio();scene='char';focus=sel.ch}})}
function drawChar(t){const per=60/128,beat=t/per;if(!bg)drawBG();g.drawImage(bg,0,0);g.globalAlpha=.55;R('#0a0404',0,0,W,H);g.globalAlpha=1;
 txt('PICK YOUR FRIEND',W/2,6,2,'#ffcf3a','#000','c');
 const cols=port?2:4,rows=port?2:1,gx=4,top=22,bh=H-top-26,cw=(W-gx*(cols+1))/cols,chh=(bh-gx*(rows-1))/rows;
 CH.forEach((c,i)=>{const x=gx+(i%cols)*(cw+gx),y=top+Math.floor(i/cols)*(chh+gx),on=sel.ch===i;
  btns.push({x,y,w:cw,h:chh,fn:()=>{if(sel.ch===i){go('song')}else{sel.ch=i;store.set('ffd-ch',i);blip(880,.05,'square',.04)}},id:'c'+i});
  R(on?'#2a1410':'#140a08',x,y,cw,chh);g.strokeStyle=on?c.col:'#5a3a2a';g.lineWidth=on?2:1;g.strokeRect(x+.5,y+.5,cw-1,chh-1);
  const sc=chh>110?2:1;dancer(c.k,x+cw/2,y+12+32*sc,sc,beat+i*.3,on?(POSE?'win':(beat%2)<1?'hop':''):'',(beat%1)*per,false,on?c.col:null);
  let ty=y+18+32*sc;txt(c.name,x+cw/2,ty,cw>90?2:1,c.col,'#000','c');ty+=cw>90?13:8;txt(c.top,x+cw/2,ty,1,'#a88b6a',null,'c');ty+=9;
  txt(c.perk,x+cw/2,ty,1,'#fff6e6',null,'c');ty+=7;wrap(c.desc,Math.floor((cw-6)/4)).forEach((ln,k)=>txt(ln,x+cw/2,ty+k*7,1,'#d8c8b0',null,'c'))});
 button('next',W/2-40,H-20,80,15,'NEXT >',()=>go('song'),{on:true})}
function go(s){scene=s;focus=0;if(s==='song')preview(SONGS[sel.song].id);else stopPrev();blip(660,.05,'square',.04)}
function drawSong(t){if(!bg)drawBG();g.drawImage(bg,0,0);g.globalAlpha=.6;R('#0a0404',0,0,W,H);g.globalAlpha=1;
 const C=CHARTS,wide=!port;txt('PICK A SONG',W/2,5,2,'#ffcf3a','#000','c');
 // song list: full width when upright, left column when wide
 const lw=wide?Math.round(W*.56):W-12,x=6,rh=wide?Math.floor((H-22-6)/4):30;let y=20;
 SONGS.forEach((s,i)=>{const on=sel.song===i,c=C&&C[s.id];btns.push({x,y,w:lw,h:rh-3,fn:()=>{if(sel.song!==i){sel.song=i;preview(s.id);blip(880,.05,'square',.04)}},id:'s'+i});
  R(on?'#2a1410':'#140a08',x,y,lw,rh-3);g.strokeStyle=on?'#ffcf3a':'#5a3a2a';g.lineWidth=1;g.strokeRect(x+.5,y+.5,lw-1,rh-4);
  const big=lw>260&&rh>=34;txt(s.title,x+5,y+4,big?2:1,on?'#fff6e6':'#d8c8b0','#000');txt(s.sub,x+5,y+(big?15:11),1,'#a88b6a');
  if(c)txt((c.bpm|0)+' BPM',x+lw-5,y+4,1,'#a88b6a',null,'r');
  const b=store.get('ffd-best-'+s.id+'-'+DIFFS[sel.diff],null);if(b)txt('BEST '+b.s+' '+b.g,x+lw-5,y+(big?15:11),1,'#7dffb0',null,'r');
  y+=rh});
 // controls: below the list when upright, right column when wide
 const cx0=wide?x+lw+6:6,cw=wide?W-cx0-6:W-12,mid=cx0+cw/2;let cy=wide?20:y+2;
 const dw=Math.min(66,(cw-8)/3);DIFFS.forEach((d,i)=>{const n=C?C[SONGS[sel.song].id].charts[d].length:0,bx=mid-(dw*1.5+4)+i*(dw+4);button('d'+i,bx,cy,dw,15,d,()=>{sel.diff=i;store.set('ffd-diff',i);blip(880,.05,'square',.04)},{on:sel.diff===i});txt(n+' NOTES',bx+dw/2,cy+18,1,'#a88b6a',null,'c')});
 cy+=28;const c=CH[sel.ch];dancer(c.k,mid-cw*.32,cy+30,1,t/(60/128),'',9,false);txt(c.name,mid-cw*.32+18,cy+10,1,c.col);txt(c.perk,mid-cw*.32+18,cy+18,1,'#d8c8b0');
 button('chg',mid-cw*.32+18,cy+26,46,12,'CHANGE',()=>go('char'));
 cy+=44;txt('SYNC '+(offset>0?'+':'')+offset+' MS',mid,cy+3,1,'#a88b6a',null,'c');button('om',mid-58,cy,14,11,'-',()=>{offset-=10;store.set('ffd-off',offset)});button('op',mid+44,cy,14,11,'+',()=>{offset+=10;store.set('ffd-off',offset)});
 txt(wide?'RAISE IF NOTES FEEL EARLY':'RAISE IF NOTES FEEL EARLY (BLUETOOTH)',mid,cy+14,1,'#6a5040',null,'c');
 if(window.FFH&&FFH.supported){const hon=FFH.on();button('hpt',mid-30,cy+22,60,11,hon?'HAPTICS ON':'HAPTICS OFF',()=>FFH.set(!FFH.on()),{on:hon})}
 const py=wide?H-20:H-22;button('play',mid-40,py,80,16,'PLAY!',()=>startSong(),{on:true,sc:2});button('back',wide?cx0:4,py,22,16,'<',()=>go('char'))}
function drawPlay(t){const now=scene==='play'?songNow():-1,fev=feverOn(),beat=(now)/G.per;
 drawStage(beat,t,fev,'');
 // the player's Friend
 const glow=fev?'#ff7ad9':null;dancer(G.ch.k,L.dx,L.dy,L.ds,beat,G.move,G.mt,false,glow);
 drawHighway(now,G.lead,fev,G.pressed);
 for(let l=0;l<4;l++)pizzaAt(l,G.squash[l],G.glow[l]+(G.pressed[l]?.3:0));
 // notes, far to near
 for(let i=G.notes.length-1;i>=0;i--){const n=G.notes[i];if(n.done&&!(n.j==='m'&&now-n.t<.25))continue;const z=(n.t-now)/G.lead;if(z>1.02)continue;
  if(n.h){const z2=Math.min(1,(n.t+n.h-now)/G.lead),za=n.hd?0:Math.max(z,-0.1);if(z2>za){const ya=yAt(za),yb=yAt(z2),wa=wAt(ya)/4*.16,wb=wAt(yb)/4*.16,xa=laneX(n.l,ya),xb=laneX(n.l,yb);g.fillStyle=n.hd?LANE[n.l].c:LANE[n.l].d;g.globalAlpha=n.hd?.9:.7;g.beginPath();g.moveTo(xa-wa,ya);g.lineTo(xb-wb,yb);g.lineTo(xb+wb,yb);g.lineTo(xa+wa,ya);g.fill();g.globalAlpha=1}}
  if(n.hd)continue;if(n.j==='m'){g.globalAlpha=Math.max(0,1-(now-n.t)/.25)*.6}
  const y=yAt(z),r=wAt(y)/4*.34;topping(n.l,laneX(n.l,y),y,r,n.f&&n.ph&&n.ph.ok,t);g.globalAlpha=1}
 drawParts();
 // HUD
 const s=String(G.score);txt(s,6,6,2,'#fff6e6','#000');const m=mult();txt('X'+m,6,18,m>=4?2:1,fev?'#ff7ad9':m>1?'#ffcf3a':'#a88b6a','#000');
 const pr=Math.max(0,Math.min(1,now/G.end));R('#000',0,0,W,2);R('#ffcf3a',0,0,W*pr,2);
 // fever meter + button
 const fw=port?54:70,fx=W-fw-6,fy=6;R('#1a0e08',fx,fy,fw,7);R(fev?'#ff7ad9':G.fever>=50?'#ffcf3a':'#c86a1a',fx+1,fy+1,(fw-2)*G.fever/100,5);R('#fff6e6',fx+fw/2,fy,1,7);
 txt('FEVER',fx+fw/2,fy+9,1,G.fever>=50&&!fev?((t*4|0)%2?'#ffcf3a':'#fff6e6'):'#a88b6a',null,'c');
 btns.push({x:fx-10,y:0,w:fw+16,h:26,fn:fever,id:'fever'});
 if(G.fever>=50&&!fev&&(t*3|0)%2){txt(matchMedia('(pointer:coarse)').matches?'TAP FEVER!':'SPACE = FEVER!',fx+fw/2,fy+17,1,'#ffcf3a','#000','c')}
 btns.push({x:0,y:L.hor,w:W,h:H-L.hor,id:'lanes'});
 // judgement, combo, hype
 if(G.judge){const a=t-G.judge.t;if(a<.45){const J={p:['PERFECT','#ffcf3a'],g:['GREAT','#7dffb0'],o:['GOOD','#4ad3ff'],m:['MISS','#ff3b4f']}[G.judge.k];txt(J[0],L.cx,L.hit-34-a*10,a<.08?3:2,J[1],'#000','c')}}
 if(G.combo>=5)txt(G.combo+' COMBO',L.cx,L.hit-18,1,'#fff6e6','#000','c');
 if(G.hype&&t-G.hype.at<1.2)txt(G.hype.t,W/2,port?L.hor-56:L.hor+6,port?1:2,G.hype.c,'#000','c');
 if(G.adlib&&t-G.adlib.at<1.4){const a=t-G.adlib.at;txt(G.adlib.t,L.dx,L.dy-36*L.ds-10-a*6,a<.1?4:3,G.ch.col,'#000','c');txt('FLAVOR FEVER!',W/2,L.hor+20,2,'#ff7ad9','#000','c')}
 if(now<1.4){const a=Math.max(0,1-now/1.4);g.globalAlpha=Math.min(1,a*2);panel(W/2-tw(G.song.title,2)/2-8,H*.45-6,tw(G.song.title,2)+16,30);txt(G.song.title,W/2,H*.45,2,'#fff6e6','#000','c');txt(G.diff+' . '+G.ch.name,W/2,H*.45+14,1,'#ffcf3a',null,'c');g.globalAlpha=1}
 if(scene==='load')txt('LOADING...',W/2,H/2,2,'#fff6e6','#000','c');
 button('quit',W-15,port?30:22,11,11,'X',()=>{stopSong();scene='song';preview(G.song.id)},{bd:'#5a3a2a'})}
function drawResults(t){const beat=t/G.per;const win=G.grade==='S'||G.grade==='A'||G.grade==='B';
 drawStage(beat,t,G.grade==='S','win');dancer(G.ch.k,L.dx,L.dy,L.ds,beat,win?'win':'sad',9,false,G.grade==='S'?'#ffcf3a':null);
 if(G.grade==='S'&&Math.random()<.3)burst(Math.random()*W,-2,['#ffcf3a','#ff3b4f','#4fd65a','#4aa8ff','#ff7ad9'][(Math.random()*5)|0],1,.6);drawParts();
 const wide=!port,pw=wide?Math.min(W-12,Math.round(L.botW+20)):Math.min(W-12,230),px=(W-pw)/2,py=wide?6:Math.round(H*.36),ph=(wide?H-30:H-30)-py;panel(px,py,pw,ph,.92);
 const colW=wide?pw/2:pw;let y=py+6;const c1=px+colW/2;
 txt(G.song.title,c1,y,1,'#a88b6a',null,'c');y+=8;txt(G.diff+' . '+G.ch.name,c1,y,1,G.ch.col,null,'c');y+=11;
 button('enc',px+pw-46,wide?py+ph-15:py+4,42,11,'ENCORE',encore,{bd:'#ff7ad9',fg:'#ff7ad9'});txt(G.grade,px+20,y,5,{S:'#ffcf3a',A:'#7dffb0',B:'#4ad3ff',C:'#fff6e6',D:'#ff3b4f'}[G.grade],'#000','c');
 txt(String(G.score),px+colW-8,y+2,2,'#fff6e6','#000','r');txt(G.acc+'%  COMBO '+G.maxc,px+colW-8,y+15,1,'#d8c8b0',null,'r');
 if(G.full)txt('FULL COMBO!',px+colW-8,y+23,1,'#7dffb0',null,'r');else if(G.newBest)txt('NEW BEST!',px+colW-8,y+23,1,'#ffcf3a',null,'r');y+=34;
 txt('PERFECT '+G.cnt.p+'  GREAT '+G.cnt.g,c1,y,1,'#d8c8b0',null,'c');txt('GOOD '+G.cnt.o+'  MISS '+G.cnt.m,c1,y+8,1,'#d8c8b0',null,'c');y+=18;
 let ly=y,lx=px+8,lr=px+pw-8,lc=W/2;if(wide){ly=py+6;lx=px+colW+8;lc=px+colW*1.5;g.fillStyle='#5a3a2a';g.fillRect(px+colW,py+6,1,ph-12)}else{R('#5a3a2a',px+6,y,pw-12,1);ly=y+4}
 txt('TOP 5 ON THIS SONG',lc,ly,1,'#ffcf3a',null,'c');ly+=9;
 if(!lb)txt('LOADING...',lc,ly,1,'#a88b6a',null,'c');else if(!lb.length)txt('NO SCORES YET',lc,ly,1,'#a88b6a',null,'c');
 else lb.slice(0,5).forEach((r,i)=>{const me=r.id===G.myId,c=me?'#7dffb0':'#fff6e6';txt((i+1)+'. '+r.n,lx,ly+i*8,1,c);txt(String(r.s),lr,ly+i*8,1,c,null,'r')});
 ly+=42;if(lbMsg)wrap(lbMsg,Math.floor((wide?colW:pw)/4)-2).forEach((s,k)=>txt(s,lc,ly+k*7,1,lbMsg.startsWith('YOU')||lbMsg.startsWith('SAVED')?'#7dffb0':'#ffcf3a',null,'c'));
 if(!G.myId&&!rawName())button('name',lc-48,ly+(lbMsg?14:0),96,13,'ADD YOUR NAME',askName);
 const by=H-21,bw=Math.min(70,(W-16)/3);button('retry',W/2-bw*1.5-4,by,bw,16,'RETRY',()=>startSong(),{on:true});button('songs',W/2-bw/2,by,bw,16,'SONGS',()=>go('song'));button('kr',W/2+bw/2+4,by,bw,16,'KITCHEN RUN',()=>{location.href=KR_URL})}

// ---------- input ----------
const ptr={};
function laneFromX(x){const w=Math.max(wAt(L.hit),port?W:0),l=Math.floor((x-(L.cx-w/2))/(w/4));return Math.max(0,Math.min(3,l))}
cv.addEventListener('pointerdown',e=>{e.preventDefault();kbd=false;const x=e.clientX/P,y=e.clientY/P;
 if(scene==='play'){const fb=btns.find(b=>b.id==='fever'||b.id==='quit');for(const b of btns)if((b.id==='fever'||b.id==='quit'||b.id==='swap')&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h){b.fn();return}
  if(y>=L.hor-6){const l=laneFromX(x);ptr[e.pointerId]=l;try{cv.setPointerCapture(e.pointerId)}catch(_){}press(l)}
  else if(Math.abs(x-L.dx)<30*L.ds&&y<L.dy+4)fever();return}
 for(let i=btns.length-1;i>=0;i--){const b=btns[i];if(b.fn&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h){hz('tap');initAudio();if(ac&&ac.state==='suspended')ac.resume();b.fn();return}}},{passive:false});
['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,e=>{if(ptr[e.pointerId]!==undefined){const l=ptr[e.pointerId];delete ptr[e.pointerId];if(!Object.values(ptr).includes(l))release(l)}}));
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.code;
 if(scene==='play'){if(k in KEYS){e.preventDefault();if(!e.repeat)press(KEYS[k])}else if(k==='Space'||k==='Enter'){e.preventDefault();fever()}else if(k==='Escape'){stopSong();scene='song';preview(G.song.id)}return}
 const fbtns=btns.filter(b=>b.fn&&b.id);if(k==='Enter'||k==='Space'){e.preventDefault();initAudio();if(scene==='title')return btns[0].fn();if(scene==='finale')return endFinale();if(kbd&&fbtns[focus])fbtns[focus].fn();else if(scene==='char')go('song');else if(scene==='song')startSong();else if(scene==='results')startSong();return}
 if(scene==='char'&&(k==='ArrowLeft'||k==='ArrowRight')){sel.ch=(sel.ch+(k==='ArrowLeft'?3:1))%4;store.set('ffd-ch',sel.ch);blip(880,.05,'square',.04);e.preventDefault();return}
 if(scene==='song'){if(k==='ArrowUp'||k==='ArrowDown'){sel.song=(sel.song+(k==='ArrowUp'?3:1))%4;preview(SONGS[sel.song].id);e.preventDefault();return}if(k==='ArrowLeft'||k==='ArrowRight'){sel.diff=Math.max(0,Math.min(2,sel.diff+(k==='ArrowLeft'?-1:1)));store.set('ffd-diff',sel.diff);e.preventDefault();return}if(k==='Escape')go('char')}
 if(k==='Tab'){e.preventDefault();kbd=true;focus=(focus+(e.shiftKey?fbtns.length-1:1))%Math.max(1,fbtns.length)}});
addEventListener('keyup',e=>{if(e.code in KEYS)release(KEYS[e.code])});
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else ac.resume()});

// ---------- loop ----------
let lastT=performance.now();
function tick(){const n=performance.now(),dt=Math.min(.05,(n-lastT)/1000);lastT=n;update(dt);setTimeout(tick,8)}
fetch('charts.json').then(r=>r.json()).then(j=>{CHARTS=j});
tick();frame();
window.FFD={get G(){return G},get scene(){return scene},sel,press,release,fever,get now(){return songNow()},L:()=>L};
})();

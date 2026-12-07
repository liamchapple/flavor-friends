// Static server for the Kko-Kko's Kitchen Run microsite, plus a small leaderboard API.
// GET /api/scores -> top 10. POST /api/scores {n,t,c,h,d} -> saves a run, returns its rank and the top 10.
// Scores live in DATA_DIR/scores.json (a Railway volume at /data).
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const ROOT=path.join(__dirname,'public'),PORT=process.env.PORT||8080;
const DATA=process.env.DATA_DIR||(fs.existsSync('/data')?'/data':'/tmp'),DB=path.join(DATA,'scores.json');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.ico':'image/x-icon','.txt':'text/plain'};
const TOTAL_CRUMBS=78,MIN_TIME=25,MAX_TIME=3600,TOP=10;
const BAD_IN=['FUCK','SHIT','CUNT','NIGG','BITCH','PUSSY','WHORE','RAPIST','NAZI','HITLER','KKK','RETARD','ASSHOLE','FAGGOT'];
const BAD_WORD=['ASS','SEX','DICK','COCK','PISS','TWAT','WANK','PORN','SLUT','FAG','RAPE','TITS','CUM'];

let scores=[];try{scores=JSON.parse(fs.readFileSync(DB,'utf8'))}catch(e){scores=[]}
let saving=false,dirty=false;
function save(){if(saving){dirty=true;return}saving=true;const tmp=DB+'.tmp';fs.writeFile(tmp,JSON.stringify(scores),e=>{if(!e)fs.rename(tmp,DB,()=>{});saving=false;if(dirty){dirty=false;save()}})}
const score=r=>r.c*100+r.h*500+Math.max(0,Math.round(300-r.t))*10+(r.d||0);
const DANCE_MAX=1500; // 18 moves x 50 + 3 perfect x 100 + 3 speed x 100
const ranked=()=>scores.slice().sort((a,b)=>b.s-a.s||a.t-b.t||a.at-b.at);
const top=()=>ranked().slice(0,TOP).map(r=>({id:r.id,n:r.n,s:r.s,t:r.t,c:r.c}));
const hits=new Map();
function limited(ip){const now=Date.now(),w=(hits.get(ip)||[]).filter(t=>now-t<60000);w.push(now);hits.set(ip,w);return w.length>8}
function json(res,code,obj){res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(obj))}

function api(req,res){
  if(req.method==='GET')return json(res,200,{top:top()});
  if(req.method!=='POST')return res.writeHead(405).end();
  const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim();
  if(limited(ip))return json(res,429,{error:'TOO MANY TRIES. WAIT A MINUTE.'});
  let b='';req.on('data',c=>{b+=c;if(b.length>2000)req.destroy()});
  req.on('end',()=>{let j;try{j=JSON.parse(b)}catch(e){return json(res,400,{error:'BAD REQUEST'})}
    const n=String(j.n||'').toUpperCase().replace(/[^A-Z0-9 .'-]/g,'').replace(/\s+/g,' ').trim().slice(0,12);
    const t=+j.t,c=Math.round(+j.c),h=Math.round(+j.h),d=Math.round(+(j.d||0));
    if(n.length<2)return json(res,400,{error:'NAME NEEDS 2 TO 12 LETTERS'});
    const norm=n.replace(/0/g,'O').replace(/1/g,'I').replace(/3/g,'E').replace(/4/g,'A').replace(/5/g,'S'),flat=norm.replace(/[^A-Z]/g,''),words=norm.split(/[^A-Z]+/);
    if(BAD_IN.some(w=>flat.includes(w))||words.some(w=>BAD_WORD.includes(w)))return json(res,400,{error:'PICK ANOTHER NAME'});
    if(!(t>=MIN_TIME&&t<=MAX_TIME)||!(c>=0&&c<=TOTAL_CRUMBS)||!(h>=1&&h<=3)||!(d>=0&&d<=DANCE_MAX))return json(res,400,{error:'THAT RUN DOES NOT LOOK RIGHT'});
    const r={id:crypto.randomBytes(6).toString('hex'),n,t:Math.round(t*10)/10,c,h,d,at:Date.now()};r.s=score(r);
    scores.push(r);if(scores.length>5000)scores=ranked().slice(0,2000);save();
    const rank=ranked().findIndex(x=>x.id===r.id)+1;
    json(res,200,{id:r.id,rank,score:r.s,top:top()})})}

http.createServer((req,res)=>{const u=new URL(req.url,'http://x');
  if(u.pathname==='/api/scores')return api(req,res);
  if(req.method!=='GET'&&req.method!=='HEAD')return res.writeHead(405).end();
  let p=decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';
  const f=path.join(ROOT,path.normalize(p));if(!f.startsWith(ROOT))return res.writeHead(403).end();
  fs.stat(f,(err,st)=>{if(err||!st.isFile()){res.writeHead(404,{'content-type':'text/plain'});return res.end('Not found')}
    const ext=path.extname(f).toLowerCase(),h={'content-type':TYPES[ext]||'application/octet-stream','x-robots-tag':'noindex, nofollow','cache-control':ext==='.html'?'no-cache':'public, max-age=3600'};
    if(ext==='.html'&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){h['content-encoding']='gzip';h.vary='Accept-Encoding';res.writeHead(200,h);if(req.method==='HEAD')return res.end();return fs.createReadStream(f).pipe(zlib.createGzip()).pipe(res)}
    h['content-length']=st.size;res.writeHead(200,h);if(req.method==='HEAD')return res.end();fs.createReadStream(f).pipe(res)})
}).listen(PORT,()=>console.log('listening on '+PORT+', scores in '+DB));

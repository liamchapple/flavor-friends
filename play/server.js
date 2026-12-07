// Static server for the Kko-Kko's Kitchen Run microsite.
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const ROOT=path.join(__dirname,'public'),PORT=process.env.PORT||8080;
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.ico':'image/x-icon','.txt':'text/plain'};
http.createServer((req,res)=>{if(req.method!=='GET'&&req.method!=='HEAD')return res.writeHead(405).end();
  let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';
  const f=path.join(ROOT,path.normalize(p));if(!f.startsWith(ROOT))return res.writeHead(403).end();
  fs.stat(f,(err,st)=>{if(err||!st.isFile()){res.writeHead(404,{'content-type':'text/plain'});return res.end('Not found')}
    const ext=path.extname(f).toLowerCase(),h={'content-type':TYPES[ext]||'application/octet-stream','x-robots-tag':'noindex, nofollow','cache-control':ext==='.html'?'no-cache':'public, max-age=3600'};
    if(ext==='.html'&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){h['content-encoding']='gzip';h.vary='Accept-Encoding';res.writeHead(200,h);if(req.method==='HEAD')return res.end();return fs.createReadStream(f).pipe(zlib.createGzip()).pipe(res)}
    h['content-length']=st.size;res.writeHead(200,h);if(req.method==='HEAD')return res.end();fs.createReadStream(f).pipe(res)})
}).listen(PORT,()=>console.log('listening on '+PORT));

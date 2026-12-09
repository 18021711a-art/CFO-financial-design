import crypto from 'node:crypto';
const origins=new Set(['https://fd-cfo.ru','https://www.fd-cfo.ru','https://cfo.financial-design.workers.dev','https://18021711a-art.github.io']);
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(['fd-cfo.ru','www.fd-cfo.ru'].includes(url.hostname)&&['/','/index.html'].includes(url.pathname)&&['GET','HEAD'].includes(request.method)){
  const target=new URL('https://cfo.financial-design.workers.dev/');target.search=url.search;
  return new Response(null,{status:302,headers:{Location:target.href,'Cache-Control':'no-store'}});
 }
 if(url.pathname!=='/api/game-application')return env.ASSETS.fetch(request);
 const origin=request.headers.get('Origin'),allowed=origins.has(origin);
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
 if(allowed)headers['Access-Control-Allow-Origin']=origin;
 const json=(data,status=200)=>Response.json(data,{status,headers});
 if(!allowed)return json({error:'Недопустимый запрос'},403);
 if(request.method==='OPTIONS'){
  if(request.headers.get('Access-Control-Request-Method')!=='POST'||(request.headers.get('Access-Control-Request-Headers')||'').split(',').some(h=>h.trim()&&h.trim().toLowerCase()!=='content-type'))return json({error:'Недопустимый запрос'},403);
  return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'}});
 }
 if(request.method!=='POST')return json({error:'Недопустимый запрос'},405);
 if(!(request.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return json({error:'Недопустимый запрос'},403);
 if(typeof env.APPLICATION_PROXY_SECRET!=='string')return json({error:'Приём заявок временно недоступен'},503);
 try{
  const raw=await request.text();if(raw.length>6000)return json({error:'Слишком длинная заявка'},413);
  let data;try{data=JSON.parse(raw)}catch{return json({error:'Не удалось прочитать заявку. Обновите страницу и повторите отправку.'},400)}
  const payload=JSON.stringify({data,ip:request.headers.get('CF-Connecting-IP')||'unknown',timestamp:Date.now()}),signature=crypto.createHmac('sha256',env.APPLICATION_PROXY_SECRET).update(payload).digest('hex');
  const response=await env.GAME_APPLICATIONS.fetch('https://application.internal/api/application',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload,signature}),signal:AbortSignal.timeout(15000)});
  return json(await response.json(),response.status);
 }catch{return json({error:'Сервер не ответил. Повторите отправку, данные формы сохранены.'},503)}
}};

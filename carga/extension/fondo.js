const T={Carrefour:"www.carrefour.com.ar","Día":"diaonline.supermercadosdia.com.ar","Changomás":"www.masonline.com.ar",Vea:"www.vea.com.ar",Jumbo:"www.jumbo.com.ar",Disco:"www.disco.com.ar"};
const APP="https://andrescocco97-maker.github.io/changuito/",deApp=s=>(s.url||"").startsWith(APP),dePag=s=>{try{return Object.entries(T).find(([,h])=>h===new URL(s.url).hostname)}catch(e){return null}};
const lee=async k=>(await chrome.storage.session.get(k))[k],pone=(k,v)=>chrome.storage.session.set({[k]:v});
// solo consultas públicas de precios y productos
const RUTA=/^\/(api\/catalog_system\/pub\/products\/search|api\/io\/_v\/api\/intelligent-search\/product_search\/?|api\/checkout\/pub\/regions|api\/checkout\/pub\/orderForms\/simulation)$/;
async function traer(m){const h=T[m.s],u=new URL("https://"+h+m.ruta);if(!h||u.hostname!==h||!RUTA.test(u.pathname))return{error:"no permitido"};
 const r=await fetch(u,{method:m.cuerpo?"POST":"GET",credentials:"omit",headers:{"Content-Type":"application/json"},body:m.cuerpo?JSON.stringify(m.cuerpo):undefined,signal:AbortSignal.timeout(25000)});return r.ok||r.status===206?{json:await r.json()}:{error:r.status}}
chrome.runtime.onMessage.addListener((m,s,ok)=>{(async()=>{
 if(m.t==="traer"&&deApp(s))return traer(m);
 if(m.t==="version"&&deApp(s))return{v:chrome.runtime.getManifest().version};
 if(m.t==="cargar"&&deApp(s)){const h=T[m.s];if(!h||!Array.isArray(m.L)||m.L.length>150||!m.L.every(x=>/^\d{1,12}$/.test(x.id)&&x.n>0&&x.n<100))return{error:"lista"};
  const t=await chrome.tabs.create({url:"https://"+h+"/"});await pone("c"+t.id,{s:m.s,L:m.L.map(x=>({id:x.id,n:+x.n})),D:m.D||{},app:s.tab.id,ts:Date.now()});return{ok:1}}
 const p=dePag(s);if(!p||!s.tab)return null;const k="c"+s.tab.id,c=await lee(k);if(!c||T[c.s]!==p[1]||Date.now()-c.ts>45*6e4)return null;
 if(m.t==="hola"){if(c.listo){if(c.visto)return null;c.visto=1;await pone(k,c);return{txt:c.txt}}
  await chrome.scripting.executeScript({target:{tabId:s.tab.id},world:"MAIN",files:["motor.js"]});await chrome.scripting.executeScript({target:{tabId:s.tab.id},world:"MAIN",func:(L,D)=>window.__chgCargar(L,true,D),args:[c.L,{...c.D,sigue:1}]});return null}
 if(m.t==="estado"){c.txt=m.txt;if(m.fin&&m.f==="listo"){c.listo=1;c.D={}}await pone(k,c);chrome.tabs.sendMessage(c.app,{t:"estado",s:c.s,f:m.f,txt:m.txt,fin:m.fin,total:m.total,falta:m.falta}).catch(()=>{})}
 return null})().then(ok,e=>ok({error:String(e&&e.message||e)}));return true});
chrome.tabs.onRemoved.addListener(id=>chrome.storage.session.remove("c"+id));

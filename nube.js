// Versión instalable: cuenta de Google, datos compartidos, fotos (Gemini) y guardias del calendario.
const V="https://www.gstatic.com/firebasejs/13.5.1/firebase-";
const listo=v=>window.__listo(v);
(async()=>{
const [A,C,AU,F,AI]=await Promise.all(["app","app-check","auth","firestore","ai"].map(n=>import(V+n+".js")));
const app=A.initializeApp({apiKey:"AIzaSyA6-T26xGjT-4jfXATPvuxhPf_3WJb7J7g",authDomain:"changuito-casa.firebaseapp.com",projectId:"changuito-casa",storageBucket:"changuito-casa.firebasestorage.app",messagingSenderId:"908683856359",appId:"1:908683856359:web:83fb999c77cfb21a61d542"});
C.initializeAppCheck(app,{provider:new C.ReCaptchaEnterpriseProvider("6LcEu1UuAAAAAJCOQEGC8PJDMD5hiJt7LKhfRiaw"),isTokenAutoRefreshEnabled:true});
const auth=AU.getAuth(app);
const fs=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
const prov=()=>{const p=new AU.GoogleAuthProvider();return p};

// ---- fotos y recetas con Gemini (plan gratis)
const ai=AI.getAI(app,{backend:new AI.GoogleAIBackend()});
async function parte(f){const im=await createImageBitmap(f),k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement("canvas");
 c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);
 return{inlineData:{mimeType:"image/jpeg",data:c.toDataURL("image/jpeg",.85).split(",")[1]}}}
const sample={limits:async()=>({images:true}),json:async(texto,o={})=>{const partes=[texto,...await Promise.all((o.images||[]).map(parte))];let error;
 const ms=["gemini-3.8-flash","gemini-3.5-flash-lite"];if(o.rapido)ms.reverse();
 for(const model of ms)try{const r=await AI.getGenerativeModel(ai,{model,generationConfig:{responseMimeType:"application/json"}},{timeout:60000}).generateContent(partes);return JSON.parse(r.response.text())}catch(e){error=e;console.warn("Gemini",model,e.message)}
 throw error}};

// ---- calendario: lee las guardias y, si activan los avisos, pone y saca sus propios eventos
async function fichaCal(escribe,solo){const c=escribe?"chg_calw":"chg_cal";try{const g=JSON.parse(sessionStorage[c]);if(Date.now()-g.t<50*6e4)return g.k}catch(e){}
 if(solo||!navigator.userActivation?.isActive)throw new Error("sin toque");
 const p=prov();p.addScope("https://www.googleapis.com/auth/calendar.events"+(escribe?".owned":".readonly"));if(auth.currentUser)p.setCustomParameters({login_hint:auth.currentUser.email});
 const r=await AU.signInWithPopup(auth,p),k=AU.GoogleAuthProvider.credentialFromResult(r).accessToken;sessionStorage[c]=JSON.stringify({k,t:Date.now()});return k}
const ZONA="America/Argentina/Buenos_Aires";
const mcp={callTool:async(_s,t,a)=>{const k=await fichaCal(a.escribe,a.solo),U="https://www.googleapis.com/calendar/v3/calendars/primary/events",H={Authorization:"Bearer "+k,"Content-Type":"application/json"};let r;
 if(t==="create_event")r=await fetch(U,{method:"POST",headers:H,body:JSON.stringify({summary:a.summary,description:a.description,start:{dateTime:a.startTime,timeZone:ZONA},end:{dateTime:a.endTime,timeZone:ZONA},transparency:"transparent",reminders:{useDefault:false,overrides:a.overrideReminders}})});
 else if(t==="delete_event"){r=await fetch(U+"/"+encodeURIComponent(a.eventId),{method:"DELETE",headers:H});if(r.ok||r.status===404||r.status===410)return{payload:{}}}
 else if(t==="list_events")r=await fetch(U+"?"+new URLSearchParams({timeMin:a.startTime+"-03:00",timeMax:a.endTime+"-03:00",q:a.fullText,maxResults:String(a.pageSize||100),singleEvents:"true",orderBy:"startTime"}),{headers:H});
 else throw new Error("no disponible");
 if(!r.ok){sessionStorage.removeItem(a.escribe?"chg_calw":"chg_cal");throw new Error("calendario "+r.status)}const j=await r.json();return{payload:t==="list_events"?{events:j.items||[]}:j}}};

// ---- datos: un documento por casa (casas/{dueño}), con los campos estado3, extras, marcas y pedido
let ref=null,datos={},hay=false;const oyentes=new Set();
const tope=p=>Promise.race([p,new Promise(r=>setTimeout(r,4000))]);
function base(){const corto=ruta=>ruta.split("/");
 return{doc:ruta=>{const[col,id]=corto(ruta),campo=col==="casa"?new F.FieldPath(id):new F.FieldPath(col,id),lee=()=>{const v=col==="casa"?datos[id]:datos[col]?.[id];return{exists:v!=null,data:()=>col==="casa"?{json:v}:v}};
   return{get:async()=>lee(),set:o=>tope(F.updateDoc(ref,campo,col==="casa"?o.json:o)),delete:()=>tope(F.updateDoc(ref,campo,F.deleteField())),
    onSnapshot:ok=>{let antes;const f=()=>{const x=lee(),j=JSON.stringify(x.exists?x.data():null);if(j!==antes){antes=j;ok(x)}};oyentes.add(f);if(hay)f()}}},
  collection:col=>({onSnapshot:ok=>{let antes;const f=()=>{const m=datos[col]||{},j=JSON.stringify(m);if(j!==antes){antes=j;ok({docs:Object.values(m).map(v=>({data:()=>v}))})}};oyentes.add(f);if(hay)f()}})}}
async function invitacion(u){try{const q=await F.getDocs(F.query(F.collection(fs,"casas"),F.where("invitados","array-contains",u.email)));
 const otra=q.docs.find(d=>d.id!==u.uid);if(!otra||localStorage["chg_casa_"+otra.id])return;
 const si=confirm((otra.data().dueno||"Alguien")+" te compartió su casa. ¿Usar esa lista y ese menú?");localStorage["chg_casa_"+otra.id]=si?"si":"no";
 if(si){localStorage.chg_casa_sel=otra.id;location.reload()}}catch(e){console.warn("invitación",e.message)}}
async function abrir(u){ref=F.doc(fs,"casas",localStorage.chg_casa_sel||u.uid);
 let x;try{x=await F.getDocFromCache(ref)}catch(e){}
 if(!x?.exists())try{x=await F.getDoc(ref)}catch(e){x=null;if(localStorage.chg_casa_sel){localStorage.removeItem("chg_casa_sel");location.reload()}}
 if(!x)return null;
 if(!x.exists()){let extras={};try{extras=JSON.parse(localStorage.chg_ex)||{}}catch(e){}let fotos={};try{fotos=JSON.parse(localStorage.chg_fot)||{}}catch(e){}await F.setDoc(ref,{dueno:u.email,invitados:[],extras,fotos});x=await F.getDoc(ref)}
 datos=x.data();hay=true;
 F.onSnapshot(ref,s=>{if(!s.exists())return;datos=s.data();oyentes.forEach(f=>f())},e=>{console.warn("sin acceso",e.message);if(localStorage.chg_casa_sel){localStorage.removeItem("chg_casa_sel");location.reload()}});
 invitacion(u);return base()}

const usuario=await new Promise(r=>{const fin=AU.onAuthStateChanged(auth,u=>{fin();r(u)})});
let db=null;if(usuario)try{db=await abrir(usuario)}catch(e){console.warn("nube",e.message)}
listo({db,sample,mcp});

// ---- pantalla: botón de entrada y tarjeta de la cuenta
const entrar=()=>AU.signInWithPopup(auth,prov()).then(()=>location.reload()).catch(e=>{if(!/popup-closed|cancelled/.test(e.code||""))alert("No se pudo entrar: "+(e.code||e.message))});
const boton='<button class="p ancho" data-nube="entrar" style="margin:8px 0 14px">Entrar con Google</button>';
const vP=vPerfil;vPerfil=()=>{if(!usuario)return vP();const mia=ref?.id===usuario.uid,inv=datos.invitados||[];
 return vP()+`<div class="card"><p style="padding-top:12px"><b>Tu cuenta</b></p><p class="m">${esc(usuario.email)}${mia?"":" · usando la casa de "+esc(datos.dueno||"otra persona")}</p>${mia?`${inv.map(m=>`<div class="row"><div class="g">${esc(m)}</div><button data-nube="quitar" data-m="${esc(m)}">Quitar</button></div>`).join("")}<p class="m">Compartir la casa con (su Gmail)</p><div class="act"><input type="email" id="invmail" class="g" placeholder="nombre@gmail.com"><button data-nube="invitar">Invitar</button></div>`:""}<div class="act"><button data-nube="salir">Cerrar sesión</button></div></div>`};
const dr=draw;draw=()=>{dr();if(ready&&!usuario&&$("#app")&&!$("#app [data-nube=entrar]")&&!(cocina&&paso>=0))$("#app").insertAdjacentHTML("afterbegin",boton)};
document.addEventListener("click",async e=>{const b=e.target.closest("[data-nube]");if(!b)return;const a=b.dataset.nube;
 if(a==="entrar")return entrar();
 if(a==="salir"){await AU.signOut(auth);for(const k of ["chg3","chg2","chg_ex","chg_fot","chg_coc","chg_casa_sel"])localStorage.removeItem(k);sessionStorage.clear();return location.reload()}
 const m=(a==="quitar"?b.dataset.m:$("#invmail").value.trim().toLowerCase());if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m))return;
 await tope(F.updateDoc(ref,{invitados:a==="quitar"?F.arrayRemove(m):F.arrayUnion(m)}));setTimeout(draw,300)});
if(ready)draw();
})().catch(e=>{console.warn("nube",e.message);listo({})});

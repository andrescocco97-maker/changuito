// Carga una lista en el carrito del súper, desde su propia página y con la cuenta de quien compra. Nunca paga.
(function(L,ui,D){D=D||{};
 if(window.__chg&&!window.__chg.fin)return;
 const S=window.__chg={f:"inicio",txt:"Preparando la carga…",ok:0,de:L.length,fin:false,ya:false},A="/api/checkout/pub/orderForm",dormir=t=>new Promise(r=>setTimeout(r,t));
 const exige=/(vea|jumbo|disco)\.com\.ar$/.test(location.hostname); // estos piden entrar a la cuenta antes de cargar
 let caja=null;const di=(f,txt)=>{S.f=f;S.txt=txt;try{window.postMessage({chg:"estado",f,txt,fin:S.fin,total:S.total||0,falta:S.falta||""},location.origin)}catch(e){}if(!ui)return;if(!caja||!caja.isConnected){caja=document.createElement("div");caja.style.cssText="position:fixed;z-index:2147483647;left:12px;right:12px;bottom:12px;max-width:480px;margin:auto;background:#1E1420;color:#F8EFE6;font:500 16px/1.35 system-ui;padding:14px 16px;border-radius:14px;box-shadow:0 6px 24px #0008";(document.body||document.documentElement).appendChild(caja)}caja.textContent=txt};
 const g=async(u,b)=>{const r=await fetch(u,{method:b?"POST":"GET",credentials:"include",headers:{"Content-Type":"application/json"},body:b?JSON.stringify(b):undefined,signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(r.status);return r.json()};
 const firma=o=>[o.loggedIn,o.salesChannel,o.shippingData?.address?.postalCode,(o.shippingData?.selectedAddresses||[]).length].join("|");
 const sinS=i=>/withoutStock|unavailable/i.test(i.availability||""),pues=(o,id)=>(o.items||[]).filter(i=>i.id===id).reduce((a,i)=>a+i.quantity,0);
 // lo que el súper marca sin stock no cuenta como cargado, aunque figure en el carrito
 const hay=(o,id)=>(o.items||[]).filter(i=>i.id===id&&!sinS(i)).reduce((a,i)=>a+i.quantity,0);
 let toques=0,prox=0;const login=()=>[...document.querySelectorAll('[class*="vtex-login"] input,[class*="vtex-login"] [class*="ptionsListItem"],input[type="password"]')].some(x=>x.offsetParent);
 const entrar=()=>{di("entrar",exige?"Entrá a tu cuenta (ícono de la persona). Es una sola vez: después sigo solo hasta el pago.":"Entrá a tu cuenta. Es una sola vez: después sigo solo hasta el pago.");
  if(!exige){let ya;try{ya=sessionStorage.chglog;sessionStorage.chglog=1}catch(e){}if(!ya&&!/login/.test(location.pathname)&&!login())setTimeout(()=>location.href="/login?returnUrl=%2F",1800);return}
  // en estos el ingreso es una ventana de la misma página, que tarda en responder: se insiste hasta que se ve
  if(!prox)prox=Date.now()+5000;if(toques>=4||Date.now()<prox||login())return;const b=[...document.querySelectorAll('[class*="--trigger-login"]')].find(x=>x.offsetParent)||[...document.querySelectorAll('[class*="vtex-login"] button')].find(x=>x.offsetParent);if(b){toques++;prox=Date.now()+9000;(b.tagName==="BUTTON"?b:b.querySelector("button,[role=button],p")||b).click()}};
 const igual=(a,b)=>String(a||"").toLowerCase().replace(/[^a-z0-9]/g,"")===String(b||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 // Jumbo, Vea y Disco anotan los retiros en tienda como si fueran envíos: se miran por el nombre
 const envio=z=>z.deliveryChannel==="delivery"&&!/reti|pick/i.test(z.id);
 const mias=o=>[...(o.shippingData?.availableAddresses||[]),...(o.shippingData?.selectedAddresses||[])].filter(a=>a&&a.street&&a.addressType!=="search"&&a.addressType!=="pickup");
 const geoDe=a=>a&&(a.geoCoordinates||[]).length===2?a.geoCoordinates:D.geo;
 // la dirección de entrega: la de la zona elegida en Changuito o, si no hay zona, la última que usó en el súper
 function destino(o){const t=mias(o);if(!D.cp)return(o.shippingData?.selectedAddresses||[]).find(x=>t.includes(x))||t[0];
  const a=t.find(a=>String(a.postalCode).replace(/\D/g,"")===String(D.cp)&&(!D.num||igual(a.number,D.num)));if(a||!D.calle||!D.num)return a;const q=o.clientProfileData||{};
  return{addressType:"residential",receiverName:D.quien||[q.firstName,q.lastName].filter(Boolean).join(" ")||null,postalCode:String(D.cp),city:D.ciudad||"",state:D.prov||"",country:"ARG",street:D.calle,number:String(D.num),neighborhood:D.ciudad||"",complement:D.piso||"",reference:null,...(exige&&D.geo?{geoCoordinates:D.geo}:{})}}
 // qué sucursal envía a esa dirección: se les pregunta a todas juntas
 const SC={"www.jumbo.com.ar":32,"www.vea.com.ar":34,"www.disco.com.ar":33}[location.hostname];let suc="";
 async function sucursal(a){const geo=geoDe(a),cp=String(a?.postalCode||D.cp||"");if(!geo||!cp)return D.suc||"";const k=`chgsuc|${cp}|${geo}`;try{if(sessionStorage[k])return sessionStorage[k]}catch(e){}
  const se=(await g(`/api/checkout/pub/regions?country=ARG&postalCode=${cp}&sc=${SC}`)).flatMap(z=>(z.sellers||[]).map(x=>x.id)),c={};
  for(const x of L.slice(0,6)){const o=await g(`/api/checkout/pub/orderForms/simulation?sc=${SC}`,{items:se.map(s=>({id:x.id,quantity:1,seller:s})),country:"ARG",postalCode:cp,geoCoordinates:geo}).catch(()=>null);for(const l of o?.logisticsInfo||[])if(l.slas.some(envio)){const s=o.items[l.itemIndex].seller;c[s]=(c[s]||0)+1}if(Object.keys(c).length>0&&Object.values(c).some(n=>n>1))break}
  const m=Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||"";try{if(m)sessionStorage[k]=m}catch(e){}return m||"no"}
 // entrega: la dirección de su cuenta (o la que cargó en Changuito) y el primer horario libre
 async function entrega(o){const id=o.orderFormId,a=destino(o);
  if(!a)return{falta:"dirección"};
  o=await g(`${A}/${id}/attachments/shippingData`,{selectedAddresses:[a]});
  const li=o.shippingData?.logisticsInfo||[],en=li.map(x=>(x.slas||[]).filter(envio).sort((p,q)=>p.price-q.price)[0]),sin=li.filter((x,i)=>!en[i]).map(x=>o.items[x.itemIndex]?.name).filter(Boolean);
  if(!en.some(Boolean))return{o,a,nada:true};
  const con=en.filter(z=>z&&(z.availableDeliveryWindows||[]).length);let v=null;if(con.length){const c=con[0].availableDeliveryWindows.filter(w=>new Date(w.startDateUtc)-AHORA>0&&con.every(z=>z.availableDeliveryWindows.some(y=>y.startDateUtc===w.startDateUtc)));v=(D.dia>=0&&c.find(w=>new Date(w.startDateUtc).getUTCDay()===+D.dia&&new Date(w.startDateUtc)-AHORA<8*864e5))||c[0]||null}
  const s0=(o.shippingData.selectedAddresses||[])[0]||{},sel={...s0,...Object.fromEntries(Object.entries(a).filter(([,x])=>x!=null&&x!=="")),addressId:s0.addressId||a.addressId};
  o=await g(`${A}/${id}/attachments/shippingData`,{selectedAddresses:[sel],logisticsInfo:li.map((x,i)=>({itemIndex:x.itemIndex,addressId:sel.addressId,selectedSla:en[i]?en[i].id:null,selectedDeliveryChannel:en[i]?"delivery":null,deliveryWindow:en[i]&&v&&(en[i].availableDeliveryWindows||[]).find(w=>w.startDateUtc===v.startDateUtc)||null}))});
  // Carrefour anota aparte cómo se entrega; es lo mismo que guarda su propia página al elegirlo
  if(/carrefour/.test(location.hostname)){try{const r=await fetch(`${A}/${id}/customData/region-data`,{method:"PUT",credentials:"include",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({pickupFriendlyName:"null",selectedDeliveryChannel:"delivery",salesChannel:String(o.salesChannel||"1"),regionLocatorStatus:"finished",regionId:"null",selectedAddress:JSON.stringify((o.shippingData.selectedAddresses||[])[0]||sel)})});if(r.ok)o=await r.json();localStorage.selectedDeliveryChannel="delivery";localStorage.activeDeliveryChannel="delivery"}catch(e){}}
  return{o,a:sel,v,sin}}
 const AHORA=Date.now()-3*36e5;
 const cuando=v=>{const a=new Date(v.startDateUtc),b=new Date(v.endDateUtc),h=x=>x.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"UTC"});return a.toLocaleDateString("es-AR",{weekday:"long",day:"numeric",month:"numeric",timeZone:"UTC"})+" de "+h(a)+" a "+h(b)};
 async function poner(o){const id=o.orderFormId;
  for(let p=0;p<L.length;p+=8){const t=L.slice(p,p+8),sube=[],suma=[];
   for(const x of t){const i=o.items.findIndex(i=>i.id===x.id);if(i>=0&&suc&&o.items[i].seller!==suc){sube.push({index:i,quantity:0});suma.push({id:x.id,quantity:x.n,seller:suc})}else if(i>=0){const p=pues(o,x.id);if(p!==x.n&&!sinS(o.items[i]))sube.push({index:i,quantity:Math.max(0,o.items[i].quantity+x.n-p)})}else suma.push({id:x.id,quantity:x.n,seller:suc||x.v||"1"})}
   if(sube.length)o=await g(`${A}/${id}/items/update`,{orderItems:sube});
   if(suma.length)o=await g(`${A}/${id}/items`,{orderItems:suma});
   S.ok=L.filter(x=>hay(o,x.id)>=x.n).length;di("cargando",`Cargando… ${S.ok} de ${L.length}`)}
  return o}
 // Carrefour solo deja pagar si se entra con el botón "Continuar" de su propio carrito: se toca ese y se sigue en la página que abre
 const cf=/carrefour/.test(location.hostname),PASO="chgpaso",paso=()=>{try{const p=JSON.parse(sessionStorage[PASO]||"null");return p&&Date.now()-p.ts<6e5&&p.l===JSON.stringify(L)?p:null}catch(e){return null}};
 const aPagar=()=>/^\/checkout/.test(location.pathname);
 async function continuar(){di("entrega","Pasando al pago…");for(let i=0,visto=0;i<90;i++){const b=[...document.querySelectorAll("#proceed-to-checkout")].find(x=>x.offsetParent&&!x.disabled);if(b){if(visto%18===5)b.click();visto++}await dormir(1000);if(i===44)try{const p=paso();if(p&&!p.r){p.r=1;sessionStorage[PASO]=JSON.stringify(p);location.href="/?openMinicart";return}}catch(e){}}
  S.fin=true;S.total=paso()?.t||0;try{delete sessionStorage[PASO]}catch(e){}di("listo","El carrito está cargado. Tocá “Continuar”, elegí el horario y pagá.")}
 (async()=>{let antes=null,fallas=0,vueltas=0;const viene=cf?(aPagar()&&/orderFormId=/.test(location.search)?{t:0}:paso()):null;if(viene&&!aPagar())return continuar();
  for(;;){let o;try{o=await g(A)}catch(e){if(++fallas>40){di("error","La página del súper no responde. Cerrá y probá de nuevo.");return}await dormir(3000);continue}
   if(exige&&!o.loggedIn){entrar();await dormir(2500);continue}
   if(viene){const id=new URLSearchParams(location.search).get("orderFormId");if(id&&/^[a-f0-9]{32}$/.test(id))try{o=await g(`${A}/${id}`)}catch(e){}try{delete sessionStorage[PASO]}catch(e){}S.ok=L.filter(x=>hay(o,x.id)>=x.n).length}
   else{
   const f=firma(o);if(f===antes&&!S.ya&&++vueltas%5){await dormir(2500);continue}antes=f;S.ya=false;vueltas=0;const tenia=L.filter(x=>hay(o,x.id)>0).length;
   if(exige&&!suc){di("cargando","Buscando la sucursal que te entrega…");const a=destino(o);suc=await sucursal(a).catch(()=>D.suc||"");if(suc==="no"){S.fin=true;di("error",`Este súper no hace envíos a ${a?.city||D.ciudad||"esa dirección"}. Elegí otro en Changuito.`);return}}
   di("cargando",`Cargando… 0 de ${L.length}`);try{o=await poner(o)}catch(e){if(++fallas>5){di("error","El súper rechazó la carga. Probá de nuevo en un rato.");return}antes=null;await dormir(3000);continue}
   const tiene=L.filter(x=>hay(o,x.id)>0).length,sinEntrega=exige&&o.salesChannel==="1"&&!o.shippingData?.address;
   if(L.length&&(!tiene||(sinEntrega&&tiene===tenia&&tiene<L.length))){di("entrega","Elegí el método de entrega en la página. Después sigo solo.");continue}
   }
   // sin stock: se sacan del carrito, porque traban el pago
   const fuera=o.items.map((i,n)=>sinS(i)&&L.some(x=>x.id===i.id)?{index:n,quantity:0}:0).filter(Boolean);
   const mal=L.filter(x=>hay(o,x.id)<x.n),nom=[];for(const x of mal.slice(0,12)){let n=x.id;try{const r=await g(`/api/catalog_system/pub/products/search?fq=skuId:${x.id}`);n=r[0]?.productName||n}catch(e){}nom.push(n+(hay(o,x.id)?` (hay ${hay(o,x.id)} de ${x.n})`:""))}
   const falta_=mal.map(x=>x.id+"."+(x.n-hay(o,x.id))).join("_");
   if(fuera.length)try{o=await g(`${A}/${o.orderFormId}/items/update`,{orderItems:fuera})}catch(e){}
   const falto=nom.length?" Faltó: "+nom.join(", ")+".":"";
   if(!o.loggedIn&&!D.anon){S.ok=L.filter(x=>hay(o,x.id)>=x.n).length;entrar();S.txt=`${S.ok} de ${L.length} en el carrito. `+S.txt;if(caja)caja.textContent=S.txt;await dormir(3000);continue}
   di("entrega","Poniendo tu dirección y el horario…");let e={};
   // en el pago, la página también escribe en el carrito al abrir: se la deja terminar y, si igual se cruzan, se reintenta
   if(viene)await dormir(6000);
   for(let i=0;i<3;i++){try{e=await entrega(o);if(e.o)o=e.o;break}catch(x){e={falta:"entrega"};await dormir(3000);try{o=await g(`${A}/${o.orderFormId}`)}catch(y){}}}
   if(e.nada){S.fin=true;di("error",`Este súper no entrega en ${e.a.city||"esa dirección"}. Elegí otro en Changuito.`);return}
   if(cf&&!viene&&!e.falta&&D.sigue){try{sessionStorage[PASO]=JSON.stringify({ts:Date.now(),l:JSON.stringify(L),t:Math.round(o.value/100)})}catch(x){}di("entrega","Pasando al pago…");await dormir(600);location.href="/?openMinicart";return}
   S.faltan=nom;S.falta=falta_;S.total=Math.round(o.value/100);S.carrito=o.items.length;
   let p=o.clientProfileData;const U=D.yo;if(U&&U.email&&!(p&&p.firstName&&p.document&&p.phone)){try{o=await g(`${A}/${o.orderFormId}/attachments/clientProfileData`,{email:(o.loggedIn&&p&&p.email)||U.email,firstName:U.nombre,lastName:U.apellido,documentType:"dni",document:String(U.dni).replace(/\D/g,""),phone:"+54"+String(U.tel).replace(/\D/g,"").replace(/^(54|0)/,""),isCorporate:false});p=o.clientProfileData}catch(e){}}
   const datos=p&&p.firstName&&p.document&&p.phone;
   const t=`${L.length-mal.length} de ${L.length} cargados.${falto}${e.sin?.length?" No llegan a tu zona: "+e.sin.join(", ")+".":""}`;
   S.fin=true;
   if(e.falta)di("listo",t+` Total $${S.total.toLocaleString("es-AR")}. ${e.falta==="entrega"?"Elegí la entrega y pagá.":"Falta tu dirección: cargala en el súper, queda guardada."}`);
   else di("listo",t+` Va a ${e.a.street} ${e.a.number||""}${e.v?", "+cuando(e.v):""}. Total $${S.total.toLocaleString("es-AR")} con envío. ${cf&&!viene?"Tocá “Continuar”, revisá el horario y pagá.":datos?(viene?"Confirmá la entrega, elegí quién recibe y pagá.":"Revisá y pagá."):"Completá tus datos una vez y pagá."}`);
   S.fase=e.falta||!datos?"datos":"pago";
   await dormir(ui?2500:4000);if(cf&&!viene){location.href="/?openMinicart";return}if(viene){try{if(!localStorage.withoutStock)localStorage.withoutStock="S"}catch(x){}location.hash=e.falta?"#/shipping":datos?"#/payment":"#/profile";location.reload();return}location.href=e.falta?"/checkout/#/shipping":datos?"/checkout/#/payment":"/checkout/#/profile";return}
 })().catch(()=>{S.fin=true;di("error","Se cortó la carga. Tocá “Cargar de nuevo” o volvé a cargar desde Changuito.")})
})

// Carga una lista en el carrito del súper, desde su propia página y con la cuenta de quien compra. Nunca paga.
(function(L,ui){
 if(window.__chg&&!window.__chg.fin)return;
 const S=window.__chg={f:"inicio",txt:"Preparando la carga…",ok:0,de:L.length,fin:false,ya:false},A="/api/checkout/pub/orderForm",dormir=t=>new Promise(r=>setTimeout(r,t));
 const exige=/(vea|jumbo|disco)\.com\.ar$/.test(location.hostname); // estos piden entrar a la cuenta antes de cargar
 let caja=null;const di=(f,txt)=>{S.f=f;S.txt=txt;if(!ui)return;if(!caja||!caja.isConnected){caja=document.createElement("div");caja.style.cssText="position:fixed;z-index:2147483647;left:12px;right:12px;bottom:12px;max-width:480px;margin:auto;background:#1E1420;color:#F8EFE6;font:500 16px/1.35 system-ui;padding:14px 16px;border-radius:14px;box-shadow:0 6px 24px #0008";document.body.appendChild(caja)}caja.textContent=txt};
 const g=async(u,b)=>{const r=await fetch(u,{method:b?"POST":"GET",credentials:"include",headers:{"Content-Type":"application/json"},body:b?JSON.stringify(b):undefined});if(!r.ok)throw new Error(r.status);return r.json()};
 const firma=o=>[o.loggedIn,o.salesChannel,o.shippingData?.address?.postalCode,(o.shippingData?.selectedAddresses||[]).length].join("|");
 const hay=(o,id)=>(o.items||[]).filter(i=>i.id===id).reduce((a,i)=>a+i.quantity,0);
 async function poner(o){const id=o.orderFormId;
  for(let p=0;p<L.length;p+=8){const t=L.slice(p,p+8),sube=[],suma=[];
   for(const x of t){const i=o.items.findIndex(i=>i.id===x.id);if(i>=0){if(hay(o,x.id)<x.n)sube.push({index:i,quantity:o.items[i].quantity+x.n-hay(o,x.id)})}else suma.push({id:x.id,quantity:x.n,seller:x.v||"1"})}
   if(sube.length)o=await g(`${A}/${id}/items/update`,{orderItems:sube});
   if(suma.length)o=await g(`${A}/${id}/items`,{orderItems:suma});
   S.ok=L.filter(x=>hay(o,x.id)>=x.n).length;di("cargando",`Cargando… ${S.ok} de ${L.length}`)}
  return o}
 (async()=>{let antes=null,fallas=0,vueltas=0;
  for(;;){let o;try{o=await g(A)}catch(e){if(++fallas>40){di("error","La página del súper no responde. Cerrá y probá de nuevo.");return}await dormir(3000);continue}
   if(exige&&!o.loggedIn){di("entrar","Entrá a tu cuenta del súper. Después sigo solo.");await dormir(2500);continue}
   const f=firma(o);if(f===antes&&!S.ya&&++vueltas%5){await dormir(2500);continue}antes=f;S.ya=false;vueltas=0;const tenia=L.filter(x=>hay(o,x.id)>0).length;
   di("cargando",`Cargando… 0 de ${L.length}`);try{o=await poner(o)}catch(e){if(++fallas>5){di("error","El súper rechazó la carga. Probá de nuevo en un rato.");return}antes=null;await dormir(3000);continue}
   const tiene=L.filter(x=>hay(o,x.id)>0).length,sinEntrega=exige&&o.salesChannel==="1"&&!o.shippingData?.address;
   if(!tiene||(sinEntrega&&tiene===tenia&&tiene<L.length)){di("entrega","Elegí el método de entrega en la página. Después sigo solo.");continue}
   const mal=L.filter(x=>hay(o,x.id)<x.n),nom=[];for(const x of mal.slice(0,12)){let n=x.id;try{const r=await g(`/api/catalog_system/pub/products/search?fq=skuId:${x.id}`);n=r[0]?.productName||n}catch(e){}nom.push(n+(hay(o,x.id)?` (hay ${hay(o,x.id)} de ${x.n})`:""))}
   S.faltan=nom;S.total=Math.round(o.value/100);S.carrito=o.items.length;S.fin=true;
   di("listo",`${S.ok} de ${L.length} cargados${nom.length?". Faltó: "+nom.join(", "):""}. Total $${S.total.toLocaleString("es-AR")}.`);
   try{sessionStorage.chgfin=S.txt}catch(e){}
   await dormir(ui?2500:4000);location.href="/checkout/#/cart";return}
 })()
})

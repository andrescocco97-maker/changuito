// une la página de Changuito con la extensión
document.documentElement.dataset.chgExt="1";
window.addEventListener("message",e=>{if(e.source!==window||e.origin!==location.origin||!e.data||e.data.chg!=="pide")return;const{id,que}=e.data;
 chrome.runtime.sendMessage(que,r=>window.postMessage({chg:"da",id,r:chrome.runtime.lastError?{error:"extensión"}:r},location.origin))});
chrome.runtime.onMessage.addListener(m=>{if(m&&m.t==="estado")window.postMessage({chg:"estado",...m},location.origin)});

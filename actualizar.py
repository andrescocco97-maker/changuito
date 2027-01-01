# Precio y promos (llevando 2, 3 y 4) de toda la lista habitual -> rapido.js. Solo usa curl.
import json,subprocess,time,datetime
from concurrent.futures import ThreadPoolExecutor
H={"Carrefour":("www.carrefour.com.ar",1),"Día":("diaonline.supermercadosdia.com.ar",1),"Jumbo":("www.jumbo.com.ar",32),"Changomás":("www.masonline.com.ar",1),"Vea":("www.vea.com.ar",34),"Disco":("www.disco.com.ar",33)}
# sucursal que entrega en casa: en estos súper cada una tiene su precio
SUC={"Jumbo":"jumboargentinaj5204lomas","Disco":"jumboargentinad112"}
P=json.loads(open('precios.js').read().split('=',1)[1].rstrip().rstrip(';'))
prods={e:v for it in P["items"].values() for e,v in it["v"].items() if v.get("i")}
def total(j):
    e,s,q=j;i=prods[e]["i"][s];h,sc=H[s]
    body=json.dumps({"items":[{"id":i[0],"quantity":q,"seller":SUC.get(s,i[1])}],"country":"ARG","postalCode":"1828","geoCoordinates":[-58.397,-34.744]})
    for a in range(2):
        r=subprocess.run(["curl","-s","-m","25","-X","POST",f"https://{h}/api/checkout/pub/orderForms/simulation?sc={sc}","-H","Content-Type: application/json","-d",body],capture_output=True,text=True).stdout
        try:
            x=json.loads(r);it=x["items"]
            if not it or sum(y["quantity"] for y in it)<q or any(y.get("availability")!="available" for y in it): return None
            t={y["id"]:y["value"] for y in x["totals"]};return round((t["Items"]+t.get("Discounts",0))/100)
        except Exception: time.sleep(1)
    return "err"
jobs=[(e,s,q) for e,v in prods.items() for s in v["i"] if s in H and s in v["p"] for q in (1,2,3,4)]
with ThreadPoolExecutor(8) as ex: res=dict(zip(jobs,ex.map(total,jobs)))
mal=sum(t=="err" for t in res.values())
print("consultas",len(jobs),"sin respuesta",mal)
if mal>len(jobs)*.3: raise SystemExit("Los súper no respondieron: no toco nada")
# hasta cuántas unidades vale cada promo: pruebo con 8, 12 y 24
def limite(j):
    e,s=j;t=res[(e,s,1)];qs={k:res[(e,s,k)] for k in (2,3,4) if isinstance(res.get((e,s,k)),int) and res[(e,s,k)]<k*t*0.9}
    u,K=max(((k*t-x)/k,-k) for k,x in qs.items());K=-K;cap=max(qs)
    for n in (8,12,24):
        x=total((e,s,n))
        if not isinstance(x,int): return cap
        ah=n*t-x
        if ah<u*(n//K*K)*0.9: return max(min(qs),min(n,int(ah/u+0.2)))
        cap=n
    return cap
cp=[(e,s) for e,v in prods.items() for s in v["i"] if isinstance(res.get((e,s,1)),int) and any(isinstance(res.get((e,s,k)),int) and res[(e,s,k)]<k*res[(e,s,1)]*0.9 for k in (2,3,4))]
with ThreadPoolExecutor(8) as ex: caps=dict(zip(cp,ex.map(limite,cp)))
print("promos",len(cp),"con tope menor a 24:",sum(c<24 for c in caps.values()))
# cuántas unidades dejan llevar: pido 12 y miro cuántas dan
def hay(j):
    e,s=j;i=prods[e]["i"][s];h,sc=H[s]
    body=json.dumps({"items":[{"id":i[0],"quantity":12,"seller":SUC.get(s,i[1])}],"country":"ARG","postalCode":"1828","geoCoordinates":[-58.397,-34.744]})
    r=subprocess.run(["curl","-s","-m","25","-X","POST",f"https://{h}/api/checkout/pub/orderForms/simulation?sc={sc}","-H","Content-Type: application/json","-d",body],capture_output=True,text=True).stdout
    try: n=sum(y["quantity"] for y in json.loads(r)["items"] if y.get("availability")=="available");return n if 0<n<12 else 0
    except Exception: return 0
hj=[(e,s) for e,v in prods.items() for s in v["i"] if isinstance(res.get((e,s,1)),int)]
with ThreadPoolExecutor(8) as ex: HAY=dict(zip(hj,ex.map(hay,hj)))
print("con pocas unidades",sum(1 for n in HAY.values() if n))
V={}
for e,v in prods.items():
    r={"p":{},"q":{}}
    for s in v["i"]:
        t=res.get((e,s,1),"err")
        if t=="err": continue
        r["p"][s]=t
        if t: r["q"][s]={q:res[(e,s,q)] for q in (2,3,4) if isinstance(res.get((e,s,q)),int) and res[(e,s,q)]<q*t*0.9}
    c={s:caps[(e,s)] for s in v["i"] if (e,s) in caps}
    if c: r["c"]=c
    u={s:HAY[(e,s)] for s in v["i"] if HAY.get((e,s))}
    if u: r["h"]=u
    if r["p"]:V[e]=r
f=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).strftime("%d/%m/%Y %H:%M")
open("rapido.js","w").write("window.RAPIDO="+json.dumps({"fecha":f,"v":V},ensure_ascii=False,separators=(",",":"))+";")
print("listo",f)

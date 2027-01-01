# Qué súper entregan en cada lugar del país -> cobertura.js. Códigos postales y coordenadas: GeoNames (CC BY 4.0).
import json,subprocess,io,zipfile,re,sys,collections
from concurrent.futures import ThreadPoolExecutor
H={"Carrefour":("www.carrefour.com.ar",1),"Día":("diaonline.supermercadosdia.com.ar",1),"Changomás":("www.masonline.com.ar",1),"Jumbo":("www.jumbo.com.ar",32),"Vea":("www.vea.com.ar",34),"Disco":("www.disco.com.ar",33)}
CEN=("Jumbo","Vea","Disco")
def curl(u,b=None):
    a=["curl","-s","-m","40",u]+(["-X","POST","-H","Content-Type: application/json","-d",json.dumps(b)] if b else [])
    return subprocess.run(a,capture_output=True).stdout
def sim(s,its,cp,geo=None):
    h,sc=H[s]
    for _ in range(3):
        try:
            o=json.loads(curl(f"https://{h}/api/checkout/pub/orderForms/simulation?sc={sc}",{"items":its,"country":"ARG","postalCode":cp,**({"geoCoordinates":geo} if geo else {})}))
            if "logisticsInfo" in o:return o
        except Exception:pass
    return None
P=json.loads(open('precios.js').read().split('=',1)[1].rstrip().rstrip(';'))
def skus(s,n):
    c=collections.Counter()
    for it in P["items"].values():
        for v in it["v"].values():
            if s in v.get("i",{}) and v["p"].get(s):c[v["i"][s][0]]+=len(v["p"])
    return [k for k,_ in c.most_common(n)]
SK={s:skus(s,6) for s in H}
ENVIO=lambda x:x.get("deliveryChannel")=="delivery" and not re.search("reti|pick",x["id"],re.I)
def sucs(s):
    h,sc=H[s];return [x["id"] for z in json.loads(curl(f"https://{h}/api/checkout/pub/regions?country=ARG&postalCode=1828&sc={sc}")) for x in z["sellers"]]
SU={s:sucs(s) for s in CEN}
def mira(j):
    s,cp,geo=j
    if s not in CEN:
        o=sim(s,[{"id":k,"quantity":1,"seller":"1"} for k in SK[s]],cp);
        return None if o is None else ("1" if any(ENVIO(x) for l in o["logisticsInfo"] for x in l["slas"]) else "")
    c=collections.Counter()
    for k in SK[s][:3]:
        o=sim(s,[{"id":k,"quantity":1,"seller":x} for x in SU[s]],cp,geo)
        if o is None:continue
        for l in o["logisticsInfo"]:
            if any(ENVIO(x) for x in l["slas"]):c[o["items"][l["itemIndex"]]["seller"]]+=1
        if c:break
    return c.most_common(1)[0][0] if c else ""
if __name__=="__main__":
    t=zipfile.ZipFile(io.BytesIO(curl("https://download.geonames.org/export/zip/AR.zip"))).read("AR.txt").decode()
    L={}
    t=t.rstrip("\n")+"\n"+"\n".join("AR\t%s\t%s\tBuenos Aires"%x+"\t"*6+y+"\t4" for x,y in ((("7165","VILLA GESELL"),"-37.26\t-56.97"),(("1778","CIUDAD EVITA"),"-34.72\t-58.53")))
    N={};F=collections.Counter((f[1],f[9],f[10]) for f in (r.split("\t") for r in t.splitlines()))
    # una entrada por código postal y zona de 10 km, con el nombre más claro
    for r in t.splitlines():
        f=r.split("\t")
        if re.search("ESTAFETA|\\bEST\\.",f[2]):continue
        n=re.sub(r"\s*\(.*","",f[2]).title();k=(f[1],round(float(f[9]),1),round(float(f[10]),1));v=(-F[(f[1],f[9],f[10])],-int(f[11] or 0),f[2].startswith("BARRIO"),len(n),n,f[3],round(float(f[9]),2),round(float(f[10]),2))
        N.setdefault(k,set()).add(n)
        if k not in L or v<L[k]:L[k]=v
    # las demás localidades de esa zona van detrás del nombre, para poder buscarlas
    L={(k[0],v[6],v[7]):["|".join([v[4],*sorted(x for x in N[k] if x!=v[4] and not x.startswith("Barrio"))]),v[5]] for k,v in L.items()}
    L=[(k,v) for k,v in L.items()];print("lugares",len(L))
    if len(sys.argv)>1 and sys.argv[1] not in ("contar","reusar"):L=[x for x in L if x[0][0] in sys.argv[1].split(",")]
    if len(sys.argv)>1 and sys.argv[1]=="contar":print(len(L),len({k[0] for k,_ in L}));sys.exit()
    jobs={}
    for (cp,la,lo),_ in L:
        for s in H:jobs[(s,cp,None if s not in CEN else (lo,la))]=0
    J=list(jobs);print("consultas",len(J))
    YA=json.load(open("/tmp/ya.json")) if sys.argv[1:]==["reusar"] else {}
    M=[j for j in J if str(j) not in YA];print("a preguntar",len(M))
    with ThreadPoolExecutor(20) as e:R=dict(zip(M,e.map(mira,[(s,c,list(g) if g else None) for s,c,g in M])))
    R.update({j:YA[str(j)] for j in J if str(j) in YA})
    print("sin respuesta",sum(v is None for v in R.values()),{s:sum(bool(v) for (q,_,_),v in R.items() if q==s) for s in H})
    if sum(v is None for v in R.values())>len(J)*.1:raise SystemExit("No respondieron: no toco nada")
    S=sorted({v for v in R.values() if v});out=[]
    for (cp,la,lo),(n,p) in L:
        x=[]
        for s in H:
            g=None if s not in CEN else (lo,la);v=R[(s,cp,g)];x.append(S.index(v)+1 if v else 0)
        out.append([cp,la,lo,n,p,x])
    json.dump(out,open("/tmp/cob.json","w"),ensure_ascii=False)
    PR=sorted({o[4] for o in out})
    for o in out:o[4]=PR.index(o[4])
    open("cobertura.js" if len(sys.argv)<2 or sys.argv[1]=="reusar" else "/tmp/cobertura.js","w").write("window.COBERTURA="+json.dumps({"s":list(H),"suc":S,"prov":PR,"l":out},ensure_ascii=False,separators=(",",":"))+";")

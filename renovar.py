# Si un producto tiene pocas opciones en los súper que cargan el carrito, busca otras y las suma a precios.js
import json,re,subprocess,unicodedata,urllib.parse
from concurrent.futures import ThreadPoolExecutor
norm=lambda t:"".join(c for c in unicodedata.normalize("NFD",t.lower()) if unicodedata.category(c)!="Mn")
H={"Carrefour":"www.carrefour.com.ar","Día":"diaonline.supermercadosdia.com.ar","Changomás":"www.masonline.com.ar"}
P=json.loads(open("precios.js").read().split("=",1)[1].rstrip().rstrip(";"));R=json.loads(open("rapido.js").read().split("=",1)[1].rstrip().rstrip(";"))["v"]
# qué buscar; lo que el nombre tiene que decir; lo que no puede decir
B={"tortilla":("rapiditas",r"rapidita|tortillas? (de trigo|mexican|para taco|integral)",r"snack|maiz frit"),"pimenton":("pimenton",r"^pimenton",r"ahumado.*aceite"),"ajo":("ajo en polvo",r"^ajo .*(polvo|granul|molid|deshid)",r"sal "),"choclo":("choclo lata",r"^choclo",r"congel|crema|sopa"),"arvejas":("arvejas lata",r"^arvejas",r"congel|partid|secas? (?!remoj)|jardinera"),"coco":("leche de coco",r"^leche de coco|^leche coco",r"polvo|shampoo|bebida"),"miel":("miel",r"^miel",r"gallet|mostaza"),"sesamo":("semillas sesamo",r"^semillas? .*sesamo|^sesamo",r"mix|aceite|hummus"),"panarabe":("pan arabe",r"^pan arabe",r"rallado"),"curry":("curry",r"^curry",r"salsa|arroz"),"bolsas":("bolsas residuos",r"^bolsas? (de |para )?(residuo|basura|consorcio)",r""),"servilletas":("servilletas papel",r"^servilletas",r"tela|humed"),"canela":("canela molida",r"^canela",r"te |gallet"),"prepizza":("prepizza",r"^prepizza",r"premezcla"),"huevo":("huevos",r"^huevos?\b",r"chocol|pascua|codorn|juguet|sorpresa|kinder|liquid|polvo"),"muzza":("muzzarella",r"^(queso )?(muz+arel+a|mozzarel+a)",r"vegan|almendra|fet|rall|bocad|medall"),
"porotos":("porotos lata",r"^porotos",r"soja|congel"),"garbanzos":("garbanzos lata",r"^garbanzos",r"congel|harina|snack"),"comino":("comino",r"^comino",r""),"aji":("aji molido",r"^aji molido",r"salsa"),"oregano":("oregano",r"^oregano",r""),"queso":("queso rallado",r"^queso rallado",r"vegan"),"lentejas":("lentejas",r"^lentejas",r"lata|remoj|congel|guiso"),"velas":("velas cumpleaños",r"^vela.*(cumple|finita|magica)",r"numero|aroma"),"vasos":("vasos descartables",r"^vasos? .*descart",r""),"platos":("platos descartables",r"^platos? .*descart",r""),"soja":("salsa de soja",r"^salsa (de )?soja",r""),"vainilla":("esencia vainilla",r"^(esencia|extracto).*vainilla",r"aroma|difus"),"polvoh":("polvo hornear",r"^polvo (de |para )?hornear",r"")}
LATA={"choclo","arvejas","porotos","garbanzos","atun"};PROP=re.compile("^(carrefour|dia|great value|check)",re.I)
def tam(k,n,med):
    if k in LATA: return 1 if re.search(r"lata|conserva|remojad|tetra|brik|(\b[23]\d\d) ?gr?",n) else None
    if k in("prepizza","velas"): return 2 if re.search(r"x ?2\b|2 ?u",n) and k=="prepizza" else 1
    if k in("huevo","servilletas","bolsas","vasos","platos","tortilla","panarabe"):
        m=re.search(r"(\d+) ?(?:un|u\b|uni|ud|bolsas|huevos|vasos|platos)|x ?(\d+)\b(?! ?(?:g|cm|m\b|l))",n);z=int(next(x for x in m.groups() if x)) if m else (12 if "docena" in n else med if k=="panarabe" else None)
        return z
    m=re.search(r"(\d+(?:[.,]\d+)?) ?(kg|kilo|grs?|g|lts?|l|ml|cc)\b",n);return float(m[1].replace(",","."))*(1000 if m[2] in("kg","kilo","l","lt","lts") else 1) if m else None
def vivos(k,s): return [e for e,v in P["items"][k]["v"].items() if s in v.get("i",{}) and (R[e]["p"].get(s) if e in R and s in R[e]["p"] else v["p"].get(s))]
pend=[(k,s) for k in B if k in P["items"] and not P["items"][k].get("t") for s in H if len(vivos(k,s))<3]
def busca(j):
    k,s=j;q,si,no=B[k];h=H[s];it=P["items"][k]["v"];ss=sorted(v["s"] for v in it.values()) or [1];med=ss[len(ss)//2];out=[]
    try:L=json.loads(subprocess.run(["curl","-s","-m","30",f"https://{h}/api/catalog_system/pub/products/search?ft={urllib.parse.quote(q)}&_from=0&_to=30&sc=1"],capture_output=True,text=True).stdout)
    except Exception:return j,out
    for p in L:
        i=p["items"][0];o=i["sellers"][0];c=o["commertialOffer"];n=norm(p["productName"])
        if not re.search(si,n) or(no and re.search(no,n)) or not c["Price"] or not c["AvailableQuantity"] or o["sellerId"]!="1" or not i.get("ean") or PROP.search(norm(p["brand"])):continue
        z=tam(k,n,med)
        if z and med/4<=z<=med*4:out.append((c["Price"]/z,i["ean"],p["productName"],p["brand"],z,round(c["Price"]),f"https://{h}/{p['linkText']}/p",i["itemId"]))
    return j,sorted(out)[:4]
n=0
with ThreadPoolExecutor(6) as ex:
    for (k,s),l in ex.map(busca,pend):
        for _,e,nom,m,z,p,u,i in l:
            x=P["items"][k]["v"].setdefault(e,{"n":nom,"m":m,"s":z,"t":"","p":{},"u":{},"i":{}})
            if s not in x.setdefault("i",{}):n+=1;print("+",k,s,nom,z,p)
            x["p"][s]=p;x.setdefault("u",{})[s]=u;x["i"][s]=[i,"1"]
open("precios.js","w").write("window.PRECIOS="+json.dumps(P,ensure_ascii=False,separators=(",",":"))+";")
print("revisados",len(pend),"sumados",n)

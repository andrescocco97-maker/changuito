#!/usr/bin/env python3
# Lee las promos de banco de las paginas oficiales y escribe promos.js.
# Criterio: ante la duda, la promo NO se descuenta.
import re,json,datetime as dt,urllib.request,os,sys,unicodedata
HOY=(dt.datetime.now(dt.timezone.utc)-dt.timedelta(hours=3)).date()
U={"Carrefour":"https://www.carrefour.com.ar/descuentos-bancarios",
 "Día":"https://diaonline.supermercadosdia.com.ar/medios-de-pago-y-promociones",
 "Jumbo":"https://www.jumbo.com.ar/descuentos-del-dia","Disco":"https://www.disco.com.ar/descuentos-del-dia",
 "Vea":"https://www.vea.com.ar/descuentos-del-dia","Changomás":"https://www.masonline.com.ar/promociones-bancarias"}
def plano(s):
    s=unicodedata.normalize("NFD",s.upper()); s="".join(c for c in s if unicodedata.category(c)!="Mn")
    return re.sub(r"\s+"," ",s)
MEDIOS=[("carrefourbanco",r"CARREFOUR BANCO"),("cencopay",r"CENCOPAY"),("naranja",r"NARANJA"),
 ("provincia",r"CUENTA DNI|BANCO (DE LA )?PROVINCIA"),("santander",r"SANTANDER"),("galicia",r"GALICIA"),
 ("nacion",r"BANCO NACION|BNA\+|\bBNA\b"),("bbva",r"BBVA"),("macro",r"BANCO MACRO"),("ciudad",r"BANCO (DE LA )?CIUDAD|BUEPP|APP CIUDAD"),
 ("credicoop",r"CREDICOOP"),("icbc",r"ICBC"),("supervielle",r"SUPERVIELLE"),("mp",r"MERCADO ?PAGO")]
FUERA=r"ANSES|JUBILAD|MAYORES DE|MASCLUB|MAS CLUB|CLUB LA NACION|MI CARREFOUR|EMPLEAD|PERSONAL DE|CUENTA SUELDO|PLAN SUELDO|HABERES|CUPON|PRIMERA COMPRA|NUEVOS (CLIENTES|USUARIOS)|SELECTA|PLATINUM|SIGNATURE|INFINITE|EMINENT|CIUDADANIA PORTENA|TARJETA (PRECARGADA|SOCIAL)|BENEFICIARIOS|MODO WOMEN"
PARCIAL=r"(PRODUCTOS|MARCAS|SECTORES|CATEGORIAS) SELECCIONAD|SELECCIONADOS DE LAS SECCIONES|EN ELECTRO|EN GALLETITAS|EN BODEGA|EN VINOS|EXCLUSIVO MASGO|EN MASGO|EXCLUSIVA EN LAS TIENDAS DE MASGO|EN FRUTAS|EN CARNES|SECCION DE"
DIAS={"DOMINGO":0,"LUNES":1,"MARTES":2,"MIERCOLES":3,"JUEVES":4,"VIERNES":5,"SABADO":6}
D=r"(?:DOMINGO|LUNES|MARTES|MIERCOLES|JUEVES|VIERNES|SABADO)S?"
MES={m:i+1 for i,m in enumerate("ENERO FEBRERO MARZO ABRIL MAYO JUNIO JULIO AGOSTO SEPTIEMBRE OCTUBRE NOVIEMBRE DICIEMBRE".split())}
M="(?:"+"|".join(MES)+"|SETIEMBRE)"
def mes(x): return 9 if x=="SETIEMBRE" else MES[x]
def fecha(d,m,a):
    a=int(a); a+=2000 if a<100 else 0
    if a<2025: return None
    try: return dt.date(a,int(m),int(d))
    except ValueError: return None
def vigencia(t):
    fs=[fecha(d,m,a) for d,m,a in re.findall(r"\b(\d{1,2})/(\d{1,2})/(\d{2,4})\b",t)]
    fs+=[fecha(d,mes(m),a) for d,m,a in re.findall(rf"\b(\d{{1,2}}) DE ({M}) (?:DE |DEL )?(\d{{4}})",t)]
    r=re.search(rf"ENTRE EL (\d{{1,2}}) DE ({M})(?: (?:DE )?\d{{4}})? Y EL (\d{{1,2}}) DE ({M}) (?:DE )?(\d{{4}})",t)
    if r: fs+=[fecha(r[1],mes(r[2]),r[5]),fecha(r[3],mes(r[4]),r[5])]
    r=re.search(rf"DEL (\d{{1,2}}) AL (\d{{1,2}}) DE ({M}) (?:DE |DEL )?(\d{{4}})",t)
    if r: fs+=[fecha(r[1],mes(r[3]),r[4]),fecha(r[2],mes(r[3]),r[4])]
    if not [f for f in fs if f]:
        r=re.search(rf"(?:VALID\w+|VIGENTE)[^.]{{0,60}}?\b({M}) (?:DE |DEL )?(\d{{4}})",t)
        if r:
            m,a=mes(r[1]),int(r[2]); fs=[dt.date(a,m,1),dt.date(a+(m==12),m%12+1,1)-dt.timedelta(1)]
    fs=sorted(f for f in fs if f)
    if not fs: return None,None
    return (fs[0] if len(fs)>1 else None),fs[-1]
def dias(t):
    r=re.search(rf"\bDE ({D}) A ({D})\b",t)
    if r:
        a,b=DIAS[r[1].rstrip("S") if r[1].rstrip("S") in DIAS else r[1]],DIAS[r[2].rstrip("S") if r[2].rstrip("S") in DIAS else r[2]]
        return [(a+i)%7 for i in range((b-a)%7+1)]
    out=[n for k,n in DIAS.items() if re.search(rf"\b{k}S?\b",t)]
    if out: return out
    return [-1] if "TODOS LOS DIAS" in t else []
def plata(x): return int(re.sub(r"\D","",x.split(",")[0]) or 0)
def leer(sup,bloque,sinfecha_ok):
    t=plano(bloque)
    p=re.search(r"(\d{1,2}) ?%",t)
    if not p or not 5<=int(p[1])<=50: return []
    partes=t.split(" . "); legal=max(partes,key=len); i=partes.index(legal)
    def limpiar(x):
        x=x.replace("WWW.","")
        x=" ".join(f for f in re.split(r"(?<=[.!])\s+",x) if not re.search(r"SI SOS JUBILADO|SOS JUBILADO, TENES|ADICIONAL|^\W*(NO (APLICA|VALID|INCLUYE|PARTICIPA|SE |ES )|EXCLUYE|PRODUCTOS EXCLUIDOS|EXCLUIDOS)",f))
        return re.sub(r"(NO APLICA|NO VALIDO?|NO INCLUYE|EXCLUYE)[^.]*","",x)
    titulo=" . ".join(partes[:i])
    cab=limpiar(titulo+" . "+legal[:380]); util=limpiar(titulo+" . "+legal[:700])
    if re.search(FUERA,cab) or re.search(PARCIAL,cab) or re.search(r"SUCURSALES DE CARREFOUR MAXI",t): return []
    if "PROVINCIAS DE" in util and "BUENOS AIRES" not in util: return []
    ms=[k for k,rx in MEDIOS if re.search(rx,util)]
    if not ms and re.search(r"\bMODO\b",util):
        todo=limpiar(t); ms=[k for k,rx in MEDIOS if k!="mp" and re.search(rx,todo)] or ["modo"]
    if not ms: return []
    desde,hasta=vigencia(t)
    nota=""
    if not hasta:
        if not sinfecha_ok: return []
        hasta=HOY+dt.timedelta(1); nota="publicada sin vencimiento"
    if hasta<HOY or (desde and desde>HOY+dt.timedelta(7)): return []
    ds=dias(legal) or dias(t)
    if not ds: return []
    sinneg=re.sub(r"COMERCIANTES?\.CARREFOUR\.COM\.AR","",t.replace("WWW.",""))
    online=bool(re.search(r"ONLINE|ON LINE|(CARREFOUR|JUMBO|DISCO|VEA)\.COM\.AR|APP DE CARREFOUR|DIAONLINE|MASONLINE",sinneg)) and not re.search(r"(NO VALID\w*|NO APLICA)( PARA| EN)?( COMPRAS)? (ONLINE|CARREFOUR\.COM)",sinneg)
    if re.search(r"NFC|SIN CONTACTO|MANERA PRESENCIAL|PAGO CLAVE DNI",t): online=False
    lt=limpiar(t); tope=re.search(r"TOPE[^$.]{0,60}\$ ?([\d.]+)",lt); mn=re.search(r"(?:SUPERIORES?|MINIM\w+)[^$]{0,30}\$ ?([\d.]+)",lt)
    rev="no dice claro el tope" if tope is None and "TOPE" in t and not re.search(r"SIN TOPE",t) else ""
    det=("sin contacto" if "NFC" in t or "SIN CONTACTO" in t else "")
    if re.search(r"DEBITO",util) and not re.search(r"CREDITO",util): det+=" débito"
    elif re.search(r"CREDITO",util) and not re.search(r"DEBITO|DINERO EN CUENTA|CUENTA DIGITAL",util): det+=" crédito"
    elif "DINERO EN CUENTA" in util: det+=" dinero en cuenta"
    if "MODO" in util and "modo" not in ms: det+=" por MODO"
    out=[]
    for m in ms:
        for d in ds:
            out.append({"medio":m,"sup":sup,"dia":d,"pct":int(p[1]),"tope":plata(tope[1]) if tope else 0,"min":plata(mn[1]) if mn else 0,
              "online":online,"desde":str(desde) if desde else "","hasta":str(hasta),"nota":" ".join((det.strip(),nota)).strip(),"url":U[sup],**({"revisar":rev} if rev else {})})
    return out
def bloques(sup,texto):
    L=[l.strip() for l in texto.split("\n") if l.strip() and not re.fullmatch(D+"|POR DIA|POR BANCO.*",plano(l.strip()))]
    out,ac=[],[]
    if sup in("Jumbo","Disco","Vea"):
        for l in L:
            if l=="Ver más": out.append(" . ".join(ac[-8:])); ac=[]
            elif l!="+": ac.append(l)
    else:
        for l in L:
            ac.append(l)
            if len(l)>150 and re.search(r"VALID|VIGENTE|VIGENCIA|PROMOCION|TOPE DE REINTEGRO|BILLETERA",plano(l)):
                out.append(" . ".join(ac[-8:])); ac=[]
    return out
def bajar_dia():
    h=urllib.request.urlopen(urllib.request.Request(U["Día"],headers={"User-Agent":"Mozilla/5.0"}),timeout=60).read().decode("utf-8","ignore")
    out=[]
    for s in re.findall(r'"((?:[^"\\\n]|\\.){150,6000})"',h):
        try: x=json.loads('"'+s+'"')
        except Exception: continue
        if re.search(r"VALID",plano(x)) and "%" in x and "<div" not in x: out.append(x.replace("\n"," "))
    return list(dict.fromkeys(out))
def render():
    from playwright.sync_api import sync_playwright
    res={}
    px=os.environ.get("HTTPS_PROXY") if os.environ.get("USAR_PROXY") else None
    with sync_playwright() as p:
        b=p.chromium.launch(proxy={"server":px} if px else None)
        for n,u in U.items():
            if n=="Día": continue
            try:
                pg=b.new_page(viewport={"width":1280,"height":2000},locale="es-AR")
                pg.goto(u,timeout=60000,wait_until="domcontentloaded"); pg.wait_for_timeout(9000)
                for _ in range(6): pg.mouse.wheel(0,1500); pg.wait_for_timeout(500)
                res[n]=pg.inner_text("body"); pg.close()
            except Exception as e: print(n,"no cargó:",str(e)[:100])
        b.close()
    return res
def main():
    try: viejo=json.loads(re.search(r"window\.PROMOS=(\{.*\});",open("promos.js",encoding="utf-8").read(),re.S)[1])["lista"]
    except Exception: viejo=[]
    textos=render(); lista=[]; fallas=[]
    for sup in U:
        try: bs=bajar_dia() if sup=="Día" else bloques(sup,textos.get(sup,""))
        except Exception as e: print(sup,e); bs=[]
        if not bs:
            fallas.append(sup); lista+=[p for p in viejo if p["sup"]==sup and p.get("url") and p["hasta"]>=str(HOY)]; continue
        n=[x for b in bs for x in leer(sup,b,sup!="Día")]
        print(sup,"bloques",len(bs),"promos",len(n)); lista+=n
        if os.environ.get("VER"):
            for b in bs:
                r=leer(sup,b,sup!="Día")
                if r: print("   ->",sorted({(x["medio"],x["dia"],x["pct"],x["tope"],x["min"],x["online"],x["hasta"]) for x in r}),"\n      ",b[:260])
    # si la misma promo aparece dos veces gana la que tiene fecha y la condición más exigente
    lista.sort(key=lambda p:("sin vencimiento" in p["nota"],-p["min"],p["tope"] or 1e12))
    unicas={}
    for p in lista: unicas.setdefault((p["medio"],p["sup"],p["dia"],p["pct"],p["online"],"revisar" in p),p)
    out={"fecha":HOY.strftime("%d/%m/%Y"),"auto":True,"fallas":fallas,"lista":[p for p in unicas.values() if "revisar" not in p],"dudosas":[p for k,p in unicas.items() if "revisar" in p and k[:-1]+(False,) not in unicas]}
    if len(fallas)==len(U): sys.exit("no se pudo leer ninguna página")
    open("promos.js","w",encoding="utf-8").write("window.PROMOS="+json.dumps(out,ensure_ascii=False)+";\n")
    print("total",len(unicas),"fallas",fallas)
main()

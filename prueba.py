# prueba: ¿los súper responden desde los servidores de GitHub?
import json,subprocess
H={'Carrefour': ('www.carrefour.com.ar', 1), 'Día': ('diaonline.supermercadosdia.com.ar', 1), 'Jumbo': ('www.jumbo.com.ar', 32), 'Changomás': ('www.masonline.com.ar', 1), 'Vea': ('www.vea.com.ar', 34), 'Disco': ('www.disco.com.ar', 33)}
M={'Carrefour': [['312176', '1'], ['272908', '1'], ['220207', '1'], ['220628', '1'], ['291335', '1']], 'Día': [['245473', '1'], ['222898', '1'], ['263996', '1'], ['14769', '1'], ['314115', '1']], 'Jumbo': [['3093726', '1'], ['3080954', '1'], ['1370942', '1'], ['1367411', '1'], ['40934', '1']], 'Changomás': [['251964', '1'], ['246284', '1'], ['231820', '1'], ['227899', '1'], ['245975', '1']], 'Vea': [['3093726', '1'], ['1370942', '1'], ['1367411', '1'], ['3089950', '1'], ['3085987', '1']], 'Disco': [['3093726', '1'], ['3080954', '1'], ['1370942', '1'], ['1367411', '1'], ['3089950', '1']]}
out=[]
for s,(h,sc) in H.items():
    ok=0;cod=""
    for i,sel in M[s]:
        body=json.dumps({"items":[{"id":i,"quantity":1,"seller":sel}],"country":"ARG","postalCode":"1828"})
        r=subprocess.run(["curl","-s","-m","25","-w","\n%{http_code}","-X","POST",f"https://{h}/api/checkout/pub/orderForms/simulation?sc={sc}","-H","Content-Type: application/json","-d",body],capture_output=True,text=True).stdout
        t,_,cod=r.rpartition("\n")
        try: ok+=json.loads(t)["items"][0]["availability"]=="available"
        except Exception: pass
    out.append(f"{s}: {ok} de {len(M[s])} (codigo {cod})")
open("resultado.txt","w").write("\n".join(out)+"\n");print("\n".join(out))

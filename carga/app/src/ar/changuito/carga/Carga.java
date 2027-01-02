package ar.changuito.carga;
import android.app.*;import android.content.*;import android.graphics.*;import android.net.Uri;import android.os.*;import android.view.*;import android.webkit.*;import android.widget.*;
import java.io.*;import java.util.*;import org.json.*;
/** Abre la web del súper, carga la lista en el carrito con la cuenta de quien compra y lo deja ahí. Nunca paga. */
public class Carga extends Activity{
 static final String APP="https://andrescocco97-maker.github.io/changuito/";
 static final Map<String,String> T=new LinkedHashMap<>();
 static{T.put("Carrefour","www.carrefour.com.ar");T.put("Día","diaonline.supermercadosdia.com.ar");T.put("Changomás","www.masonline.com.ar");T.put("Vea","www.vea.com.ar");T.put("Jumbo","www.jumbo.com.ar");T.put("Disco","www.disco.com.ar");}
 WebView w;TextView txt;Button volver,otra,datos;ProgressBar pb;String js="",host="",lista="[]",sup="",zona="{}",falta="";long total=0;boolean listo=true;final Handler h=new Handler(Looper.getMainLooper());
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 Button boton(String t,boolean f){Button b=new Button(this);b.setText(t);b.setAllCaps(false);b.setTextSize(15);b.setTextColor(f?0xFF1E1420:0xFFFFC53D);b.setBackgroundColor(f?0xFFFFC53D:0x00000000);b.setMinHeight(dp(44));return b;}
 @Override protected void onCreate(Bundle s){super.onCreate(s);
  try(InputStream i=getAssets().open("cargador.js")){ByteArrayOutputStream o=new ByteArrayOutputStream();byte[] b=new byte[8192];int n;while((n=i.read(b))>0)o.write(b,0,n);js=o.toString("UTF-8");}catch(IOException e){js="";}
  LinearLayout r=new LinearLayout(this);r.setOrientation(LinearLayout.VERTICAL);r.setBackgroundColor(0xFF1E1420);r.setFitsSystemWindows(true);
  LinearLayout t=new LinearLayout(this);t.setOrientation(LinearLayout.VERTICAL);t.setPadding(dp(16),dp(8),dp(16),dp(6));
  txt=new TextView(this);txt.setTextColor(0xFFF8EFE6);txt.setTextSize(15);txt.setMaxLines(6);t.addView(txt);
  LinearLayout f=new LinearLayout(this);volver=boton("Volver a Changuito",false);otra=boton("Cargar de nuevo",false);datos=boton("Mis datos",false);f.addView(volver);f.addView(otra);f.addView(datos);datos.setOnClickListener(v->misDatos(false));t.addView(f);
  volver.setOnClickListener(v->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(APP+(total>0?"?hecho="+Uri.encode(sup)+"&t="+total+(falta.matches("[0-9._]{1,900}")?"&no="+falta:""):""))));}catch(Exception e){finish();}});
  otra.setOnClickListener(v->{if(host.isEmpty())return;listo=false;total=0;falta="";w.loadUrl("https://"+host+"/");di("Abriendo "+sup+"…");});
  r.addView(t);pb=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);r.addView(pb,new LinearLayout.LayoutParams(-1,dp(3)));
  w=new WebView(this);r.addView(w,new LinearLayout.LayoutParams(-1,0,1));setContentView(r);
  WebSettings c=w.getSettings();c.setJavaScriptEnabled(true);c.setDomStorageEnabled(true);c.setAllowFileAccess(false);c.setAllowContentAccess(false);c.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  CookieManager.getInstance().setAcceptThirdPartyCookies(w,true); // los medios de pago corren en marcos de otro dominio
  w.setWebChromeClient(new WebChromeClient(){@Override public void onProgressChanged(WebView v,int p){pb.setProgress(p);pb.setVisibility(p<100?View.VISIBLE:View.INVISIBLE);}});
  w.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest q){Uri u=q.getUrl();String e=u.getScheme();if("https".equals(e)||"about".equals(e)||"blob".equals(e))return false;if("http".equals(e)){v.loadUrl(u.buildUpon().scheme("https").build().toString());return true;}
    if(!q.hasGesture()&&!q.isForMainFrame())return true;
    try{Intent i;if("intent".equals(e)){i=Intent.parseUri(u.toString(),Intent.URI_INTENT_SCHEME);i.setComponent(null);i.setSelector(null);i.addCategory(Intent.CATEGORY_BROWSABLE);}else i=new Intent(Intent.ACTION_VIEW,u);startActivity(i);}catch(Exception x){Toast.makeText(Carga.this,"No encontré la app para abrir eso",Toast.LENGTH_LONG).show();}return true;}
   @Override public void onPageFinished(WebView v,String u){meter();}});
  if(s!=null){host=s.getString("host","");lista=s.getString("lista","[]");zona=s.getString("zona","{}");falta=s.getString("falta","");total=s.getLong("total",0);sup=s.getString("sup","");listo=s.getBoolean("listo",true);w.restoreState(s);di(s.getString("txt",""));}
  else abrir(getIntent());
  h.postDelayed(mira,1500);}
 void di(String t){txt.setText(t);otra.setVisibility(host.isEmpty()?View.GONE:View.VISIBLE);}
 @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);abrir(i);}
 void abrir(Intent i){Uri u=i==null?null:i.getData();if(u==null||!"changuito".equals(u.getScheme())){if(host.isEmpty())inicio();return;}
  String s=u.getQueryParameter("s"),l=u.getQueryParameter("i");if(s==null||l==null||!T.containsKey(s)||!l.matches("\\d{1,12}x\\d{1,2}(,\\d{1,12}x\\d{1,2}){0,149}")){inicio();return;}
  try{JSONArray a=new JSONArray();for(String x:l.split(",")){String[] p=x.split("x");a.put(new JSONObject().put("id",p[0]).put("n",Integer.parseInt(p[1])));}lista=a.toString();}catch(JSONException e){inicio();return;}
  try{JSONObject z=new JSONObject();String cp=u.getQueryParameter("cp"),g=u.getQueryParameter("g"),d=u.getQueryParameter("d"),b=u.getQueryParameter("b"),n=u.getQueryParameter("n"),p=u.getQueryParameter("p");
   if(cp!=null&&cp.matches("\\d{4}")){z.put("cp",cp);if(n!=null)z.put("ciudad",n.substring(0,Math.min(60,n.length())));if(p!=null)z.put("prov",p.substring(0,Math.min(40,p.length())));
    if(g!=null&&g.matches("-\\d{1,2}(\\.\\d{1,6})?,-\\d{1,2}(\\.\\d{1,6})?")){String[] q=g.split(",");z.put("geo",new JSONArray().put(Double.parseDouble(q[0])).put(Double.parseDouble(q[1])));}
    if(b!=null&&b.matches("[a-z0-9]{3,60}"))z.put("suc",b);}
   if(d!=null&&d.matches("[0-6]"))z.put("dia",Integer.parseInt(d));zona=z.toString();}catch(JSONException e){zona="{}";}
  sup=s;host=T.get(s);total=0;falta="";if(!pref().getBoolean("vio",false)){misDatos(true);return;}ir();}
 void ir(){if(host.isEmpty())return;listo=false;di("Abriendo "+sup+"…");w.loadUrl("https://"+host+"/");}
 // los datos quedan en la memoria privada de la app; solo se escriben en el formulario del súper si la cuenta no los tiene
 SharedPreferences pref(){return getSharedPreferences("datos",MODE_PRIVATE);}
 static final String[][] CAMPOS={{"calle","Calle"},{"num","Altura"},{"piso","Piso y depto (opcional)"},{"nombre","Nombre"},{"apellido","Apellido"},{"email","Mail"},{"dni","DNI"},{"tel","Celular con característica"}};
 String lugar(){try{return new JSONObject(zona).optString("cp","");}catch(JSONException e){return"";}}
 void misDatos(boolean sigue){String cp=lugar();SharedPreferences p=pref();LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);l.setPadding(dp(22),dp(8),dp(22),dp(8));EditText[] e=new EditText[CAMPOS.length];
  TextView n=new TextView(this);String c="";try{c=new JSONObject(zona).optString("ciudad","");}catch(JSONException x){}n.setText("Dirección"+(c.isEmpty()?"":" en "+c)+" y datos para el súper. Se completan solos si tu cuenta no los tiene. Quedan guardados en este celular.");l.addView(n);
  for(int i=0;i<e.length;i++){String k=CAMPOS[i][0];e[i]=new EditText(this);e[i].setHint(CAMPOS[i][1]);e[i].setSingleLine(true);e[i].setInputType(i==1||i==6?2:i==7?3:i==5?33:8193);e[i].setText(p.getString(i<3?k+cp:k,""));l.addView(e[i]);}
  ScrollView v=new ScrollView(this);v.addView(l);
  new AlertDialog.Builder(this).setTitle("Mis datos").setView(v).setCancelable(false).setPositiveButton("Guardar",(d,x)->{SharedPreferences.Editor a=p.edit().putBoolean("vio",true);for(int i=0;i<e.length;i++)a.putString(i<3?CAMPOS[i][0]+cp:CAMPOS[i][0],e[i].getText().toString().trim());a.apply();if(sigue)ir();}).setNegativeButton(sigue?"Seguir sin esto":"Cerrar",(d,x)->{p.edit().putBoolean("vio",true).apply();if(sigue)ir();}).show();}
 String opciones(){try{JSONObject z=new JSONObject(zona);z.put("sigue",1);SharedPreferences p=pref();String cp=z.optString("cp","");for(String k:new String[]{"calle","num","piso"})z.put(k,p.getString(k+cp,""));z.put("quien",(p.getString("nombre","")+" "+p.getString("apellido","")).trim());
   if(!p.getString("email","").isEmpty()){JSONObject y=new JSONObject();for(String k:new String[]{"email","nombre","apellido","dni","tel"})y.put(k,p.getString(k,""));z.put("yo",y);}return z.toString();}catch(JSONException e){return"{}";}}
 void inicio(){host="";listo=true;di("Instalada. Ahora, al comprar desde Changuito, los carritos se cargan acá.");w.loadUrl("about:blank");w.setBackgroundColor(0xFF1E1420);}
 boolean enTienda(){String u=w.getUrl();return u!=null&&!host.isEmpty()&&host.equals(Uri.parse(u).getHost())&&"https".equals(Uri.parse(u).getScheme());}
 void meter(){if(listo||!enTienda())return;w.evaluateJavascript("("+js.replaceFirst("(?s)^//[^\\n]*\\n","").trim()+")("+lista+",false,"+opciones()+")",null);}
 final Runnable mira=new Runnable(){public void run(){h.postDelayed(this,1200);if(listo||!enTienda())return;
  w.evaluateJavascript("window.__chg?JSON.stringify({f:__chg.f,t:__chg.txt,n:__chg.total||0,x:__chg.falta||''}):''",v->{if(listo||v==null||v.length()<5){if(!listo)meter();return;}
   try{JSONObject o=new JSONObject((String)new JSONTokener(v).nextValue());String f=o.getString("f"),t=o.getString("t");if(f.equals("listo")){listo=true;total=o.optLong("n",0);falta=o.optString("x","");CookieManager.getInstance().flush();}di(sup+": "+t);}catch(Exception e){}});}};
 @Override protected void onSaveInstanceState(Bundle b){super.onSaveInstanceState(b);w.saveState(b);b.putString("host",host);b.putString("lista",lista);b.putString("zona",zona);b.putString("falta",falta);b.putLong("total",total);b.putString("sup",sup);b.putBoolean("listo",listo);b.putString("txt",txt.getText().toString());}
 @Override public void onBackPressed(){if(w.canGoBack())w.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){h.removeCallbacksAndMessages(null);super.onDestroy();}
}

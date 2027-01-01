package ar.changuito.carga;
import android.app.*;import android.content.*;import android.graphics.*;import android.net.Uri;import android.os.*;import android.view.*;import android.webkit.*;import android.widget.*;
import java.io.*;import java.util.*;import org.json.*;
/** Abre la web del súper, carga la lista en el carrito con la cuenta de quien compra y lo deja ahí. Nunca paga. */
public class Carga extends Activity{
 static final String APP="https://andrescocco97-maker.github.io/changuito/";
 static final Map<String,String> T=new LinkedHashMap<>();
 static{T.put("Carrefour","www.carrefour.com.ar");T.put("Día","diaonline.supermercadosdia.com.ar");T.put("Changomás","www.masonline.com.ar");T.put("Vea","www.vea.com.ar");T.put("Jumbo","www.jumbo.com.ar");T.put("Disco","www.disco.com.ar");}
 WebView w;TextView txt;Button volver,otra;ProgressBar pb;String js="",host="",lista="[]",sup="";boolean listo=true;final Handler h=new Handler(Looper.getMainLooper());
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 Button boton(String t,boolean f){Button b=new Button(this);b.setText(t);b.setAllCaps(false);b.setTextSize(15);b.setTextColor(f?0xFF1E1420:0xFFFFC53D);b.setBackgroundColor(f?0xFFFFC53D:0x00000000);b.setMinHeight(dp(44));return b;}
 @Override protected void onCreate(Bundle s){super.onCreate(s);
  try(InputStream i=getAssets().open("cargador.js")){ByteArrayOutputStream o=new ByteArrayOutputStream();byte[] b=new byte[8192];int n;while((n=i.read(b))>0)o.write(b,0,n);js=o.toString("UTF-8");}catch(IOException e){js="";}
  LinearLayout r=new LinearLayout(this);r.setOrientation(LinearLayout.VERTICAL);r.setBackgroundColor(0xFF1E1420);r.setFitsSystemWindows(true);
  LinearLayout t=new LinearLayout(this);t.setOrientation(LinearLayout.VERTICAL);t.setPadding(dp(16),dp(8),dp(16),dp(6));
  txt=new TextView(this);txt.setTextColor(0xFFF8EFE6);txt.setTextSize(15);txt.setMaxLines(6);t.addView(txt);
  LinearLayout f=new LinearLayout(this);volver=boton("Volver a Changuito",false);otra=boton("Cargar de nuevo",false);f.addView(volver);f.addView(otra);t.addView(f);
  volver.setOnClickListener(v->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(APP)));}catch(Exception e){finish();}});
  otra.setOnClickListener(v->{if(host.isEmpty())return;listo=false;w.loadUrl("https://"+host+"/");di("Abriendo "+sup+"…");});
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
  if(s!=null){host=s.getString("host","");lista=s.getString("lista","[]");sup=s.getString("sup","");listo=s.getBoolean("listo",true);w.restoreState(s);di(s.getString("txt",""));}
  else abrir(getIntent());
  h.postDelayed(mira,1500);}
 void di(String t){txt.setText(t);otra.setVisibility(host.isEmpty()?View.GONE:View.VISIBLE);}
 @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);abrir(i);}
 void abrir(Intent i){Uri u=i==null?null:i.getData();if(u==null||!"changuito".equals(u.getScheme())){if(host.isEmpty())inicio();return;}
  String s=u.getQueryParameter("s"),l=u.getQueryParameter("i");if(s==null||l==null||!T.containsKey(s)||!l.matches("\\d{1,12}x\\d{1,2}(,\\d{1,12}x\\d{1,2}){0,149}")){inicio();return;}
  try{JSONArray a=new JSONArray();for(String x:l.split(",")){String[] p=x.split("x");a.put(new JSONObject().put("id",p[0]).put("n",Integer.parseInt(p[1])));}lista=a.toString();}catch(JSONException e){inicio();return;}
  sup=s;host=T.get(s);listo=false;di("Abriendo "+sup+"…");w.loadUrl("https://"+host+"/");}
 void inicio(){host="";listo=true;di("Instalada. Ahora, al comprar desde Changuito, los carritos se cargan acá.");w.loadUrl("about:blank");w.setBackgroundColor(0xFF1E1420);}
 boolean enTienda(){String u=w.getUrl();return u!=null&&!host.isEmpty()&&host.equals(Uri.parse(u).getHost())&&"https".equals(Uri.parse(u).getScheme());}
 void meter(){if(listo||!enTienda())return;w.evaluateJavascript("("+js.replaceFirst("(?s)^//[^\\n]*\\n","").trim()+")("+lista+",false)",null);}
 final Runnable mira=new Runnable(){public void run(){h.postDelayed(this,1200);if(listo||!enTienda())return;
  w.evaluateJavascript("window.__chg?JSON.stringify({f:__chg.f,t:__chg.txt}):''",v->{if(listo||v==null||v.length()<5){if(!listo)meter();return;}
   try{JSONObject o=new JSONObject((String)new JSONTokener(v).nextValue());String f=o.getString("f"),t=o.getString("t");if(f.equals("listo")){listo=true;CookieManager.getInstance().flush();t+=" Elegí la entrega y pagá ahí.";}di(sup+": "+t);}catch(Exception e){}});}};
 @Override protected void onSaveInstanceState(Bundle b){super.onSaveInstanceState(b);w.saveState(b);b.putString("host",host);b.putString("lista",lista);b.putString("sup",sup);b.putBoolean("listo",listo);b.putString("txt",txt.getText().toString());}
 @Override public void onBackPressed(){if(w.canGoBack())w.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){h.removeCallbacksAndMessages(null);super.onDestroy();}
}

package com.gengiskhan.iportalps;

import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.ViewConfiguration;
import android.view.animation.LinearInterpolator;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private int pickFileCb = -1;
    private String pendingSaveContent = null;
    private static final int REQ_PICK = 41;
    private static final int REQ_SAVE = 42;
    private static final int REQ_CHOOSER = 43;

    // Janelas de gerenciador abertas (sessões preservadas ao minimizar/alternar)
    private static class Session {
        String id, name, url;
        WebView view;
        FrameLayout container;   // WebView + indicador de puxar para atualizar
        FrameLayout pullIndicator; // circulo externo parado
        View pullSpinner;          // arco interno centrado, so ele gira
        ObjectAnimator pullAnimator;
        float pullAngle;
        boolean refreshing;
        LinearLayout tab;
        TextView tabLabel;
    }
    private final LinkedHashMap<String, Session> sessions = new LinkedHashMap<>();
    private String activeSessionId = null;
    private FrameLayout browserOverlay;
    private HorizontalScrollView tabsScroll;
    private LinearLayout tabsRow;
    private ValueAnimator framesMarginAnimator;
    private FrameLayout framesBox;
    private FrameLayout.LayoutParams overlayLp;
    // Posicao do trilho reposicionavel (web): "side" | "top" | "bottom".
    // A janela nativa deixa livre a faixa do trilho para os toques no
    // trilho chegarem a camada web em qualquer posicao.
    private String railPos = "side";
    // Barra de recentes desativada por padrão: só reserva faixa
    // depois que a camada web sincroniza uma escolha reativada.
    private boolean railEnabled = false;
    private String homeLabel = "Início";
    // Busca de PS5 na rede (nativa): cancelamento e sockets em andamento
    private volatile boolean searchCancelled = false;
    private final Set<DatagramSocket> searchUdpSockets =
        Collections.newSetFromMap(new ConcurrentHashMap<>());
    private ExecutorService searchExec = null;
    private android.net.wifi.WifiManager.MulticastLock searchMulticastLock = null;

    private static final String SHIM =
        "window.__iportalCbs={};window.__iportalSeq=0;" +
        "window.IPortalNative={" +
        "openPortal:function(u,n,id){IPortalNativeRaw.openPortal(u,n,id||u);}," +
        "closePortal:function(id){IPortalNativeRaw.closePortal(id);}," +
        "minimize:function(){IPortalNativeRaw.minimize();}," +
        "setChrome:function(p,l,e){IPortalNativeRaw.setChrome(p,l,e==null?0:e);}," +
        "setRailPos:function(p){IPortalNativeRaw.setRailPos(p);}," +
        "saveFile:function(n,c){IPortalNativeRaw.saveFile(n,c);}," +
        "pickFile:function(cb){var id=++window.__iportalSeq;window.__iportalCbs[id]=cb;IPortalNativeRaw.pickFile(id);}," +
        "searchPs5:function(onProgress,cb){var pid=++window.__iportalSeq;window.__iportalCbs[pid]=onProgress;var id=++window.__iportalSeq;window.__iportalCbs[id]=cb;IPortalNativeRaw.searchPs5(pid,id);}," +
        "cancelSearch:function(){IPortalNativeRaw.cancelSearch();}" +
        "};";

    // Corrige páginas que bloqueiam zoom (user-scalable=no / maximum-scale=1)
    private static final String VIEWPORT_FIX =
        "(function(){try{var m=document.querySelector('meta[name=viewport]');" +
        "if(!m){m=document.createElement('meta');m.name='viewport';document.head.appendChild(m);}" +
        "m.setAttribute('content','width=device-width, initial-scale=1, minimum-scale=0.25, maximum-scale=5, user-scalable=yes');" +
        "var st=document.createElement('style');" +
        "st.textContent='html{-webkit-text-size-adjust:100%}body{overflow:auto}';" +
        "document.head.appendChild(st);}catch(e){}})();";

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                v.evaluateJavascript(SHIM, null);
                // O app.js roda antes do shim existir: a primeira
                // sincronizacao do trilho se perdia e a margem nativa
                // ficava no padrao. Pede de novo agora que a ponte existe.
                v.evaluateJavascript(
                    "window.syncNativeChrome&&window.syncNativeChrome()", null);
            }
        });
        web.setWebChromeClient(fileChooserClient());
        web.addJavascriptInterface(new Bridge(), "IPortalNativeRaw");
        root.addView(web, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        browserOverlay = buildBrowserOverlay();
        browserOverlay.setVisibility(View.GONE);
        // Trilho REPOSICIONAVEL vive na camada web (abaixo). A janela
        // nativa do gerenciador deixa livre a faixa do trilho (lateral,
        // superior ou inferior) para os toques nele chegarem a camada
        // web; o botao Inicio fica no topo, ao lado das abas nativas.
        overlayLp = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
        // Sem margem inicial: a faixa do trilho so e reservada quando a
        // camada web sincroniza a posicao (ou ao abrir um gerenciador).
        // Reservar "side" por padrao deslocava a primeira carga.
        overlayLp.leftMargin = 0; overlayLp.topMargin = 0; overlayLp.bottomMargin = 0;
        root.addView(browserOverlay, overlayLp);

        setContentView(root);
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }

    // Largura/altura do trilho na camada web (CSS: --railw/--railh,
    // menores em telas estreitas). Viewport em dp ~= largura CSS.
    private int railWidthDp() {
        float wDp = getResources().getDisplayMetrics().widthPixels
            / getResources().getDisplayMetrics().density;
        return wDp <= 640 ? 64 : 70;
    }
    private int railHeightDp() {
        float wDp = getResources().getDisplayMetrics().widthPixels
            / getResources().getDisplayMetrics().density;
        return wDp <= 640 ? 76 : 80;
    }
    private void applyOverlayMargins() {
        if (overlayLp == null) return;
        overlayLp.leftMargin = 0;
        overlayLp.topMargin = 0;
        overlayLp.bottomMargin = 0;
        if (!railEnabled) { /* trilho desabilitado: tela toda */ }
        else if ("top".equals(railPos)) overlayLp.topMargin = dp(railHeightDp());
        else if ("bottom".equals(railPos)) overlayLp.bottomMargin = dp(railHeightDp());
        else overlayLp.leftMargin = dp(railWidthDp());
        if (browserOverlay != null) browserOverlay.setLayoutParams(overlayLp);
    }

    private FrameLayout buildBrowserOverlay() {
        // Conteudo em tela cheia atras; a fileira de abas fica sobreposta
        // no topo. Com um so gerenciador aberto ela some (fica so a
        // casinha do Inicio flutuando) e o conteudo ganha a altura toda;
        // as abas com nome so surgem a partir do segundo aberto.
        FrameLayout overlay = new FrameLayout(this);
        overlay.setBackgroundColor(Color.rgb(10, 17, 34));

        framesBox = new FrameLayout(this);
        overlay.addView(framesBox, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        tabsScroll = new HorizontalScrollView(this);
        tabsScroll.setHorizontalScrollBarEnabled(false);
        tabsScroll.setBackgroundColor(Color.rgb(19, 30, 56));
        tabsRow = new LinearLayout(this);
        tabsRow.setOrientation(LinearLayout.HORIZONTAL);
        tabsRow.setPadding(dp(8), dp(8), dp(8), 0);
        tabsScroll.addView(tabsRow);
        overlay.addView(tabsScroll, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.TOP));

        return overlay;
    }

    // Altura da fileira de abas (padding 8 + casinha 38+6) quando ha 2+
    // janelas; com uma so, o conteudo sobe ate o topo.
    private void animateFramesTopMargin(int target) {
        if (framesBox == null) return;
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) framesBox.getLayoutParams();
        if (framesMarginAnimator != null) framesMarginAnimator.cancel();
        int from = lp.topMargin;
        if (from == target) return;
        framesMarginAnimator = ValueAnimator.ofInt(from, target);
        framesMarginAnimator.setDuration(220);
        framesMarginAnimator.addUpdateListener(a -> {
            lp.topMargin = (Integer) a.getAnimatedValue();
            framesBox.setLayoutParams(lp);
        });
        framesMarginAnimator.start();
    }

    private Session active() {
        return activeSessionId == null ? null : sessions.get(activeSessionId);
    }

    private WebView newManagerWebView(final Session session) {
        WebView w = new WebView(this);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        // Zoom por pinça (sem barra fixa) e rolagem horizontal/vertical
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        s.setLayoutAlgorithm(WebSettings.LayoutAlgorithm.NORMAL);
        w.setInitialScale(0);
        w.setHorizontalScrollBarEnabled(true);
        w.setVerticalScrollBarEnabled(true);
        w.setScrollBarStyle(View.SCROLLBARS_INSIDE_OVERLAY);
        w.setOverScrollMode(View.OVER_SCROLL_ALWAYS);
        w.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String u) {
                v.evaluateJavascript(VIEWPORT_FIX, null);
                session.url = u;
                stopPullRefresh(session);
            }
            @Override public void onReceivedError(WebView v, android.webkit.WebResourceRequest req,
                    android.webkit.WebResourceError err) {
                if (req.isForMainFrame()) stopPullRefresh(session);
            }
        });
        w.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        // Upload dentro do gerenciador (ex.: enviar carga no Payload
        // Manager): sem WebChromeClient o input de arquivo nao faz nada.
        w.setWebChromeClient(fileChooserClient());
        installPullToRefresh(session, w);
        return w;
    }


    // Atualizar = puxar para baixo (pull-to-refresh), escolha do usuário.
    // Sem botão fixo e sem menu ao segurar a aba: zoom é pinça, trocar de
    // janela é nas abas/trilho, voltar é o botão do aparelho. O gesto só
    // engata com a página no topo e arrasto vertical suficiente, para não
    // conflitar com a rolagem normal; dois dedos (pinça) cancelam.
    private void installPullToRefresh(final Session session, final WebView w) {
        final int slop = ViewConfiguration.get(this).getScaledTouchSlop();
        final float[] start = new float[2];
        final boolean[] state = new boolean[2]; // [0]=candidato [1]=engatado
        w.setOnTouchListener((v, e) -> {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    start[0] = e.getX(); start[1] = e.getY();
                    state[0] = !session.refreshing && w.getScrollY() <= 0
                        && !w.canScrollVertically(-1);
                    state[1] = false;
                    return false;
                case MotionEvent.ACTION_POINTER_DOWN:
                    state[0] = false;
                    if (state[1]) { state[1] = false; hidePullIndicator(session); }
                    return false;
                case MotionEvent.ACTION_MOVE: {
                    if (!state[0] || e.getPointerCount() != 1) return false;
                    float dy = e.getY() - start[1];
                    float dx = e.getX() - start[0];
                    if (!state[1]) {
                        if (dy > slop && dy > Math.abs(dx)
                                && w.getScrollY() <= 0 && !w.canScrollVertically(-1)) {
                            state[1] = true;
                        } else if (dy < -slop || Math.abs(dx) > dy) {
                            state[0] = false;
                            return false;
                        } else {
                            return false;
                        }
                    }
                    showPullIndicator(session, Math.max(0, dy));
                    return true; // consome: a página não rola enquanto puxa
                }
                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL: {
                    if (!state[1]) { state[0] = false; return false; }
                    float dy = e.getY() - start[1];
                    state[0] = false; state[1] = false;
                    if (e.getActionMasked() == MotionEvent.ACTION_UP && dy >= dp(72)) {
                        session.refreshing = true;
                        showPullIndicator(session, dp(72));
                        // Giro uniforme: continua DO angulo atual, mesmo
                        // sentido, velocidade angular constante (linear,
                        // 800ms/volta), sem salto nem inversao.
                        if (session.pullAnimator != null) session.pullAnimator.cancel();
                        session.pullAnimator = ObjectAnimator.ofFloat(
                            session.pullSpinner, View.ROTATION,
                            session.pullAngle, session.pullAngle + 360f);
                        session.pullAnimator.setDuration(800);
                        session.pullAnimator.setRepeatCount(ValueAnimator.INFINITE);
                        session.pullAnimator.setInterpolator(new LinearInterpolator());
                        session.pullAnimator.start();
                        w.reload();
                    } else {
                        hidePullIndicator(session);
                    }
                    return true;
                }
                default:
                    return false;
            }
        });
    }

    // Angulo proporcional e continuo ao arrasto: 0..360deg ao longo do
    // limiar. So o arco interno gira, centrado no eixo (nada de glifo de
    // texto fora do centro orbitando); o circulo externo fica parado.
    private void showPullIndicator(Session session, float dy) {
        FrameLayout ind = session.pullIndicator;
        if (ind == null) return;
        float p = Math.min(1f, Math.max(0f, dy) / dp(72));
        session.pullAngle = p * 360f;
        ind.setAlpha(p);
        ind.setTranslationY(-dp(52) + dp(62) * p);
        if (session.pullSpinner != null)
            session.pullSpinner.setRotation(session.pullAngle);
    }

    private void hidePullIndicator(Session session) {
        FrameLayout ind = session.pullIndicator;
        if (ind == null) return;
        if (session.pullAnimator != null) {
            session.pullAnimator.cancel();
            session.pullAnimator = null;
        }
        session.pullAngle = 0f;
        if (session.pullSpinner != null) session.pullSpinner.setRotation(0f);
        ind.setAlpha(0f);
        ind.setTranslationY(-dp(52));
    }

    private void stopPullRefresh(Session session) {
        if (session.refreshing) {
            session.refreshing = false;
            hidePullIndicator(session);
        }
    }

    private FrameLayout buildSessionContainer(Session session) {
        FrameLayout box = new FrameLayout(this);
        box.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        box.addView(session.view);
        FrameLayout ind = new FrameLayout(this);
        GradientDrawable bg = new GradientDrawable();
        bg.setShape(GradientDrawable.OVAL);
        bg.setColor(Color.argb(242, 16, 26, 48));
        bg.setStroke(dp(2), Color.rgb(47, 123, 255));
        ind.setBackground(bg);
        ind.setAlpha(0f);
        ind.setTranslationY(-dp(52));
        // Arco desenhado centrado no eixo de rotacao: trilho fraco +
        // arco de 90deg, ambos no mesmo centro geometrico da view.
        View spinner = new View(this) {
            private final Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final Paint arc = new Paint(Paint.ANTI_ALIAS_FLAG);
            {
                track.setStyle(Paint.Style.STROKE);
                track.setStrokeWidth(dp(2) + 1f);
                track.setColor(Color.argb(64, 255, 255, 255));
                arc.setStyle(Paint.Style.STROKE);
                arc.setStrokeWidth(dp(2) + 1f);
                arc.setStrokeCap(Paint.Cap.ROUND);
                arc.setColor(Color.WHITE);
            }
            @Override protected void onDraw(Canvas canvas) {
                float sw = arc.getStrokeWidth();
                RectF r = new RectF(sw / 2, sw / 2,
                    getWidth() - sw / 2, getHeight() - sw / 2);
                canvas.drawArc(r, 0, 360, false, track);
                canvas.drawArc(r, -90, 90, false, arc);
            }
        };
        FrameLayout.LayoutParams spinLp = new FrameLayout.LayoutParams(dp(26), dp(26));
        spinLp.gravity = Gravity.CENTER;
        spinner.setLayoutParams(spinLp);
        ind.addView(spinner);
        session.pullSpinner = spinner;
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(44), dp(44));
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.topMargin = dp(10);
        ind.setLayoutParams(lp);
        box.addView(ind);
        session.pullIndicator = ind;
        session.container = box;
        return box;
    }

    private void openSession(String url, String name, String id) {
        applyOverlayMargins();
        Session session = sessions.get(id);
        if (session == null) {
            session = new Session();
            session.id = id; session.name = name; session.url = url;
            session.view = newManagerWebView(session);
            sessions.put(id, session);
            framesBox.addView(buildSessionContainer(session));
            session.view.loadUrl(url);
        }
        showSession(id);
    }

    private void showSession(String id) {
        if (!sessions.containsKey(id)) return;
        activeSessionId = id;
        browserOverlay.setVisibility(View.VISIBLE);
        for (Session s : sessions.values())
            s.container.setVisibility(s.id.equals(id) ? View.VISIBLE : View.GONE);
        rebuildTabs();
        notifyJs("focus", id);
    }

    private void notifyJs(String type, String id) {
        String js = "window.dispatchEvent(new CustomEvent('iportal-native',{detail:{type:"
            + JSONObject.quote(type) + ",id:" + (id == null ? "null" : JSONObject.quote(id)) + "}}))";
        web.evaluateJavascript(js, null);
    }

    private void minimizeBrowser() {
        // Volta à grade sem fechar: WebViews continuam vivos, sessão preservada
        browserOverlay.setVisibility(View.GONE);
        notifyJs("minimize", null);
    }

    private void closeSession(String id) {
        Session s = sessions.remove(id);
        if (s == null) return;
        notifyJs("close", id);
        framesBox.removeView(s.container);
        s.view.stopLoading();
        s.view.destroy();
        if (id.equals(activeSessionId)) {
            activeSessionId = null;
            if (!sessions.isEmpty()) {
                List<String> ids = new ArrayList<>(sessions.keySet());
                showSession(ids.get(ids.size() - 1));
                return;
            }
            browserOverlay.setVisibility(View.GONE);
        }
        rebuildTabs();
    }

    private void rebuildTabs() {
        tabsRow.removeAllViews();
        // Um so gerenciador aberto: sem aba e sem nome; fica so a
        // casinha do Inicio no canto superior e o conteudo em tela
        // cheia. As abas com nome + x so aparecem a partir do
        // segundo gerenciador aberto.
        boolean single = sessions.size() < 2;
        tabsScroll.setBackgroundColor(single ? Color.TRANSPARENT : Color.rgb(19, 30, 56));
        FrameLayout.LayoutParams tslp = (FrameLayout.LayoutParams) tabsScroll.getLayoutParams();
        tslp.width = single ? FrameLayout.LayoutParams.WRAP_CONTENT
                            : FrameLayout.LayoutParams.MATCH_PARENT;
        tabsScroll.setLayoutParams(tslp);
        animateFramesTopMargin(single ? 0 : dp(52));
        // Botao Inicio no topo (casinha, sem nome): minimiza sem fechar.
        LinearLayout home = new LinearLayout(this);
        home.setOrientation(LinearLayout.VERTICAL);
        home.setGravity(Gravity.CENTER);
        if (single) home.setPadding(dp(0), dp(0), dp(0), dp(0));
        else home.setPadding(dp(6), dp(0), dp(6), dp(6));
        home.setContentDescription(homeLabel);
        TextView homeIcon = new TextView(this);
        homeIcon.setText("⌂");
        homeIcon.setTextSize(22);
        homeIcon.setTextColor(Color.WHITE);
        homeIcon.setGravity(Gravity.CENTER);
        GradientDrawable homeBg = new GradientDrawable();
        homeBg.setCornerRadius(dp(12));
        homeBg.setColor(Color.rgb(26, 108, 255));
        homeIcon.setBackground(homeBg);
        homeIcon.setLayoutParams(new LinearLayout.LayoutParams(dp(38), dp(38)));
        home.addView(homeIcon);
        home.setOnClickListener(v -> minimizeBrowser());
        if (single) {
            tabsRow.addView(home);
            return;
        }
        tabsRow.addView(home);
        for (final Session s : sessions.values()) {
            LinearLayout tab = new LinearLayout(this);
            tab.setOrientation(LinearLayout.HORIZONTAL);
            tab.setGravity(Gravity.CENTER_VERTICAL);
            tab.setPadding(dp(14), dp(8), dp(8), dp(8));
            GradientDrawable bg = new GradientDrawable();
            bg.setCornerRadii(new float[]{dp(12), dp(12), dp(12), dp(12), 0, 0, 0, 0});
            boolean isActive = s.id.equals(activeSessionId);
            bg.setColor(isActive ? Color.rgb(10, 17, 34) : Color.rgb(27, 42, 77));
            bg.setStroke(dp(1), Color.rgb(38, 54, 94));
            tab.setBackground(bg);
            TextView label = new TextView(this);
            label.setText(s.name);
            label.setTextSize(13.5f);
            label.setTextColor(isActive ? Color.WHITE : Color.rgb(147, 165, 201));
            if (isActive) label.setTypeface(Typeface.DEFAULT_BOLD);
            label.setSingleLine(true);
            label.setMaxWidth(dp(170));
            label.setEllipsize(android.text.TextUtils.TruncateAt.END);
            TextView x = new TextView(this);
            x.setText("×");
            x.setTextSize(16);
            x.setTextColor(Color.rgb(147, 165, 201));
            x.setPadding(dp(8), 0, dp(4), 0);
            x.setOnClickListener(v -> {
                closeSession(s.id);
                // avisa a camada web: fechar pela aba fecha só a janela;
                // o ícone continua na barra como recente, sem a luz verde
                web.evaluateJavascript(
                    "window.closeWindow&&window.closeWindow(" + JSONObject.quote(s.id) + ")", null);
            });
            tab.addView(label);
            tab.addView(x);
            tab.setOnClickListener(v -> showSession(s.id));
            LinearLayout.LayoutParams tp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            tp.setMargins(0, 0, dp(6), 0);
            tab.setLayoutParams(tp);
            s.tab = tab; s.tabLabel = label;
            tabsRow.addView(tab);
        }
    }

    // Seletor de arquivos do WebView (upload nos gerenciadores e na
    // camada web): respeita accept e selecao multipla do input,
    // cancelamento devolve null e um pedido novo cancela o anterior.
    private WebChromeClient fileChooserClient() {
        return new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb,
                    FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                android.content.Intent i = new android.content.Intent(
                    android.content.Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                String[] accept = params == null ? null : params.getAcceptTypes();
                java.util.List<String> mimes = new ArrayList<>();
                if (accept != null) {
                    for (String a : accept) {
                        if (a == null) continue;
                        for (String part : a.split(",")) {
                            String t = part.trim().toLowerCase(java.util.Locale.US);
                            // extensoes (.elf/.bin/.pkg) nao sao MIME:
                            // o seletor do Android filtraria tudo fora.
                            if (t.contains("/") && !t.startsWith(".")) mimes.add(t);
                        }
                    }
                }
                if (mimes.size() == 1) {
                    i.setType(mimes.get(0));
                } else {
                    i.setType("*/*");
                    if (mimes.size() > 1)
                        i.putExtra(android.content.Intent.EXTRA_MIME_TYPES,
                            mimes.toArray(new String[0]));
                }
                if (params != null
                        && params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE)
                    i.putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(i, REQ_CHOOSER); }
                catch (Exception e) {
                    // Sem app de arquivos: tenta o seletor generico
                    try {
                        android.content.Intent g = new android.content.Intent(
                            android.content.Intent.ACTION_GET_CONTENT);
                        g.setType("*/*");
                        g.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                        if (params != null
                                && params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE)
                            g.putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE, true);
                        startActivityForResult(
                            android.content.Intent.createChooser(g, null), REQ_CHOOSER);
                    } catch (Exception e2) {
                        if (fileCallback != null) fileCallback.onReceiveValue(null);
                        fileCallback = null;
                        return false;
                    }
                }
                return true;
            }
        };
    }

    private void jsCallback(final int id, final String jsArg) {
        runOnUiThread(() -> web.evaluateJavascript(
            "window.__iportalCbs&&window.__iportalCbs[" + id + "]&&window.__iportalCbs[" + id + "](" + jsArg + ")", null));
    }

    public class Bridge {
        @JavascriptInterface public void openPortal(String url, String name, String id) {
            runOnUiThread(() -> openSession(url, name, id));
        }
        @JavascriptInterface public void closePortal(String id) {
            runOnUiThread(() -> closeSession(id));
        }
        @JavascriptInterface public void minimize() {
            runOnUiThread(() -> minimizeBrowser());
        }
        @JavascriptInterface public void setChrome(String pos, String label, int enabled) {
            runOnUiThread(() -> {
                if (pos != null) railPos = pos;
                if (label != null && !label.isEmpty()) homeLabel = label;
                railEnabled = enabled != 0;
                applyOverlayMargins();
                if (!sessions.isEmpty()) rebuildTabs();
            });
        }
        @JavascriptInterface public void setRailPos(String pos) {
            runOnUiThread(() -> {
                if (pos != null) railPos = pos;
                applyOverlayMargins();
            });
        }
        @JavascriptInterface public void saveFile(String name, String content) {
            pendingSaveContent = content;
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_CREATE_DOCUMENT);
            i.setType("application/json");
            i.putExtra(android.content.Intent.EXTRA_TITLE, name);
            i.addCategory(android.content.Intent.CATEGORY_OPENABLE);
            try { startActivityForResult(i, REQ_SAVE); }
            catch (Exception e) { toast("save failed"); }
        }
        @JavascriptInterface public void pickFile(int cbId) {
            pickFileCb = cbId;
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
            i.setType("*/*");
            i.addCategory(android.content.Intent.CATEGORY_OPENABLE);
            try { startActivityForResult(i, REQ_PICK); }
            catch (Exception e) { jsCallback(cbId, "null"); }
        }
        @JavascriptInterface public void searchPs5(final int progressCb, final int cbId) {
            new Thread(() -> {
                try {
                    JSONObject raw = doSearchPs5(progressCb);
                    jsCallback(cbId, raw.toString());
                } catch (Exception e) {
                    jsCallback(cbId, "{\"error\":\"search failed\"}");
                }
            }).start();
        }
        @JavascriptInterface public void cancelSearch() {
            searchCancelled = true;
            for (DatagramSocket s : searchUdpSockets) {
                try { s.close(); } catch (Exception ignored) {}
            }
            if (searchExec != null) searchExec.shutdownNow();
        }
    }

    // ---- Busca de PS5 na rede (camadas, agrupamento fica no JS) ----
    // Descoberta UDP 9302 (SRCH) + TCP só nas portas 9021 (elfldr) e
    // 8084 (Payload Manager), nessa ordem, + assinatura HTTP do
    // Payload Manager. Outras portas geravam falso positivo. Na 9021
    // só conecta e fecha, nunca envia dados. Só sub-redes /24 privadas.
    private static final int[] SEARCH_PORTS = {9021, 8084};

    private static boolean isPrivateIpv4(byte[] a) {
        int b0 = a[0] & 0xFF, b1 = a[1] & 0xFF;
        return b0 == 10 || (b0 == 172 && b1 >= 16 && b1 <= 31)
            || (b0 == 192 && b1 == 168) || (b0 == 169 && b1 == 254);
    }
    private void searchProgress(int progressCb, String phase, int pct) {
        jsCallback(progressCb, "{\"phase\":" + JSONObject.quote(phase)
            + ",\"pct\":" + pct + "}");
    }
    private JSONObject doSearchPs5(int progressCb) throws Exception {
        searchCancelled = false;
        JSONObject raw = new JSONObject();
        JSONArray discovery = new JSONArray();
        JSONArray openPorts = new JSONArray();
        JSONArray payloadManager = new JSONArray();
        raw.put("discovery", discovery);
        raw.put("openPorts", openPorts);
        raw.put("payloadManager", payloadManager);

        // Interfaces IPv4 privadas (uma por sub-rede /24)
        List<Inet4Address> ifaces = new ArrayList<>();
        List<InetAddress> broadcasts = new ArrayList<>();
        Set<String> seenSubnets = new HashSet<>();
        Enumeration<NetworkInterface> nis = NetworkInterface.getNetworkInterfaces();
        while (nis != null && nis.hasMoreElements()) {
            NetworkInterface ni = nis.nextElement();
            if (!ni.isUp() || ni.isLoopback()) continue;
            for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                InetAddress addr = ia.getAddress();
                if (!(addr instanceof Inet4Address)) continue;
                if (!isPrivateIpv4(addr.getAddress())) continue;
                String ip = addr.getHostAddress();
                String subnet = ip.substring(0, ip.lastIndexOf('.'));
                if (!seenSubnets.add(subnet)) continue;
                ifaces.add((Inet4Address) addr);
                broadcasts.add(ia.getBroadcast() != null
                    ? ia.getBroadcast() : InetAddress.getByName(subnet + ".255"));
            }
        }
        JSONArray ifaceIps = new JSONArray();
        for (Inet4Address a : ifaces) ifaceIps.put(a.getHostAddress());
        raw.put("interfaces", ifaceIps);
        if (ifaces.isEmpty()) { raw.put("scannedHosts", 0); return raw; }

        // MulticastLock: alguns aparelhos filtram broadcast sem ele
        try {
            android.net.wifi.WifiManager wifi = (android.net.wifi.WifiManager)
                getApplicationContext().getSystemService(WIFI_SERVICE);
            if (wifi != null) {
                searchMulticastLock = wifi.createMulticastLock("iportal-search");
                searchMulticastLock.setReferenceCounted(false);
                searchMulticastLock.acquire();
            }
        } catch (Exception ignored) {}
        try {
            // 1) Descoberta UDP 9302
            searchProgress(progressCb, "discovery", 2);
            final Set<String> foundIps = ConcurrentHashMap.newKeySet();
            final byte[] srch = ("SRCH * HTTP/1.1\n"
                + "device-discovery-protocol-version:00030010\n")
                .getBytes(StandardCharsets.UTF_8);
            List<Thread> udpThreads = new ArrayList<>();
            for (int k = 0; k < ifaces.size(); k++) {
                final Inet4Address iface = ifaces.get(k);
                final InetAddress bcast = broadcasts.get(k);
                Thread th = new Thread(() -> {
                    DatagramSocket sock = null;
                    try {
                        sock = new DatagramSocket(0, iface);
                        sock.setBroadcast(true);
                        sock.setSoTimeout(200);
                        searchUdpSockets.add(sock);
                        long deadline = System.currentTimeMillis() + 1400;
                        long nextSend = 0;
                        byte[] buf = new byte[4096];
                        while (!searchCancelled && System.currentTimeMillis() < deadline) {
                            if (System.currentTimeMillis() >= nextSend) {
                                for (InetAddress target : new InetAddress[]{
                                        bcast, InetAddress.getByName("255.255.255.255")}) {
                                    try {
                                        sock.send(new DatagramPacket(
                                            srch, srch.length, target, 9302));
                                    } catch (Exception ignored) {}
                                }
                                nextSend = System.currentTimeMillis() + 350;
                            }
                            try {
                                DatagramPacket resp = new DatagramPacket(buf, buf.length);
                                sock.receive(resp);
                                String ip = resp.getAddress().getHostAddress();
                                String text = new String(resp.getData(), 0,
                                    resp.getLength(), StandardCharsets.UTF_8);
                                JSONObject parsed = parseDiscovery(text, ip);
                                if (parsed != null && foundIps.add(ip)) {
                                    synchronized (discovery) { discovery.put(parsed); }
                                }
                            } catch (java.net.SocketTimeoutException ignored) {
                            } catch (Exception e) { break; }
                        }
                    } catch (Exception ignored) {
                    } finally {
                        if (sock != null) {
                            searchUdpSockets.remove(sock);
                            try { sock.close(); } catch (Exception ignored) {}
                        }
                    }
                });
                udpThreads.add(th);
                th.start();
            }
            for (Thread th : udpThreads) th.join(2500);
            if (searchCancelled) { raw.put("cancelled", true); return raw; }

            // 2) TCP nas portas dos gerenciadores (concorrência limitada)
            searchProgress(progressCb, "ports", 8);
            Set<String> hostSet = new HashSet<>();
            for (Inet4Address iface : ifaces) {
                String ip = iface.getHostAddress();
                String prefix = ip.substring(0, ip.lastIndexOf('.') + 1);
                int own = Integer.parseInt(ip.substring(ip.lastIndexOf('.') + 1));
                for (int i = 1; i <= 254; i++)
                    if (i != own) hostSet.add(prefix + i);
            }
            hostSet.addAll(foundIps);
            List<String> hosts = new ArrayList<>(hostSet);
            raw.put("scannedHosts", hosts.size());
            final int total = hosts.size() * SEARCH_PORTS.length;
            final AtomicInteger finished = new AtomicInteger();
            final CountDownLatch latch = new CountDownLatch(total);
            searchExec = Executors.newFixedThreadPool(48);
            for (String host : hosts) {
                for (int port : SEARCH_PORTS) {
                    final String h = host;
                    final int p = port;
                    searchExec.execute(() -> {
                        try {
                            if (!searchCancelled && tcpProbe(h, p, 320)) {
                                JSONObject o = new JSONObject();
                                o.put("ip", h);
                                o.put("port", p);
                                synchronized (openPorts) { openPorts.put(o); }
                            }
                        } catch (Exception ignored) {
                        } finally {
                            int f = finished.incrementAndGet();
                            if (f % 40 == 0 || f == total)
                                searchProgress(progressCb, "ports",
                                    8 + (int) (82.0 * f / Math.max(1, total)));
                            latch.countDown();
                        }
                    });
                }
            }
            latch.await();
            searchExec.shutdownNow();
            searchExec = null;
            if (searchCancelled) { raw.put("cancelled", true); return raw; }

            // 3) Assinatura HTTP do Payload Manager na 8084
            searchProgress(progressCb, "confirm", 93);
            Set<String> pmCandidates = new HashSet<>();
            synchronized (openPorts) {
                for (int i = 0; i < openPorts.length(); i++) {
                    JSONObject o = openPorts.getJSONObject(i);
                    if (o.getInt("port") == 8084) pmCandidates.add(o.getString("ip"));
                }
            }
            for (String ip : pmCandidates) {
                if (searchCancelled) break;
                if (payloadManagerSignature(ip)) payloadManager.put(ip);
            }
            searchProgress(progressCb, "done", 100);
            raw.put("cancelled", false);
            return raw;
        } finally {
            if (searchMulticastLock != null && searchMulticastLock.isHeld()) {
                try { searchMulticastLock.release(); } catch (Exception ignored) {}
            }
            searchMulticastLock = null;
        }
    }
    private static JSONObject parseDiscovery(String text, String ip) {
        try {
            String[] lines = text.split("\r?\n");
            if (lines.length == 0) return null;
            Map<String, String> headers = new LinkedHashMap<>();
            for (String line : lines) {
                int i = line.indexOf(':');
                if (i > 0) headers.put(line.substring(0, i).trim().toLowerCase(),
                    line.substring(i + 1).trim());
            }
            boolean standby = lines[0].contains("620")
                || lines[0].toLowerCase().contains("standby");
            String name = headers.containsKey("host-name") ? headers.get("host-name") : "";
            String proto = headers.containsKey("device-discovery-protocol-version")
                ? headers.get("device-discovery-protocol-version") : "";
            if (name.isEmpty() && proto.isEmpty()
                    && !lines[0].contains("200") && !lines[0].contains("620"))
                return null;
            JSONObject o = new JSONObject();
            o.put("ip", ip);
            o.put("name", name);
            o.put("standby", standby);
            o.put("state", standby ? "standby" : "ready");
            o.put("hostType", headers.containsKey("host-type") ? headers.get("host-type") : "");
            o.put("systemVersion", headers.containsKey("system-version")
                ? headers.get("system-version") : "");
            o.put("runningApp", headers.containsKey("running-app-name")
                ? headers.get("running-app-name") : "");
            return o;
        } catch (Exception e) { return null; }
    }
    private static boolean tcpProbe(String ip, int port, int timeoutMs) {
        Socket sock = new Socket();
        try {
            sock.connect(new InetSocketAddress(ip, port), timeoutMs);
            return true; // conecta e fecha, sem enviar nada (9021 = ELF Loader)
        } catch (Exception e) {
            return false;
        } finally {
            try { sock.close(); } catch (Exception ignored) {}
        }
    }
    private static boolean payloadManagerSignature(String ip) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL("http://" + ip + ":8084/").openConnection();
            c.setConnectTimeout(1600);
            c.setReadTimeout(1600);
            c.setRequestProperty("User-Agent", "IPortalPS");
            try (InputStream in = c.getInputStream();
                 ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0 && out.size() < 65536)
                    out.write(buf, 0, n);
                String body = out.toString(StandardCharsets.UTF_8.name());
                return Pattern.compile("payload[\\s_-]*manager",
                    Pattern.CASE_INSENSITIVE).matcher(body).find();
            }
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void toast(String msg) {
        runOnUiThread(() -> Toast.makeText(this, msg, Toast.LENGTH_SHORT).show());
    }

    @Override protected void onActivityResult(int req, int result, android.content.Intent data) {
        super.onActivityResult(req, result, data);
        if (req == REQ_CHOOSER) {
            if (fileCallback != null) {
                Uri[] uris = null;
                if (result == RESULT_OK && data != null) {
                    if (data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                        uris = new Uri[data.getClipData().getItemCount()];
                        for (int k = 0; k < uris.length; k++)
                            uris[k] = data.getClipData().getItemAt(k).getUri();
                    } else if (data.getData() != null) {
                        uris = new Uri[]{data.getData()};
                    }
                }
                fileCallback.onReceiveValue(uris);
                fileCallback = null;
            }
        } else if (req == REQ_PICK) {
            String text = null;
            if (result == RESULT_OK && data != null && data.getData() != null) {
                try (InputStream in = getContentResolver().openInputStream(data.getData());
                     BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                    StringBuilder sb = new StringBuilder(); String line;
                    while ((line = r.readLine()) != null) sb.append(line).append('\n');
                    text = sb.toString();
                } catch (Exception ignored) {}
            }
            if (pickFileCb >= 0) jsCallback(pickFileCb, text == null ? "null" : JSONObject.quote(text));
            pickFileCb = -1;
        } else if (req == REQ_SAVE) {
            if (result == RESULT_OK && data != null && data.getData() != null && pendingSaveContent != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    out.write(pendingSaveContent.getBytes(StandardCharsets.UTF_8));
                    toast("OK");
                } catch (Exception e) { toast("save failed"); }
            }
            pendingSaveContent = null;
        }
    }

    @Override public void onBackPressed() {
        if (browserOverlay.getVisibility() == View.VISIBLE) {
            Session s = active();
            if (s != null && s.view.canGoBack()) s.view.goBack();
            else minimizeBrowser();
        } else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}

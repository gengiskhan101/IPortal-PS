// IPortal PS V0.1.0 beta — standalone local app
'use strict';
const VERSION='V0.1.0 beta';
const PRESETS=[
 {id:'payload-manager',name:'Payload Manager',port:8084,icon:'gridpayload',color:'#f59e0b'},
 {id:'prospero-manager',name:'Prospero Manager',port:7070,icon:'orbitconsole',color:'#0070d1'},
 {id:'shadowmountplus',name:'ShadowMountPlus',port:10101,icon:'wizard',color:'#8b5cf6'},
 {id:'ps5-download-manager',name:'PS5 Download Manager',port:8130,icon:'ps5download',color:'#06b6d4'},
 {id:'cheatrunner',name:'CheatRunner',port:9999,icon:'gamepad',color:'#ec4899'},
 {id:'pkg-manager',name:'PKG Manager',port:8844,icon:'package',color:'#14b8a6'},
 {id:'ps5-cleanup',name:'PS5 Cleanup',port:9100,icon:'cleanup',color:'#22c55e'}
];
// Padrões antigos (pré-30/12): migração de ícone só para quem ainda
// está exatamente neles; escolha do usuário é preservada.
const PRESET_OLD_DEFAULTS={
 'Payload Manager':{icon:'zap',color:'#f59e0b'},
 'Prospero Manager':{icon:'console',color:'#0070d1'},
 'ShadowMountPlus':{icon:'harddrive',color:'#8b5cf6'},
 'CheatRunner':{icon:'shield',color:'#ec4899'},
 'PKG Manager':{icon:'package',color:'#14b8a6'},
 'PS5 Cleanup':{icon:'wrench',color:'#22c55e'}
};
const svgWrap=inner=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+inner+'</svg>';
// Ícones PNG enviados por Claudio (30/12), branco sobre transparência,
// normalizados em canvas 256x256 (www/icons/). A cor de cada portal
// continua sendo o fundo do tile; o desenho branco fica por cima.
const pngIcon=file=>'<img class="ic-png" src="icons/'+file+'" alt="" draggable="false">';
const PNG_ICON_KEYS=['gridpayload','orbitconsole','wizard','ps5download','cleanup'];
// DualSense: imagem encaminhada pelo usuário, como máscara na cor do tema (currentColor)
function dualsenseSvg(cls){return '<span class="ds-mask '+(cls||'')+'" role="img" aria-label="DualSense"></span>';}
const ICONS={
 gamepad:dualsenseSvg(),
 gridpayload:pngIcon('plm.png'),
 orbitconsole:pngIcon('prospero.png'),
 wizard:pngIcon('shadowmount.png'),
 ps5download:pngIcon('download.png'),
 cleanup:pngIcon('clean.png'),
 topics:svgWrap('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M7 15h.01M11 15h.01"/>'),
 home:svgWrap('<path d="m3 10.5 9-7.5 9 7.5"/><path d="M5.5 9v11.5h13V9"/><path d="M9.8 20.5v-5.7h4.4v5.7"/>'),
 console:svgWrap('<path d="M6.2 2.6C4.4 8 4.4 16 6.2 21.4M17.8 2.6c1.8 5.4 1.8 13.4 0 18.8"/><path d="M6.2 2.9Q12 0.9 17.8 2.9"/><path d="M10.1 4.6v14M13.9 4.6v14"/><circle cx="12" cy="17.4" r="0.7" fill="currentColor"/><path d="M3.8 21.7h16.4"/>'),
 files:svgWrap('<path d="M20 7h-3a2 2 0 0 1-2-2V2"/><path d="M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h6l5 5v9a2 2 0 0 1-2 2z"/><path d="M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8"/>'),
 folder:svgWrap('<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.57l-1.54 6a2 2 0 0 1-1.95 1.43H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>'),
 terminal:svgWrap('<path d="m7 9 3 3-3 3M12 15h5"/><rect x="3" y="4" width="18" height="16" rx="2"/>'),
 harddrive:svgWrap('<path d="M22 12H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><path d="M6 16h.01M10 16h.01"/>'),
 monitor:svgWrap('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>'),
 globe:svgWrap('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>'),
 zap:svgWrap('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>'),
 wrench:svgWrap('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
 database:svgWrap('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>'),
 cpu:svgWrap('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2"/>'),
 film:svgWrap('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>'),
 music:svgWrap('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
 camera:svgWrap('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3.5"/>'),
 wifi:svgWrap('<path d="M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0M2 8.82a15 15 0 0 1 20 0"/><path d="M12 20h.01"/>'),
 package:svgWrap('<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12M3.3 7 12 12l8.7-5M7.5 4.27l9 5.15"/>'),
 rocket:svgWrap('<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>'),
 server:svgWrap('<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01M6 18h.01"/>'),
 download:svgWrap('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
 upload:svgWrap('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
 shield:svgWrap('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'),
 star:svgWrap('<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z"/>'),
 trash:svgWrap('<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>')
};
// aliases de versões anteriores / backup da web
ICONS.payload=ICONS.zap; ICONS.disc=ICONS.harddrive; ICONS.wand=ICONS.wizard;
ICONS.broom=ICONS.cleanup; ICONS.bolt=ICONS.zap;
const ICON_KEYS=['gamepad','gridpayload','orbitconsole','wizard','ps5download','cleanup','console','files','folder','terminal','harddrive','monitor','globe','zap','wrench','database','cpu','film','music','camera','wifi','package','rocket','server','download','upload','shield'];
// Cores antigas primeiro (valores salvos continuam válidos) + novas.
const COLORS=['#0070d1','#06b6d4','#8b5cf6','#ec4899','#ef4444','#f97316','#f59e0b','#22c55e','#14b8a6','#64748b','#0284c7','#4f46e5','#9333ea','#c026d3','#e11d48','#65a30d','#ca8a04','#57534e'];
// Bandeiras em SVG offline (emoji de bandeira vira letras no Windows).
function flagSvg(code,suffix){
 const clip='fc-'+code+(suffix?'-'+suffix:'');
 const inner={
  BR:'<rect width="24" height="16" fill="#009739"/><path d="M12 2.2 21.4 8 12 13.8 2.6 8Z" fill="#fedD00"/><circle cx="12" cy="8" r="3.1" fill="#012169"/>',
  US:'<rect width="24" height="16" fill="#fff"/>'+[0,2,4,6,8,10,12].map(i=>'<rect y="'+(i*16/13)+'" width="24" height="'+(16/13)+'" fill="#b22234"/>').join('')+'<rect width="11" height="8.6" fill="#3c3b6e"/><circle cx="2.4" cy="2.2" r=".8" fill="#fff"/><circle cx="5.5" cy="2.2" r=".8" fill="#fff"/><circle cx="8.6" cy="2.2" r=".8" fill="#fff"/><circle cx="4" cy="4.6" r=".8" fill="#fff"/><circle cx="7" cy="4.6" r=".8" fill="#fff"/><circle cx="2.4" cy="7" r=".8" fill="#fff"/><circle cx="5.5" cy="7" r=".8" fill="#fff"/><circle cx="8.6" cy="7" r=".8" fill="#fff"/>',
  CN:'<rect width="24" height="16" fill="#de2910"/><path d="M5 2.6l.9 2.6 2.7.1-2.2 1.6.8 2.6L5 8 2.8 9.5l.8-2.6L1.4 5.3l2.7-.1Z" fill="#ffde00"/><circle cx="10.4" cy="3" r=".9" fill="#ffde00"/><circle cx="11.6" cy="5.4" r=".9" fill="#ffde00"/><circle cx="11.6" cy="8" r=".9" fill="#ffde00"/><circle cx="10.4" cy="10.2" r=".9" fill="#ffde00"/>',
  FR:'<rect width="8" height="16" fill="#0055a4"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#ef4135"/>',
  DE:'<rect width="24" height="5.34" fill="#151515"/><rect y="5.34" width="24" height="5.33" fill="#dd0000"/><rect y="10.67" width="24" height="5.33" fill="#ffce00"/>',
  IT:'<rect width="8" height="16" fill="#009246"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#ce2b37"/>',
  JP:'<rect width="24" height="16" fill="#fff"/><circle cx="12" cy="8" r="3.6" fill="#bc002d"/>',
  HU:'<rect width="24" height="5.34" fill="#cd2a3e"/><rect y="5.34" width="24" height="5.33" fill="#fff"/><rect y="10.67" width="24" height="5.33" fill="#436f4d"/>',
  PL:'<rect width="24" height="8" fill="#fff"/><rect y="8" width="24" height="8" fill="#dc143c"/>',
  RU:'<rect width="24" height="5.34" fill="#fff"/><rect y="5.34" width="24" height="5.33" fill="#0039a6"/><rect y="10.67" width="24" height="5.33" fill="#d52b1e"/>',
  ES:'<rect width="24" height="16" fill="#aa151b"/><rect y="4" width="24" height="8" fill="#f1bf00"/><rect x="5.4" y="6.2" width="3" height="3.6" rx=".6" fill="#aa151b"/>',
  UA:'<rect width="24" height="8" fill="#005bbb"/><rect y="8" width="24" height="8" fill="#ffd500"/>'
 }[code]||'<rect width="24" height="16" fill="#64748b"/>';
 return '<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><defs><clipPath id="'+clip+'"><rect width="24" height="16" rx="2.4"/></clipPath></defs><g clip-path="url(#'+clip+')">'+inner+'</g><rect width="23" height="15" x=".5" y=".5" rx="2.4" fill="none" stroke="rgba(0,0,0,.28)"/></svg>';
}
function chipStyle(color){const c=color||'#0070d1';return 'background:linear-gradient(135deg,'+c+','+c+'99);box-shadow:0 8px 20px '+c+'55';}
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
function defaultLang(){const n=(navigator.language||'pt-BR').toLowerCase();
 if(n.startsWith('pt'))return'pt-BR';if(n.startsWith('es'))return'es';if(n.startsWith('fr'))return'fr';
 if(n.startsWith('de'))return'de';if(n.startsWith('it'))return'it';if(n.startsWith('ja'))return'ja';
 if(n.startsWith('zh'))return'zh-CN';if(n.startsWith('hu'))return'hu';if(n.startsWith('pl'))return'pl';
 if(n.startsWith('ru'))return'ru';if(n.startsWith('uk'))return'uk';
 if(n.startsWith('en'))return'en';return'pt-BR';}
let state;
try{state=JSON.parse(localStorage.getItem('iportal-ps')||'null')}catch(e){state=null}
if(!state||!state.consoles){state={consoles:[{id:uid(),name:'PS5',ip:'',portals:[]}],active:null,theme:'night',lang:defaultLang(),railPos:'side',railEnabled:false,railDefaultOffMigrated:true,hiddenPresets:[]};}
const DEMO=(new URLSearchParams(location.search)).get('demo');
if(DEMO==='first'){state={consoles:[],active:null,theme:state.theme||'night',lang:'pt-BR',railPos:state.railPos||'side',hiddenPresets:[]};}
else if(DEMO==='1'){const now=Date.now();
 state={railPos:(new URLSearchParams(location.search)).get('pos')||state.railPos||'side',consoles:[{id:'demo-ps5',name:'PS5 da Sala',ip:'192.168.1.100',portals:PRESETS.map((pr,i)=>({id:'demo-'+i,name:pr.name,address:'192.168.1.100:'+pr.port,icon:pr.icon,color:pr.color,fav:i===1,note:'',capturedIcon:null,lastOpened:now-i*60000}))}],active:'demo-ps5',theme:(new URLSearchParams(location.search)).get('theme')||'night',lang:'pt-BR',hiddenPresets:[]};}
if(!Array.isArray(state.hiddenPresets))state.hiddenPresets=[];
state.hiddenPresets=state.hiddenPresets.filter(id=>PRESETS.some(pr=>pr.id===id));
// Migração dos ícones novos: só portal nome+porta do pré-cadastrado
// ainda no padrão antigo (ícone+cor) e sem ícone capturado.
state.consoles.forEach(c=>c.portals.forEach(p=>{
 const nextIcon=IPortalLogic.migratedPresetIcon(p,PRESETS,PRESET_OLD_DEFAULTS);
 const nextColor=IPortalLogic.migratedPresetColor(p,PRESETS,PRESET_OLD_DEFAULTS);
 if(nextIcon)p.icon=nextIcon;
 if(nextColor)p.color=nextColor;
}));
state.active=state.active||(state.consoles[0]&&state.consoles[0].id);
if(!I18N[state.lang])state.lang='pt-BR';
if(!['side','top','bottom'].includes(state.railPos))state.railPos='side';
// Barra de recentes desativada por padrão: instalação nova nasce
// desativada e quem já tinha recebe desativado uma vez (marcador).
if(IPortalLogic.migrateRailDefaultOff(state)&&!DEMO)save();
delete state.railCollapsed;
function save(){try{localStorage.setItem('iportal-ps',JSON.stringify(state));}catch(e){}}
function t(k){return (I18N[state.lang]&&I18N[state.lang][k])||I18N['pt-BR'][k]||k;}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function activeConsole(){return state.consoles.find(c=>c.id===state.active)||state.consoles[0]||null;}
function needsFirstConsole(){return !state.consoles.length||
 (state.consoles.length===1&&!state.consoles[0].ip&&!state.consoles[0].portals.length&&
  (state.consoles[0].name==='PS5'||!state.consoles[0].name));}
function resolveAddress(addr,ip){
 addr=String(addr||'').trim(); if(!addr)return'';
 if(/^\d{1,5}$/.test(addr))return ip?('http://'+ip+':'+addr):'';
 if(/^[a-z][a-z0-9+.-]*:\/\//i.test(addr))return addr;
 return 'http://'+addr;
}
function validAddress(addr,ip){const u=resolveAddress(addr,ip);if(!u)return false;
 try{const x=new URL(u);return !!x.hostname;}catch(e){return false;}}
function toast(msg){const d=document.createElement('div');d.className='toast';d.textContent=msg;document.body.appendChild(d);setTimeout(()=>d.remove(),2600);}
let reorderMode=false;

function tileHtml(p,con,recent){
 const url=resolveAddress(p.address,con.ip);
 const ic=ICONS[p.icon]||ICONS.globe; // ícone escolhido; capturedIcon antigo é ignorado
 return '<div class="tile" draggable="'+(reorderMode?'true':'false')+'" data-pid="'+p.id+'" data-cid="'+con.id+'">'
 +(p.fav?'<span class="fav">★</span>':'')
 +(recent?'':'<button class="menu" data-menu="'+p.id+'" aria-label="menu">⋮</button>')
 +'<div class="ic" style="'+chipStyle(p.color)+'">'+ic+'</div>'
 +'<div class="nm">'+esc(p.name)+'</div><div class="ad">'+esc(url||p.address)+'</div>'
 +(p.note?'<div class="nt">'+esc(p.note)+'</div>':'')
 +'<div class="openlbl" style="color:'+esc(p.color||'#0070d1')+'">'+esc(t('open'))+'</div></div>';
}
function render(){
 document.body.dataset.theme=state.theme;
 document.body.dataset.railpos=state.railPos;
 document.documentElement.lang=state.lang;
 document.getElementById('slogan').textContent=t('slogan');
 if(needsFirstConsole()){
  document.body.classList.add('no-rail');
  document.getElementById('app').innerHTML=
   '<div class="empty" style="margin-top:26px;padding:44px 22px">'
   +'<div class="dualsense-hero">'+dualsenseSvg()+'</div>'
   +'<b style="font-size:19px;color:var(--text)">'+esc(t('firstPs5Title'))+'</b>'
   +'<p style="max-width:440px;margin:12px auto 20px;line-height:1.55">'+esc(t('firstPs5Text'))+'</p>'
   +'<button class="btn primary" id="btnFirstPs5" style="font-size:16px;padding:14px 26px">＋ '+esc(t('addMyPs5'))+'</button>'
   +'<div class="row" style="max-width:440px;margin:18px auto 0">'
   +'<button class="btn" id="btnFirstBackup">'+esc(t('backup'))+'</button>'
   +'<button class="btn" id="btnFirstSettings">⚙ '+esc(t('settings'))+'</button>'
   +'<button class="btn" id="btnFirstHelp">'+esc(t('help'))+'</button></div></div>';
  document.getElementById('btnFirstPs5').onclick=()=>consoleModal(null,true);
  document.getElementById('btnFirstBackup').onclick=backupModal;
  document.getElementById('btnFirstSettings').onclick=settingsModal;
  document.getElementById('btnFirstHelp').onclick=helpModal;
  return;
 }
 const con=activeConsole();
 let h='<div class="tabs">';
 state.consoles.forEach(c=>{h+='<button class="tab'+(c.id===con.id?' active':'')+'" data-tab="'+c.id+'">'+esc(c.name)+(c.ip?' · '+esc(c.ip):'')+'</button>';});
 h+='<button class="tab add" id="addConsole">'+esc(t('anotherPs5'))+'</button>';
 h+='<button class="tab" id="editConsole">'+esc(t('edit'))+'</button></div>';
  h+='<div class="toolbar">'
  +'<button class="btn primary" id="btnAdd">＋ '+esc(t('addPayload'))+'</button>'
  +'<button class="btn" id="btnPreset">'+esc(t('presetList'))+'</button>'
  +'<button class="btn" id="btnBackup">'+esc(t('backup'))+'</button>'
  +'<button class="btn" id="btnReorder">'+esc(reorderMode?t('done'):t('reorder'))+'</button>'
  +'<button class="btn" id="btnSettings">⚙ '+esc(t('settings'))+'</button>'
  +'<button class="btn" id="btnHelp">'+esc(t('help'))+'</button></div>';
  h+='<h2>'+esc(t('myPortals'))+' — '+esc(con.name)+'</h2>';
 if(!con.portals.length){h+='<div class="empty"><b>'+esc(t('emptyTitle'))+'</b><br>'+esc(t('emptyText'))+'</div>';}
 else{h+='<div class="grid" id="grid">'+con.portals.map(p=>tileHtml(p,con,false)).join('')+'</div>';}
 document.body.classList.toggle('no-rail',!state.railEnabled);
 document.getElementById('app').innerHTML=h;
 bindMain();
 renderRail();
}
function bindMain(){
 const con=activeConsole();
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.active=b.dataset.tab;save();render();});
 document.getElementById('addConsole').onclick=()=>consoleModal(null);
 document.getElementById('editConsole').onclick=()=>consoleModal(con);
 document.getElementById('btnAdd').onclick=()=>portalModal(null);
 document.getElementById('btnPreset').onclick=presetModal;
 document.getElementById('btnBackup').onclick=backupModal;
 document.getElementById('btnSettings').onclick=settingsModal;
 document.getElementById('btnHelp').onclick=helpModal;
 document.getElementById('btnReorder').onclick=()=>{reorderMode=!reorderMode;render();};
 document.querySelectorAll('.tile').forEach(tile=>{
  tile.onclick=e=>{
   if(e.target.closest('[data-menu]'))return;
   if(reorderMode)return;
   const c=state.consoles.find(x=>x.id===tile.dataset.cid);
   const p=c&&c.portals.find(x=>x.id===tile.dataset.pid);
   if(p)openPortal(p,c);
  };
  tile.addEventListener('dragstart',e=>{tile.classList.add('dragging');e.dataTransfer.setData('text/plain',tile.dataset.pid);});
  tile.addEventListener('dragend',()=>tile.classList.remove('dragging'));
  tile.addEventListener('dragover',e=>e.preventDefault());
  tile.addEventListener('drop',e=>{e.preventDefault();const from=e.dataTransfer.getData('text/plain');movePortal(from,tile.dataset.pid);});
  // touch drag reorder (long-press then move)
  let pressTimer=null;
  tile.addEventListener('touchstart',()=>{if(!reorderMode)return;pressTimer=setTimeout(()=>tile.classList.add('dragging'),250);},{passive:true});
  tile.addEventListener('touchend',e=>{clearTimeout(pressTimer);
    if(!tile.classList.contains('dragging'))return;tile.classList.remove('dragging');
    const touch=e.changedTouches[0];const el=document.elementFromPoint(touch.clientX,touch.clientY);
    const target=el&&el.closest?el.closest('.tile'):null;
    if(target&&target!==tile)movePortal(tile.dataset.pid,target.dataset.pid);});
 });
 document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=e=>{e.stopPropagation();portalMenu(b.dataset.menu);});
}
function movePortal(fromId,toId){
 const con=activeConsole();const a=con.portals.findIndex(p=>p.id===fromId);const b=con.portals.findIndex(p=>p.id===toId);
 if(a<0||b<0||a===b)return;const [p]=con.portals.splice(a,1);con.portals.splice(b,0,p);save();render();
}

// ---- Trilho REPOSICIONAVEL estilo Telegram (Recentes + janelas abertas) ----
// Nao e flutuante: faixa solida lateral/superior/inferior, alternada
// pelo botao de topicos. Botao Inicio fica no topo, ao lado das abas.
function shortName(n){const w=String(n||'').split(/\s+/)[0];return w.length>9?w.slice(0,8)+'.':w;}
function railItems(){
 // Abertos primeiro, depois todos os recentes. O X fecha a aba
 // (se aberta) e limpa o ícone da barra; o portal fica na grade.
 return IPortalLogic.buildRailItems(state.consoles,openWindows);
}
const RAIL_POSITIONS=['side','top','bottom'];
function railPosLabel(pos){return t(pos==='top'?'railTop':pos==='bottom'?'railBottom':'railSide');}
function cycleRailPos(){
 if(!state.railEnabled)return;
 const i=RAIL_POSITIONS.indexOf(state.railPos);
 state.railPos=RAIL_POSITIONS[(i+1)%RAIL_POSITIONS.length];
 save();
 document.body.dataset.railpos=state.railPos;
 // Android: janela nativa se ajusta para os toques chegarem a camada web
 if(isAndroidNative()&&window.IPortalNative.setRailPos)window.IPortalNative.setRailPos(state.railPos);
 renderRail();
 toast(t('railPosition')+': '+railPosLabel(state.railPos));
}
// X do trilho: só aparece ao segurar o ícone (celular) ou com dois
// cliques (PC), só naquele ícone — aberto ou só recente. Tocar no X
// fecha a aba (se aberta) e limpa o ícone da barra. Segurar não
// alterna de janela; tocar fora ou aguardar esconde o X.
let railCloseId=null,railCloseTimer=null,railSuppressClickUntil=0;
function showRailClose(id){
 railCloseId=id;
 clearTimeout(railCloseTimer);
 railCloseTimer=setTimeout(()=>{railCloseId=null;renderRail();},4500);
 renderRail();
}
function hideRailClose(){
 if(!railCloseId)return;
 railCloseId=null;clearTimeout(railCloseTimer);renderRail();
}
document.addEventListener('pointerdown',e=>{
 if(railCloseId&&!e.target.closest('[data-rail-close]')&&
    !e.target.closest('[data-rail-id="'+railCloseId+'"]'))hideRailClose();
},true);
function syncNativeChrome(){
 if(isAndroidNative()&&window.IPortalNative.setChrome)
  window.IPortalNative.setChrome(state.railPos,t('home'),state.railEnabled&&!needsFirstConsole()?1:0);
}
function renderRail(){
 const rail=document.getElementById('rail');if(!rail)return;
 document.body.dataset.railpos=state.railPos;
 syncNativeChrome();
 if(needsFirstConsole()||!state.railEnabled){rail.innerHTML='';document.body.classList.add('no-rail');return;}
 document.body.classList.remove('no-rail');
 const items=railItems();
 // Botao de topicos (como o marcado no Telegram): cicla a posicao do
 // trilho lateral -> superior -> inferior. Rotulo = posicao atual.
 let h='<button class="rail-btn rail-topics" data-rail-pos title="'+esc(t('moveRail'))+'" aria-label="'+esc(t('moveRail'))+': '+esc(railPosLabel(state.railPos))+'">'
  +'<span class="ric">'+ICONS.topics+'</span></button>';
 if(items.length)h+='<div class="rail-sep"></div>';
 h+=items.map(it=>{
  const ic=ICONS[it.icon]||ICONS.globe;
  const isActive=browserVisible&&activeWindowId===it.id;
  return '<button class="rail-btn'+(isActive?' active':'')+'" data-rail-id="'+it.id+'" data-rail-pid="'+it.pid+'" data-rail-cid="'+it.cid+'" data-rail-kind="'+it.kind+'" title="'+esc(it.name)+(it.kind==='open'?' · '+esc(t('openWindows')):'')+'" aria-label="'+esc(it.name)+'">'
   +(it.kind==='open'?'<span class="rail-dot"></span>':'')
   +(railCloseId===it.id
     ?'<span class="rail-x" role="button" data-rail-close="'+it.id+'" title="'+esc(t('removeFromRail'))+'" aria-label="'+esc(t('removeFromRail'))+'">×</span>':'')
   +'<span class="ric" style="'+chipStyle(it.color)+'">'+ic+'</span>'
   +'<span class="rlbl">'+esc(shortName(it.name))+'</span></button>';
 }).join('');
 rail.innerHTML=h;
 rail.querySelector('[data-rail-pos]').onclick=cycleRailPos;
 rail.querySelectorAll('[data-rail-close]').forEach(x=>{
  x.addEventListener('pointerdown',e=>e.stopPropagation());
  x.onclick=e=>{e.stopPropagation();railCloseId=null;clearTimeout(railCloseTimer);
   closeFromRail(x.dataset.railClose);};
 });
 rail.querySelectorAll('[data-rail-id]').forEach(b=>{
  let pressTimer=null,longPressed=false;
  b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('pointerdown',e=>{
   if(e.target.closest('[data-rail-close]'))return;
   longPressed=false;
   pressTimer=setTimeout(()=>{
    longPressed=true;
    railSuppressClickUntil=Date.now()+700;
    showRailClose(b.dataset.railId);
   },520);
  });
  const clearPress=()=>{clearTimeout(pressTimer);};
  b.addEventListener('pointerup',clearPress);
  b.addEventListener('pointerleave',clearPress);
  b.addEventListener('pointercancel',clearPress);
  b.addEventListener('dblclick',e=>{
   e.preventDefault();showRailClose(b.dataset.railId);
  });
  b.onclick=e=>{
   if(e.target.closest('[data-rail-close]'))return;
   if(longPressed||Date.now()<railSuppressClickUntil)return; // segurar não alterna
   if(railCloseId&&railCloseId!==b.dataset.railId)hideRailClose();
   const w=openWindows.find(v=>v.id===b.dataset.railId);
   if(w){focusWindow(w.id);return;}
   const c=state.consoles.find(v=>v.id===b.dataset.railCid);
   const p=c&&c.portals.find(v=>v.id===b.dataset.railPid);
   if(p)openPortal(p,c);
  };
 });
}
// ---- Janelas abertas (minimizar / alternar / fechar individual) ----
let openWindows=[]; // {id,name,url,frame,pid,cid,icon,color}
let browserVisible=false;
let activeWindowId=null;
const isElectron=!!(window.IPortalNative&&window.IPortalNative.platform==='electron');
function isAndroidNative(){return !!(window.IPortalNative&&window.IPortalNative.openPortal&&!isElectron);}
function demoUrl(name,url){
 const html='<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">'
 +'<style>body{font-family:system-ui;background:#101a30;color:#e8efff;margin:0;padding:22px}'
 +'h1{font-size:26px}table{border-collapse:collapse;width:1400px}td,th{border:1px solid #33477a;padding:12px;text-align:left}'
 +'.card{background:#18264a;border-radius:14px;padding:16px;margin:12px 0;width:1200px}</style></head><body>'
 +'<h1>'+esc(name)+'</h1><p>Página de demonstração (preview) — sem barra e sem endereço, mais espaço para o conteúdo.</p>'
 +'<div class="card">Sessão aberta — minimize e volte: esta janela continua aqui, sem recarregar.</div>'
 +'<table><tr><th>Arquivo</th><th>Tamanho</th><th>Destino</th><th>Status</th><th>Observação</th></tr>'
 +Array.from({length:8},(_,i)=>'<tr><td>payload-'+(i+1)+'.elf</td><td>'+(i+2)+' MB</td><td>/data/homebrew</td><td>pronto</td><td>role para o lado; puxe para baixo, no topo, para atualizar</td></tr>').join('')
 +'</table></body></html>';
 return 'data:text/html;charset=utf-8,'+encodeURIComponent(html);
}

// Atualizar = puxar para baixo (pull-to-refresh), escolha do usuário.
// Sem botão fixo, sem menu flutuante, sem ＋/− de zoom (pinça) e sem setas
// (trocar de janela é nas abas/trilho). No Android o gesto é nativo
// (MainActivity); aqui o script é injetado na página do gerenciador
// (webview do Electron) e só dispara no topo, com arrasto suficiente,
// sem conflitar com a rolagem normal nem com áreas de rolagem própria.
// Giro UNIFORME do indicador (correcao: "nao esta uniforme"):
// - nada de glifo de texto girando (fora do centro, orbitava): o circulo
//   externo fica parado e so o arco SVG interno gira, centrado no eixo
//   (viewBox 24x24, centro 12,12, transform-origin center);
// - na puxada o angulo e proporcional e continuo ao arrasto: 0..360deg
//   ao longo do limiar, sem saltos;
// - ao soltar, o spinner continua DO angulo atual, mesmo sentido
//   (horario), velocidade angular constante (linear, 800ms/volta),
//   sem inversao nem tranco na transicao puxada -> recarregando.
const PULL_SCRIPT=`(function(){if(window.__iportalPull)return;window.__iportalPull=1;
var ind=document.createElement('div');
ind.style.cssText='position:fixed;top:10px;left:50%;width:44px;height:44px;margin-left:-22px;border-radius:50%;background:rgba(16,26,48,.95);border:2px solid #2f7bff;z-index:2147483647;box-shadow:0 4px 14px rgba(0,0,0,.35);opacity:0;transform:translateY(-52px);pointer-events:none;display:flex;align-items:center;justify-content:center';
var spin=document.createElement('div');
spin.style.cssText='width:26px;height:26px;transform-origin:50% 50%;will-change:transform';
spin.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,.25)" stroke-width="2.5"/><path d="M21 12a9 9 0 0 0-9-9" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>';
ind.appendChild(spin);
(document.body||document.documentElement).appendChild(ind);
var sy=0,sx=0,engaged=false,pulling=false,TH=72,angle=0,anim=null;
function show(dy){var p=Math.min(1,Math.max(0,dy)/TH);angle=p*360;
 ind.style.opacity=p;ind.style.transform='translateY('+(-52+62*p)+'px)';
 spin.style.transform='rotate('+angle+'deg)';}
function hide(){if(anim){anim.cancel();anim=null;}angle=0;
 spin.style.transform='rotate(0deg)';
 ind.style.opacity=0;ind.style.transform='translateY(-52px)';}
function startSpin(){ind.style.opacity=1;ind.style.transform='translateY(10px)';
 if(anim)anim.cancel();
 anim=spin.animate([{transform:'rotate('+angle+'deg)'},
  {transform:'rotate('+(angle+360)+'deg)'}],
  {duration:800,iterations:Infinity,easing:'linear'});}
window.__iportalPullShow=show;window.__iportalPullHide=hide;
window.__iportalPullSpin=startSpin;
window.__iportalPullAngle=function(){return angle;};
function atTop(t){var se=document.scrollingElement||document.documentElement;
 if(se&&se.scrollTop>0)return false;
 var el=t;while(el&&el!==document.body&&el!==document.documentElement){
  if(el.scrollHeight>el.clientHeight+2){var oy=getComputedStyle(el).overflowY;
   if((oy==='auto'||oy==='scroll')&&el.scrollTop>0)return false;}
  el=el.parentElement;}
 return true;}
document.addEventListener('touchstart',function(e){
 if(e.touches.length!==1){pulling=false;engaged=false;hide();return;}
 sy=e.touches[0].clientY;sx=e.touches[0].clientX;engaged=false;
 pulling=atTop(e.target);},{passive:true});
document.addEventListener('touchmove',function(e){
 if(!pulling||e.touches.length!==1)return;
 var dy=e.touches[0].clientY-sy,dx=e.touches[0].clientX-sx;
 if(!engaged){if(dy>14&&dy>Math.abs(dx)&&atTop(e.target))engaged=true;else if(dy<-4||Math.abs(dx)>dy)pulling=false;}
 if(engaged){e.preventDefault();show(Math.max(0,dy));}},{passive:false});
function end(e){if(!engaged){pulling=false;return;}
 var dy=(e.changedTouches&&e.changedTouches[0]?e.changedTouches[0].clientY:sy)-sy;
 engaged=false;pulling=false;
 if(dy>=TH){show(TH);startSpin();location.reload();}
 else hide();}
document.addEventListener('touchend',end,{passive:true});
document.addEventListener('touchcancel',function(){engaged=false;pulling=false;hide();},{passive:true});
})();`;
function installPull(frame){
 try{
  if(frame.executeJavaScript){frame.executeJavaScript(PULL_SCRIPT).catch(()=>{});}
  else if(frame.contentWindow){frame.contentWindow.eval(PULL_SCRIPT);}
 }catch(e){/* página sem acesso (preview comum): gesto vale no app */}
}

function openPortal(p,con){
 const url=resolveAddress(p.address,con.ip);
 if(!url){toast(t('invalidAddress'));return;}
 p.lastOpened=Date.now();save();
 const id=con.id+':'+p.id;
 if(isAndroidNative()){
  syncNativeChrome();
  if(!openWindows.some(w=>w.id===id))openWindows.push({id,name:p.name,url,pid:p.id,cid:con.id,icon:p.icon,color:p.color});
  activeWindowId=id;
  window.IPortalNative.openPortal(url,p.name,id);
  render();return;
 }
 let w=openWindows.find(x=>x.id===id);
 if(!w){
  const frame=document.createElement(isElectron?'webview':'iframe');
  frame.title=p.name;
  if(isElectron){frame.setAttribute('allowpopups','');frame.setAttribute('partition','persist:iportal');}
  frame.src=DEMO?demoUrl(p.name,url):url;
  document.getElementById('browserFrames').appendChild(frame);
  w={id,name:p.name,url,frame,pid:p.id,cid:con.id,icon:p.icon,color:p.color};
  openWindows.push(w);
  const upd=u=>{w.url=u;};
  frame.addEventListener('did-navigate',e=>upd(e.url));
  frame.addEventListener('did-navigate-in-page',e=>upd(e.url));
  frame.addEventListener('dom-ready',()=>installPull(frame));
  frame.addEventListener('did-finish-load',()=>installPull(frame));
  frame.addEventListener('load',()=>installPull(frame));
 }
 focusWindow(id);
 render();
}
function focusWindow(id){
 const w=openWindows.find(x=>x.id===id);if(!w)return;
 activeWindowId=id;browserVisible=true;
 if(isAndroidNative()){syncNativeChrome();window.IPortalNative.openPortal(w.url,w.name,w.id);renderRail();return;}
 document.getElementById('browserView').style.display='flex';
 openWindows.forEach(x=>{if(x.frame)x.frame.classList.toggle('active',x.id===id);});
 renderBrowserTabs();renderRail();
}
function minimizeBrowser(){
 browserVisible=false;
 if(isAndroidNative()&&window.IPortalNative.minimize)window.IPortalNative.minimize();
 document.getElementById('browserView').style.display='none';
 render(); // grade volta; janelas seguem abertas (sessões preservadas)
}
function finishCloseWindow(id,closed,wasActive){
 openWindows=closed.windows;activeWindowId=closed.activeWindowId;
 if(closed.cleared)save();
 if(!openWindows.length){browserVisible=false;document.getElementById('browserView').style.display='none';}
 else if(wasActive&&browserVisible&&activeWindowId){focusWindow(activeWindowId);}
 render();
}
function closeWindow(id){
 // Fechar pela ABA (X da aba no topo, ou fechamento equivalente da
 // camada nativa): fecha só a janela. O ícone CONTINUA na barra como
 // recente, apenas sem a luz verde de aberto (lastOpened fica).
 const w=openWindows.find(x=>x.id===id);
 const wasActive=activeWindowId===id;
 if(w&&isAndroidNative()&&window.IPortalNative.closePortal)window.IPortalNative.closePortal(id);
 if(w&&w.frame)w.frame.remove();
 finishCloseWindow(id,IPortalLogic.closeOpenWindow(openWindows,id,activeWindowId),wasActive);
}
function closeFromRail(id){
 // Fechar pelo X da BARRA: fecha a aba/janela se estiver aberta E
 // apaga o ícone da barra/recentes (limpa lastOpened), mesmo se a
 // aba já estiver fechada. O portal continua em "Meus portais";
 // abrir de novo recoloca na barra com a luz verde.
 const w=openWindows.find(x=>x.id===id);
 const wasActive=activeWindowId===id;
 if(w&&isAndroidNative()&&window.IPortalNative.closePortal)window.IPortalNative.closePortal(id);
 if(w&&w.frame)w.frame.remove();
 finishCloseWindow(id,IPortalLogic.removeFromRail(state.consoles,openWindows,id,activeWindowId),wasActive);
}
function renderBrowserTabs(){
 const box=document.getElementById('browserTabs');
 // Um so gerenciador aberto: sem aba e sem nome; fica so a
 // casinha do Inicio no canto superior e o conteudo em tela
 // cheia. As abas com nome + x so aparecem a partir do segundo
 // gerenciador aberto; fechando ate restar um, as abas somem de
 // novo (fechar o ultimo: minimizar e usar o x do chip
 // "Janelas abertas" na grade).
 const single=openWindows.length<2;
 document.getElementById('browserView').classList.toggle('single',single);
 const homeBtn='<button class="home-tab" id="homeTab" title="'+esc(t('home'))+'" aria-label="'+esc(t('home'))+'">'
  +'<span class="hic">'+ICONS.home+'</span></button>';
 box.innerHTML=homeBtn
  +(single?'':openWindows.map(w=>'<div class="wtab'+(w.id===activeWindowId?' active':'')+'" data-wtab="'+w.id+'">'
  +'<span class="wnm">'+esc(w.name)+'</span>'
  +'<button class="wx" data-wclose="'+w.id+'" title="'+esc(t('closeWindow'))+'">×</button></div>').join(''));
 const hb=box.querySelector('#homeTab');if(hb)hb.onclick=()=>minimizeBrowser();
 box.querySelectorAll('[data-wtab]').forEach(el=>{
  el.onclick=e=>{
   const c=e.target.closest('[data-wclose]');
   if(c){e.stopPropagation();closeWindow(c.dataset.wclose);return;}
   focusWindow(el.dataset.wtab);};});
}
function activeFrame(){const w=openWindows.find(x=>x.id===activeWindowId);return w||null;}
// Sem barra fixa, sem menu flutuante, sem ＋/− de zoom e sem setas
// (pedido do usuário): zoom = pinça; trocar de janela = abas/trilho;
// voltar = botão voltar do aparelho; atualizar = puxar para baixo no
// celular e F5 ou Ctrl+R no PC. Minimizar = Início no topo, ao lado das abas;
// fechar = × da aba.
function reloadActive(){
 const w=activeFrame();if(!w||!w.frame)return;
 try{if(w.frame.reload)w.frame.reload();else w.frame.src=w.frame.src;}catch(e){}
}
document.addEventListener('keydown',e=>{
 const isReload=e.key==='F5'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='r');
 if(!isReload)return;
 e.preventDefault(); // F5/Ctrl+R nunca recarregam o app inteiro
 if(browserVisible)reloadActive();
});
function modal(html){
 closeModal();
 const bg=document.createElement('div');bg.className='modal-bg';bg.id='modalBg';
 bg.innerHTML='<div class="modal">'+html+'</div>';
 bg.onclick=e=>{if(e.target===bg)closeModal();};
 document.body.appendChild(bg);
 return bg.querySelector('.modal');
}
function closeModal(){const m=document.getElementById('modalBg');if(m)m.remove();}

function nativeSearchAvailable(){
 return !!(window.IPortalNative&&window.IPortalNative.searchPs5);
}
function consoleModal(con,isFirst,prefill){
 const isNew=!con;
 const nameVal=prefill&&prefill.name!=null?prefill.name:(con?con.name:(isFirst?'PS5':'PS5 '+(state.consoles.length+1)));
 const ipVal=prefill&&prefill.ip!=null?prefill.ip:(con?con.ip:'');
 const canSearch=nativeSearchAvailable();
 const m=modal('<h3>'+esc(isFirst?t('addMyPs5'):(isNew?t('newConsole'):t('editConsole')))+'</h3>'
 +'<div class="field"><label>'+esc(t('consoleName'))+'</label><input type="text" id="cName" value="'+esc(nameVal)+'"></div>'
 +'<div class="field"><label>'+esc(t('consoleIp'))+'</label><input type="text" id="cIp" placeholder="192.168.1.100" value="'+esc(ipVal)+'"></div>'
 +'<div class="field"><button class="btn" id="cSearch" style="width:100%"'+(canSearch?'':' disabled')+'>⌕ '+esc(t('searchPs5'))+'</button>'
 +(canSearch?'<div class="hint">'+esc(t('searchPs5Hint'))+'</div>'
            :'<div class="hint">'+esc(t('searchOnlyNative'))+'</div>')+'</div>'
 +'<div class="row"><button class="btn" id="cCancel">'+esc(t('cancel'))+'</button>'
 +'<button class="btn primary" id="cSave">'+esc(t('save'))+'</button></div>'
 +(!isNew?'<div class="row" style="margin-top:10px"><button class="btn danger" id="cDelete" style="flex:1">'+ICONS.trash+' '+esc(t('deleteThisPs5'))+'</button></div>':''));
 // Foco garantido no primeiro campo (bug do EXE: clicar não liberava digitar)
 const nameInput=m.querySelector('#cName');
 setTimeout(()=>{try{nameInput.focus();nameInput.setSelectionRange(nameInput.value.length,nameInput.value.length);}catch(e){}},30);
 const searchBtn=m.querySelector('#cSearch');
 if(searchBtn&&canSearch)searchBtn.onclick=()=>{
  const cur={name:m.querySelector('#cName').value,ip:m.querySelector('#cIp').value};
  searchModal(result=>{
   consoleModal(con,isFirst,{name:result.name||cur.name,ip:result.ip});
  },()=>consoleModal(con,isFirst,cur));
 };
 m.querySelector('#cCancel').onclick=closeModal;
 m.querySelector('#cSave').onclick=()=>{
  const name=m.querySelector('#cName').value.trim()||'PS5';
  const ip=m.querySelector('#cIp').value.trim();
  if(isNew){const c={id:uid(),name,ip,portals:[]};
   if(isFirst)state.consoles=[c];else state.consoles.push(c);
   state.active=c.id;}
  else{
   // IP novo: portais que usavam o IP antigo acompanham (porta/caminho ficam)
   if(con.ip&&ip&&con.ip!==ip)IPortalLogic.rewriteConsolePortals(con.portals,con.ip,ip);
   con.name=name;con.ip=ip;}
  save();closeModal();render();};
 const del=m.querySelector('#cDelete');
 if(del)del.onclick=()=>{
  const name=(m.querySelector('#cName').value.trim()||con.name||'PS5');
  if(!confirm(t('confirmDeleteThisPs5').replace('{name}',name)))return;
  // fecha as janelas abertas deste console (ids prefixados com con.id+':')
  openWindows.filter(w=>w.id.indexOf(con.id+':')===0).map(w=>w.id).forEach(id=>closeWindow(id));
  state.consoles=state.consoles.filter(c=>c.id!==con.id);
  state.active=state.consoles.length?state.consoles[0].id:null;
  save();closeModal();render();};
}
// Busca de PS5 na rede: a varredura é nativa (APK/EXE); aqui só
// agrupamos/pontuamos os achados por IP. Sem ponte nativa o botão
// fica desabilitado — nada de resultado simulado no app.
function searchModal(onPick,onBack){
 const m=modal('<h3>⌕ '+esc(t('searchPs5'))+'</h3>'
 +'<p class="hint" style="margin-bottom:12px">'+esc(t('searchPs5Hint'))+'</p>'
 +'<div id="searchBody"><div class="search-status"><span class="search-spin"></span>'
 +'<span id="searchPhase">'+esc(t('searchingPs5'))+'</span></div>'
 +'<div class="search-bar"><div id="searchBarFill"></div></div></div>'
 +'<div class="row"><button class="btn" id="searchCancel">'+esc(t('cancel'))+'</button></div>');
 let cancelled=false,finished=false;
 const phaseLabel=phase=>phase==='discovery'?t('searchPhaseDiscovery')
  :phase==='ports'?t('searchPhasePorts')
  :phase==='confirm'?t('searchPhaseConfirm'):t('searchingPs5');
 const onProgress=p=>{
  if(cancelled||finished)return;
  const ph=m.querySelector('#searchPhase');
  const fill=m.querySelector('#searchBarFill');
  if(ph)ph.textContent=phaseLabel(p&&p.phase);
  if(fill)fill.style.width=Math.max(2,Math.min(100,(p&&p.pct)||2))+'%';
 };
 const finish=html=>{
  finished=true;
  const body=m.querySelector('#searchBody');
  if(body)body.innerHTML=html;
  const btn=m.querySelector('#searchCancel');
  if(btn)btn.textContent=t('close');
 };
 m.querySelector('#searchCancel').onclick=()=>{
  if(!finished){
   cancelled=true;
   if(window.IPortalNative&&window.IPortalNative.cancelSearch)
    window.IPortalNative.cancelSearch();
  }
  if(onBack)onBack();else closeModal();
 };
 const showResults=raw=>{
  if(cancelled)return;
  const results=IPortalLogic.groupSearchResults(raw||{});
  if(!results.length){
   finish('<div class="empty"><b>'+esc(t('searchNone'))+'</b><br>'+esc(t('searchNoneHint'))+'</div>');
   return;
  }
  finish('<div class="menu-list">'+results.map((r,i)=>{
   const services=r.services.map(s=>esc(s.name)+' :'+s.port).join(' · ');
   return '<button class="search-result" data-result="'+i+'">'
    +'<span class="sr-main"><b>'+esc(r.name||'PS5')+'</b> · '+esc(r.ip)
    +(r.standby?' <span class="sr-badge">'+esc(t('searchStandby'))+'</span>':'')
    +'<span class="sr-badge '+(r.confidence==='confirmed'?'ok':'')+'">'
    +esc(r.confidence==='confirmed'?t('searchConfirmed'):t('searchProbable'))+'</span></span>'
    +(services?'<span class="sr-sub">'+services+'</span>':'')
    +'<span class="sr-sub">'+esc(t('searchTapToUse'))+'</span></button>';
  }).join('')+'</div>');
  m.querySelectorAll('[data-result]').forEach(b=>b.onclick=()=>{
   const r=results[+b.dataset.result];
   if(onPick)onPick(r);
  });
 };
 try{
  const maybePromise=window.IPortalNative.searchPs5(onProgress,raw=>{
   if(raw&&raw.error){if(!cancelled)finish('<div class="empty"><b>'+esc(t('searchError'))+'</b></div>');return;}
   showResults(raw);
  });
  if(maybePromise&&maybePromise.catch)maybePromise.catch(()=>{
   if(!cancelled)finish('<div class="empty"><b>'+esc(t('searchError'))+'</b></div>');
  });
 }catch(e){
  finish('<div class="empty"><b>'+esc(t('searchError'))+'</b></div>');
 }
}
function portalModal(p){
 const con=activeConsole();
 const isNew=!p;
 const cur=p||{name:'',address:con.ip?(con.ip+':'):'',icon:'zap',color:COLORS[con.portals.length%COLORS.length],fav:false,note:'',capturedIcon:null};
 const m=modal('<h3>'+esc(isNew?t('addPayload'):t('edit'))+'</h3>'
 +'<div class="field"><label>'+esc(t('name'))+'</label><input type="text" id="pName" value="'+esc(cur.name)+'"></div>'
 +'<div class="field"><label>'+esc(t('address'))+'</label><input type="text" id="pAddr" value="'+esc(cur.address)+'" placeholder="'+esc(con.ip?con.ip+':7070':'7070')+'"><div class="hint">'+esc(t('addressHint'))+'</div></div>'
 +'<div class="field"><label>'+esc(t('icon'))+'</label><div class="iconpick" id="pIcons">'
 +ICON_KEYS.map(k=>'<button data-icon="'+k+'" class="'+(cur.icon===k?'sel ':'')+(PNG_ICON_KEYS.includes(k)?'png-icon-btn':'')+'">'+ICONS[k]+'</button>').join('')+'</div></div>'
 +'<div class="field"><label>'+esc(t('color'))+'</label><div class="colorpick" id="pColors">'
 +COLORS.map(c=>'<button data-color="'+c+'" class="'+(cur.color===c?'sel':'')+'" style="background:'+c+'"></button>').join('')+'</div></div>'
 +'<div class="field"><label>'+esc(t('note'))+'</label><input type="text" id="pNote" value="'+esc(cur.note||'')+'" placeholder="'+esc(t('noteHint'))+'"></div>'
 +'<div class="field"><label><input type="checkbox" id="pFav" '+(cur.fav?'checked':'')+'> ★ '+esc(t('isFavorite'))+'</label></div>'
 +'<div class="row"><button class="btn" id="pCancel">'+esc(t('cancel'))+'</button><button class="btn primary" id="pSave">'+esc(t('save'))+'</button></div>');
 let selIcon=cur.icon,selColor=cur.color;
 m.querySelectorAll('[data-icon]').forEach(b=>b.onclick=()=>{selIcon=b.dataset.icon;m.querySelectorAll('[data-icon]').forEach(x=>x.classList.toggle('sel',x===b));});
 m.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{selColor=b.dataset.color;m.querySelectorAll('[data-color]').forEach(x=>x.classList.toggle('sel',x===b));});
 m.querySelector('#pCancel').onclick=closeModal;
 m.querySelector('#pSave').onclick=()=>{
  const name=m.querySelector('#pName').value.trim();
  const address=m.querySelector('#pAddr').value.trim();
  if(!name){toast(t('nameRequired'));return;}
  if(!validAddress(address,con.ip)){toast(t('invalidAddress'));return;}
  const data={name,address,icon:selIcon,color:selColor,note:m.querySelector('#pNote').value.trim(),fav:m.querySelector('#pFav').checked};
  if(isNew)con.portals.push(Object.assign({id:uid(),capturedIcon:null,lastOpened:0},data));
  else Object.assign(p,data);
  save();closeModal();render();};
}
function portalMenu(pid){
 const con=activeConsole();const idx=con.portals.findIndex(p=>p.id===pid);const p=con.portals[idx];if(!p)return;
 const url=resolveAddress(p.address,con.ip);
 const m=modal('<h3>'+esc(p.name)+'</h3><div class="menu-list">'
 +'<button data-a="open">'+esc(t('open'))+'</button>'
 +'<button data-a="edit">'+esc(t('edit'))+'</button>'
 +'<button data-a="copy">'+esc(t('copyAddress'))+'</button>'
 +'<button data-a="qr">'+esc(t('qrCode'))+'</button>'
 +'<button data-a="fav">'+(p.fav?'★ ':'☆ ')+esc(p.fav?t('unfavorite'):t('favorite'))+'</button>'
 +'<button data-a="up">↑ '+esc(t('moveUp'))+'</button>'
 +'<button data-a="down">↓ '+esc(t('moveDown'))+'</button>'
 +'<button data-a="del" style="color:var(--danger)">'+esc(t('delete'))+'</button>'
 +'</div><div class="row"><button class="btn" id="mClose">'+esc(t('close'))+'</button></div>');
 m.querySelector('#mClose').onclick=closeModal;
 m.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
  const a=b.dataset.a;
  if(a==='open'){closeModal();openPortal(p,con);}
  else if(a==='edit'){portalModal(p);}
  else if(a==='copy'){copyText(url);toast(t('copied'));closeModal();}
  else if(a==='qr'){qrModal(p,url);}
  else if(a==='fav'){p.fav=!p.fav;save();closeModal();render();}
  else if(a==='up'&&idx>0){[con.portals[idx-1],con.portals[idx]]=[con.portals[idx],con.portals[idx-1]];save();closeModal();render();}
  else if(a==='down'&&idx<con.portals.length-1){[con.portals[idx+1],con.portals[idx]]=[con.portals[idx],con.portals[idx+1]];save();closeModal();render();}
  else if(a==='del'){if(confirm(t('confirmDeletePortal'))){con.portals.splice(idx,1);save();closeModal();render();}}
 });
}
function copyText(txt){
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).catch(()=>fallbackCopy(txt));}
 else fallbackCopy(txt);
}
function fallbackCopy(txt){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}ta.remove();}
function qrModal(p,url){
 const m=modal('<h3>'+esc(t('qrCode'))+' — '+esc(p.name)+'</h3><div class="qrbox" id="qrBox"></div>'
 +'<p class="hint" style="text-align:center">'+esc(url)+'</p>'
 +'<div class="row"><button class="btn" id="qCopy">'+esc(t('copyAddress'))+'</button><button class="btn primary" id="qClose">'+esc(t('close'))+'</button></div>');
 try{
  const qr=qrcode(0,'M');qr.addData(url);qr.make();
  const n=qr.getModuleCount(),cell=8,size=n*cell;
  const cv=document.createElement('canvas');cv.width=size;cv.height=size;
  const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);ctx.fillStyle='#000';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))ctx.fillRect(c*cell,r*cell,cell,cell);
  m.querySelector('#qrBox').appendChild(cv);
 }catch(e){m.querySelector('#qrBox').textContent=url;}
 m.querySelector('#qCopy').onclick=()=>{copyText(url);toast(t('copied'));};
 m.querySelector('#qClose').onclick=closeModal;
}
function visiblePresets(){return PRESETS.filter(pr=>!state.hiddenPresets.includes(pr.id));}
function presetModal(){
 const con=activeConsole();
 const has=pr=>con.portals.some(p=>p.name===pr.name&&String(p.address).endsWith(':'+pr.port)||p.name===pr.name&&String(p.address)===String(pr.port));
 const visible=visiblePresets();
 const m=modal('<h3>'+esc(t('presetList'))+'</h3><div id="presetRows">'
 +(visible.length?visible.map(pr=>{const added=has(pr);
   return '<div class="preset-row"><div class="ic" style="'+chipStyle(pr.color)+'">'+ICONS[pr.icon]+'</div>'
   +'<div class="grow"><b>'+esc(pr.name)+'</b><div class="port">'+esc(con.ip?con.ip+':':'')+pr.port+'</div></div>'
   +(added?'<button class="btn danger" data-remove="'+pr.id+'">'+esc(t('remove'))+'</button>'
          :'<button class="btn primary" data-add="'+pr.id+'">'+esc(t('add'))+'</button>')
   +'<button class="preset-del" data-delete-preset="'+pr.id+'" title="'+esc(t('deletePreset'))+'" aria-label="'+esc(t('deletePreset'))+': '+esc(pr.name)+'">'+ICONS.trash+'</button>'
   +'</div>';}).join('')
  :'<div class="empty">'+esc(t('presetListEmpty'))+'</div>')
 +'</div>'
 +(state.hiddenPresets.length
   ?'<div class="row"><button class="btn" id="prRestore" style="flex:none;font-size:13px">↺ '+esc(t('restorePresets'))+'</button></div>':'')
 +'<div class="row"><button class="btn" id="prAll">'+esc(t('addAllMissing'))+'</button><button class="btn" id="prClose">'+esc(t('close'))+'</button></div>');
 const byId=id=>PRESETS.find(pr=>pr.id===id);
 const addPreset=pr=>{if(!has(pr))con.portals.push({id:uid(),name:pr.name,address:con.ip?(con.ip+':'+pr.port):String(pr.port),icon:pr.icon,color:pr.color,fav:false,note:'',capturedIcon:null,lastOpened:0});};
 m.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{addPreset(byId(b.dataset.add));save();render();presetModal();});
 m.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{const pr=byId(b.dataset.remove);
   if(confirm(t('confirmRemovePreset'))){con.portals=con.portals.filter(p=>!(p.name===pr.name));save();render();presetModal();}});
 // Excluir da lista pré-cadastrada NÃO apaga portais já adicionados;
 // a personalização vai no backup e dá para restaurar o padrão.
 m.querySelectorAll('[data-delete-preset]').forEach(b=>b.onclick=()=>{const pr=byId(b.dataset.deletePreset);
   if(confirm(t('confirmDeletePreset').replace('{name}',pr.name))){
    if(!state.hiddenPresets.includes(pr.id))state.hiddenPresets.push(pr.id);
    save();presetModal();}});
 const restore=m.querySelector('#prRestore');
 if(restore)restore.onclick=()=>{state.hiddenPresets=[];save();presetModal();};
 m.querySelector('#prAll').onclick=()=>{visiblePresets().forEach(addPreset);save();render();presetModal();};
 m.querySelector('#prClose').onclick=closeModal;
}
function settingsModal(){
 const themes=[['day','themeDay'],['night','themeNight'],['pearl','themePearl'],['classic','themeClassic']];
 const m=modal('<h3>'+esc(t('settings'))+'</h3>'
 +'<div class="field"><label>'+esc(t('language'))+'</label>'
 +'<div class="lang-dropdown" id="langDropdown">'
 +'<button type="button" class="lang-select" id="langToggle" aria-haspopup="listbox" aria-expanded="false">'
 +flagSvg((LANGS.find(l=>l.code===state.lang)||LANGS[0]).flag,'sel')
 +'<span>'+esc((LANGS.find(l=>l.code===state.lang)||LANGS[0]).name)+'</span>'
 +'<span class="lang-chevron" aria-hidden="true">⌄</span></button>'
 +'<div class="lang-menu" id="langMenu" role="listbox" hidden>'
 +LANGS.map(l=>'<button type="button" role="option" aria-selected="'+(state.lang===l.code)+'" class="lang-row'+(state.lang===l.code?' sel':'')+'" data-lang="'+l.code+'">'
   +flagSvg(l.flag)+'<span>'+esc(l.name)+'</span>'
   +(state.lang===l.code?'<span class="lang-check">✓</span>':'')+'</button>').join('')
 +'</div></div></div>'
 +'<div class="field"><label class="switch-row"><span>'+esc(t('sidebar'))+'</span>'
 +'<input type="checkbox" id="sRail" class="switch"'+(state.railEnabled?' checked':'')+'></label>'
 +'<div class="hint">'+esc(t('sidebarHint'))+'</div></div>'
 +'<div class="field"><label>'+esc(t('themes'))+'</label><div class="menu-list">'
 +themes.map(th=>'<button data-theme="'+th[0]+'">'+(state.theme===th[0]?'● ':'○ ')+esc(t(th[1]))+'</button>').join('')+'</div></div>'
 +'<div class="help-sec"><b>'+esc(t('about'))+'</b><p>IPortal PS · '+esc(t('version'))+' '+VERSION+'<br>By Gengis Khan (Pérola Negra)</p></div>'
 +'<div class="row"><button class="btn primary" id="sClose">'+esc(t('close'))+'</button></div>');
 m.querySelector('#sRail').onchange=e=>{state.railEnabled=e.target.checked;state.railDefaultOffMigrated=true;save();render();settingsModal();};
 const langToggle=m.querySelector('#langToggle'),langMenu=m.querySelector('#langMenu');
 const setLangOpen=open=>{langMenu.hidden=!open;langToggle.setAttribute('aria-expanded',String(open));
  m.querySelector('#langDropdown').classList.toggle('open',open);};
 langToggle.onclick=()=>setLangOpen(langMenu.hidden);
 m.addEventListener('pointerdown',e=>{if(!e.target.closest('#langDropdown'))setLangOpen(false);});
 m.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{state.lang=b.dataset.lang;save();render();settingsModal();});
 m.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{state.theme=b.dataset.theme;save();render();settingsModal();});
 m.querySelector('#sClose').onclick=closeModal;
}
function helpModal(){
 const sec=(tt,tx)=>'<div class="help-sec"><b>'+esc(t(tt))+'</b><p>'+esc(t(tx))+'</p></div>';
 const m=modal('<h3>'+esc(t('helpTitle'))+'</h3>'
 +sec('helpIpT','helpIp')+sec('helpSearchT','helpSearch')+sec('helpConsoleT','helpConsole')+sec('helpAddT','helpAdd')+sec('helpWindowsT','helpWindows')+sec('helpOpenT','helpOpen')+sec('helpBackupT','helpBackup')
 +'<div class="help-sec"><b>'+esc(t('about'))+'</b><p>IPortal PS · '+esc(t('version'))+' '+VERSION+'<br>By Gengis Khan (Pérola Negra)</p></div>'
 +'<div class="row"><button class="btn primary" id="hClose">'+esc(t('close'))+'</button></div>');
 m.querySelector('#hClose').onclick=closeModal;
}

function backupData(){
 return JSON.stringify({app:'IPortal PS',version:VERSION,exportedAt:new Date().toISOString(),
  consoles:state.consoles,theme:state.theme,lang:state.lang,railPos:state.railPos,railEnabled:state.railEnabled,railDefaultOffMigrated:state.railDefaultOffMigrated===true,
  hiddenPresets:state.hiddenPresets},null,2);
}
function applyBackup(obj,mode){
 // Accept our format and the web version format (consoles/shortcuts variations)
 let consoles=null;
 if(obj&&Array.isArray(obj.consoles))consoles=obj.consoles;
 else if(obj&&Array.isArray(obj.tabs))consoles=obj.tabs;
 else if(obj&&Array.isArray(obj.shortcuts))consoles=[{name:'PS5',ip:obj.ip||'',portals:obj.shortcuts}];
 if(!consoles||!consoles.length)return false;
 const norm=consoles.map(c=>({id:uid(),name:String(c.name||'PS5'),ip:String(c.ip||c.consoleIp||''),
  portals:(c.portals||c.shortcuts||c.apps||[]).map(p=>({id:uid(),name:String(p.name||'Portal'),
   address:String(p.address||p.url||p.port||''),icon:ICONS[p.icon]?p.icon:'globe',
   color:p.color||COLORS[0],fav:!!(p.fav||p.favorite),note:String(p.note||''),
   capturedIcon:p.capturedIcon||null,lastOpened:p.lastOpened||0}))}));
 norm.forEach(c=>c.portals.forEach(p=>{
  const nextIcon=IPortalLogic.migratedPresetIcon(p,PRESETS,PRESET_OLD_DEFAULTS);
  const nextColor=IPortalLogic.migratedPresetColor(p,PRESETS,PRESET_OLD_DEFAULTS);
  if(nextIcon)p.icon=nextIcon;
  if(nextColor)p.color=nextColor;
 }));
 if(mode==='replace'){state.consoles=norm;}
 else{state.consoles=state.consoles.concat(norm);}
 state.active=state.consoles[state.consoles.length-1].id;
 if(obj.theme&&['day','night','pearl','classic'].includes(obj.theme))state.theme=obj.theme;
 if(obj.lang&&I18N[obj.lang])state.lang=obj.lang;
 if(['side','top','bottom'].includes(obj.railPos))state.railPos=obj.railPos;
 if(obj.railDefaultOffMigrated===true){
  state.railDefaultOffMigrated=true;
  if(typeof obj.railEnabled==='boolean')state.railEnabled=obj.railEnabled;
 }else if(state.railDefaultOffMigrated!==true){
  // Backup anterior a esta atualização, sem migração ainda: a
  // barra entra desativada uma vez. Se a pessoa já reativou
  // depois da migração, importar backup antigo não desliga de novo.
  state.railEnabled=false;state.railDefaultOffMigrated=true;
 }
 // Lista pré-cadastrada personalizada: backup novo traz hiddenPresets;
 // backup antigo (sem o campo) mantém a lista atual.
 if(Array.isArray(obj.hiddenPresets))
  state.hiddenPresets=obj.hiddenPresets.filter(id=>PRESETS.some(pr=>pr.id===id));
 save();render();return true;
}
function backupModal(){
 const m=modal('<h3>'+esc(t('backup'))+'</h3>'
 +'<div class="menu-list">'
 +'<button id="bExportFile">⬇ '+esc(t('exportBackup'))+'</button>'
 +'</div>'
 +'<div class="field" style="margin-top:14px"><label>'+esc(t('importBackup'))+'</label>'
 +'<select id="bMode"><option value="add">'+esc(t('importModeAdd'))+'</option><option value="replace">'+esc(t('importModeReplace'))+'</option></select></div>'
 +'<div class="menu-list"><button id="bImportFile">⬆ '+esc(t('chooseFile'))+'</button></div>'
 +'<div class="field" style="margin-top:12px"><label>'+esc(t('importText'))+'</label><textarea id="bText" rows="4"></textarea></div>'
 +'<div class="row"><button class="btn" id="bClose">'+esc(t('close'))+'</button>'
 +'<button class="btn primary" id="bImportText">'+esc(t('importBackup'))+'</button></div>'
 +'<input type="file" id="bFile" accept=".json,.txt,application/json" style="display:none">');
 const doImport=text=>{
  try{const obj=JSON.parse(text);
   if(applyBackup(obj,m.querySelector('#bMode').value)){toast(t('importDone'));closeModal();}
   else toast(t('invalidBackup'));
  }catch(e){toast(t('invalidBackup'));}};
 m.querySelector('#bExportFile').onclick=()=>{
  const data=backupData();
  if(window.IPortalNative&&window.IPortalNative.saveFile){window.IPortalNative.saveFile('iportal-ps-backup.json',data);toast(t('exportDone'));return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  a.download='iportal-ps-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast(t('exportDone'));};
 m.querySelector('#bImportFile').onclick=()=>{
  if(window.IPortalNative&&window.IPortalNative.pickFile){
    window.IPortalNative.pickFile(text=>{if(text)doImport(text);});return;}
  m.querySelector('#bFile').click();};
 m.querySelector('#bFile').onchange=e=>{const f=e.target.files[0];if(!f)return;
  f.text().then(doImport);};
 m.querySelector('#bImportText').onclick=()=>doImport(m.querySelector('#bText').value);
 m.querySelector('#bClose').onclick=closeModal;
}
window.addEventListener('iportal-native',e=>{
 const d=e.detail||{};
 if(d.type==='minimize'){browserVisible=false;render();}
 else if(d.type==='focus'&&d.id){activeWindowId=d.id;browserVisible=true;renderRail();}
 else if(d.type==='close'&&d.id){
   // Fechamento vindo da camada nativa (Android) = fechar pela ABA:
   // fecha só a janela; o ícone continua na barra como recente, sem
   // a luz verde (lastOpened fica). Se o fechamento partiu do X da
   // barra, o lastOpened já foi limpo lá e aqui nada é desfeito.
   const closed=IPortalLogic.closeOpenWindow(openWindows,d.id,activeWindowId);
   openWindows=closed.windows;activeWindowId=closed.activeWindowId;
   if(!openWindows.length)browserVisible=false;
   render();}
});
render();

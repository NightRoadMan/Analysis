const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const app=read('src/build/app.js');
const book=read('src/build/book.js');
function freeContext(){
  const c=vm.createContext({});
  vm.runInContext(`const FREE_ASSET=Object.fromEntries(['photo','star','dot','clock','chevron','phone','phone-dot'].map(k=>[k,'asset:'+k]));
    const esc=s=>String(s).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
    const DF={pts:false,metro:new Set(),dist:new Set()};
    const geoOk=(F,m,d)=>!(F.metro.size+F.dist.size)||m.some(m=>F.metro.has(m))||F.dist.has(d);
    let markup='';const box={querySelector:()=>null,insertAdjacentHTML:(_,html)=>markup=html};
    let cur={s:'detail',id:'hormones-03'},opened=null;const openClinic=(...args)=>opened=args;
    let sheet='',message='';const openSheet=s=>sheet=s,hi=()=>'',toast=s=>message=s,SC={ev:()=>{}};
    ${read('src/build/free.js')}`,c);
  return c;
}
test('free clinic has only contacts; no cart, price, booking or map actions',()=>{
  const c=freeContext(); const html=vm.runInContext('freeCard(FREE_CLINICS[0])',c);
  assert.match(html,/Городская поликлиника № 51/);
  assert.match(html,/free-hours:poly51/);assert.match(html,/free-call:poly51/);
  assert.doesNotMatch(html,/data-(?:wcl|clinic-add|cart|mk|wk)|₽|data-act="(?:map|one1|checkout)/);
  const mapData=app.slice(app.indexOf('const LABS='),app.indexOf('const PIN_W='));
  assert.doesNotMatch(mapData,/FREE_CLINICS|poly51/);
});
test('free clinics follow geography and disappear under points filter',()=>{
  const c=freeContext();const run=s=>vm.runInContext(s,c);
  assert.equal(run('freeApply(box)'),1);
  run("DF.metro.add('Московская')");assert.equal(run('freeApply(box)'),1);
  run("DF.metro.clear();DF.dist.add('Приморский')");assert.equal(run('freeApply(box)'),0);
  run("DF.dist.clear();DF.pts=true");assert.equal(run('freeApply(box)'),0);
  run('DF.pts=false');assert.equal(run('freeApply(box)'),1);
});
test('free schedule and call preserve prototype contact interactions',()=>{
  const c=freeContext();const run=s=>vm.runInContext(s,c);
  assert.equal(run("freeAct('free-hours:poly51')"),true);assert.match(run('sheet'),/Пятница/);
  assert.equal(run("freeAct('free-call:poly51')"),true);assert.match(run('message'),/241-28-33/);
  assert.equal(run("freeAct('checkout')"),false);
});
test('today offers only future slots, including an empty list after closing',()=>{
  const schedule=book.slice(book.indexOf('const BKMON='),book.indexOf('function bkStart'));
  function slots(at){const c=vm.createContext({});vm.runInContext(`const RealDate=Date;class Clock extends RealDate{constructor(...a){super(...(a.length?a:['${at}']))}};Date=Clock;${schedule}`,c);return Array.from(vm.runInContext('slotsFor(TODAY)',c));}
  assert.deepEqual(slots('2026-12-03T14:00:00'),['15:00','17:30']);
  assert.deepEqual(slots('2026-12-03T17:30:00'),[]);
});
test('slot and patient screens both show the same points-aware price',()=>{
  const c=vm.createContext({fmt:n=>n+' ₽',fmt0:String,esc:String,SV:{coinY:''}});
  const code=book.slice(book.indexOf('function bkHead('),book.indexOf('function bkPatHTML'));
  vm.runInContext(`const BK={L:{n:'Клиника',a:'Адрес'}};const bkTotal=()=>1160,bkOff=()=>500,bkWhat=()=>'Ферритин';${code}`,c);
  assert.match(vm.runInContext('bkHead(true)',c),/660 ₽/);
  assert.doesNotMatch(book,/bkHead\(false\)/);
});
test('basket restores canonical ids and place, without storing patient data',()=>{
  const code=app.slice(app.indexOf("const CART_STORAGE="),app.indexOf("const start=(location.hash"));
  const c=vm.createContext({});
  vm.runInContext(`const data=new Map(),localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    const items={a:{},alias:{}},canon=id=>id==='alias'?'a':id,cart=new Map([['alias',{on:false}]]);
    const LABS=[{id:'lab0'}],WLABS=[],wlab=()=>null;let LAB=LABS[0];const window={addEventListener:()=>{}};
    ${code}saveCart();cart.clear();LAB=null;restoreCart();`,c);
  assert.equal(vm.runInContext("cart.get('a').on",c),false);
  assert.equal(vm.runInContext('LAB.id',c),'lab0');
  assert.deepEqual(Array.from(vm.runInContext('Object.keys(JSON.parse(data.get(CART_STORAGE)))',c)),['items','lab']);
});
test('assembled HTML has valid scripts and embeds every free-clinic asset',()=>{
  const html=read('index.html');
  for(const [,js]of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(js);
  const assets=JSON.parse(html.match(/const FREE_ASSET=(.*);/)[1]);
  assert.equal(Object.keys(assets).length,7);
  for(const [name,uri]of Object.entries(assets)){
    assert.match(uri,/^data:image\//);assert.ok(Buffer.from(uri.split(',')[1],'base64').length>0,name);
  }
  assert.doesNotMatch(html,/@@(?:CSS|JS|MODULES|CONSTS|FAILSVG)@@|https:\/\/www.figma.com\/api\/mcp\/asset/);
});

test('free clinic header opens shared detail with analysis context',()=>{
  const c=freeContext();
  assert.match(vm.runInContext('freeCard(FREE_CLINICS[0])',c),/data-act="free-open:poly51"/);
  assert.equal(vm.runInContext("freeAct('free-open:poly51')",c),true);
  assert.deepEqual(Array.from(vm.runInContext('opened',c)),['poly','hormones-03']);
});
function freeDetailContext(ctx=null){
  const source=read('src/build/clinic.js');
  const c=vm.createContext({});
  vm.runInContext(`const items=Object.fromEntries([['hormones-03','Пролактин'],['general-01','Клинический анализ крови с лейкоформулой и СОЭ'],['x-creat','Креатинин'],['hematology-02','Общий анализ крови с лейкоцитарной формулой'],['general-02','Общий анализ крови без лейкоформулы + СОЭ']].map(([id,name])=>[id,{name}]));
    const CL={src:'poly',ctx:${JSON.stringify(ctx)},q:'',only:${!!ctx}},norm=s=>s.toLowerCase(),esc=String,fmt=n=>n+' ₽',clNm=(P,id)=>items[id].name,isBlood=()=>true;
    const SEARCHIC='',FX='',CLP={flask:''},CLSV=()=>'',clAnalyses=()=>[];
    const footer={hidden:false},body={style:{}},$=s=>s==='#f-clinic'?footer:body,curScr=()=>'s-clinic';
    ${source.slice(source.indexOf('const CLFREE='),source.indexOf('const CL={'))}
    ${source.slice(source.indexOf('const clBlood='),source.indexOf('function clInfo('))}
    ${source.slice(source.indexOf('function clPrices('),source.indexOf('function clPromo('))}
    ${source.slice(source.indexOf('function renderClinicFooter('),source.indexOf('function clView('))}`,c);
  return c;
}
test('free detail shows both Figma price states without online booking or points',()=>{
  for(const ctx of [null,'hormones-03']){
    const c=freeDetailContext(ctx);
    const html=vm.runInContext("clPrices(clPlace('poly'))",c);
    assert.doesNotMatch(html,/data-cla=|cl-acts|cl-ptsbar|Записаться|В корзину/);
    assert.match(html,/Уточняйте по телефону/);
    assert.match(html,/Взятие крови/);
    if(ctx){assert.match(html,/Пролактин/);assert.match(html,/310 ₽/);assert.match(html,/610 ₽/);assert.doesNotMatch(html,/Приём невролога/);}
    else{assert.match(html,/Приём невролога/);assert.match(html,/1800 ₽/);assert.match(html,/290 ₽/);}
    vm.runInContext('renderClinicFooter()',c);
    assert.equal(vm.runInContext('footer.hidden',c),true);
    assert.equal(vm.runInContext("clPlace('poly').L",c),null);
  }
});

test('group flags show live count and minimum price, preserve zoom target and single flags',()=>{
  const c=vm.createContext({});
  const code=app.slice(app.indexOf('function renderMarkers(){'),app.indexOf('const lcardHTML='));
  vm.runInContext(`const MV={s:.5,x:0,y:0,sel:null,place:null},layer={innerHTML:''};
    const LABS=[{id:'a',n:'А',x:100,y:100,p:900,full:true},{id:'b',n:'Б',x:120,y:120,p:500,full:true},{id:'c',n:'В',x:140,y:140,p:700,full:false},{id:'d',n:'Г',x:800,y:800,p:600,full:false}];
    let visible=LABS;const mapIds=()=>['analysis'],filtered=()=>visible,labFor=L=>({p:L.p,k:1,N:L.full?1:2,full:L.full});
    const ptsFor=()=>false,plOff=()=>0,fmt=p=>p+' ₽',esc=String,plural=(n,a,b,c)=>n===3?b:c,nb=' ';
    const toScr=L=>[L.x*MV.s,L.y*MV.s],vpW=()=>1000,vpH=()=>1000;
    ${code}renderMarkers();`,c);
  let html=vm.runInContext('layer.innerHTML',c);
  assert.match(html,/class="mk group d"[^>]*data-cl="120,120"/);
  assert.match(html,/<b>3 от 500 ₽<\/b><\/div><svg class="group-tail"[^>]*>.*stroke="#fff"/);
  assert.match(html,/data-mk="d"/);
  assert.doesNotMatch(html,/<u>|class="mk cl/);
  vm.runInContext('visible=LABS.slice(1);renderMarkers()',c);
  html=vm.runInContext('layer.innerHTML',c);
  assert.match(html,/<b>2 от 500 ₽<\/b>/);
  vm.runInContext('MV.s=.8;renderMarkers()',c);
  html=vm.runInContext('layer.innerHTML',c);
  assert.doesNotMatch(html,/mk group|data-cl=/);
  assert.match(html,/data-mk="b"/);
});

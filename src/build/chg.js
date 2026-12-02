/* =================== «ЧТО ИЗМЕНИЛОСЬ» И РЕЗУЛЬТАТ ОПЛАТЫ ===================
   Корзина (ТЗ 2.7.1): Figma 3549:56361 — верхний оранжевый снек при открытии и строка «Недоступен для записи в этом городе»,
   4225:47768 — шторка по «Перейти к оформлению» («Понятно»).
   Оплата (ТЗ 2.7.3): 3652:46358 — шторка «Детали вашей записи изменились» по «Оплатить», «Обновить» перерисовывает оплату с актуальными данными.
   Результат оплаты: 3579:45604 «Платёж в обработке», 439:112254 «Платёж не прошёл». Сценарий выбирается над телефоном. */
const CHG={cart:'none',pay:'ok',ack:false,price:null,priceAck:false};
const CART_CHG=[['none','Без изменений'],['city','Анализ стал недоступен в городе']];
const PAY_RES=[['ok','Оплата проходит'],['price','Данные записи изменились'],['wait','Платёж в обработке'],['fail','Платёж не прошёл']];
function chgNA(){ // анализ, ставший недоступным в городе: билирубин из демо-набора или последний в корзине
  if(CHG.cart!=='city'||cart.size<2||isClinic(LAB)) return null;
  const ids=[...cart.keys()]; return ids.find(id=>/^Билирубин/.test(items[id].name))||ids[ids.length-1];
}
const _labPrice=labPrice; // новая цена анализа после «Цена изменилась»
labPrice=function(L,id){const p=_labPrice(L,id);return CHG.price&&CHG.priceAck&&CHG.price.id===id?p+CHG.price.d:p};
function chgOpenCart(){ if(chgNA()) snack('В корзине произошли изменения','warn'); } // открыли или вернулись в корзину — без подтверждения
function chgCartSheet(){ // нажали «Перейти к оформлению» — шторка на том же экране
  const id=chgNA(), t=cartTotals();
  openSheet(`<div class="sbody"></div><div class="sfoot chgs"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px">В корзине произошли изменения</div>
    <div class="chgl"><div class="chgi"><b>${esc(shortName(items[id].name))}</b><span class="o">Недоступен для записи в этом городе</span></div></div>
    <div class="chgt"><b>Итого к оплате ${fmt(t.total)}</b></div>
    <button class="big wide" data-act="chg-ok">Понятно</button>${hi()}</div>`);
}
function chgPaySheet(){ // 3652:46358 «Детали вашей записи изменились» (решение 01.12: общая шторка вместо «Изменилась стоимость заказа»)
  const t=cartTotals(); CHG.price={id:t.ids[0],d:400}; // бэк отдал новые данные: после «Обновить» экран перерисовывается с ними
  openSheet(`<div class="sbody"></div><div class="sfoot chgs"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px">Детали вашей записи изменились</div>
    <p class="chgp">Обновите экран, чтобы увидеть актуальную информацию</p>
    <button class="big wide" data-act="chg-pay-ok">Обновить</button>${hi()}</div>`);
}
const CHG_ARR='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
function chgAct(a){
  switch(a){
    case 'chg-ok': CHG.ack=true; closeSheet(); SC.ev('chg-ok'); return true;
    case 'chg-pay-ok': CHG.priceAck=true; closeSheet(); renderCO(); updateFooters('s-co'); SC.ev('chg-pay-ok'); return true;
    case 'chg-pay-no': CHG.price=null; closeSheet(); return true;
    case 'wait-ok': resetTo({s:'home'}); return true;
  }
  return false;
}
function renderWait(){ // 3579:45604: экран можно закрыть, без секунд
  $('#wait-body').innerHTML=`<div class="waitbox"><div class="wimg">${WAIT_SVG}</div><h1>Платёж в обработке</h1>
    <p>Это может занять немного времени. Экран можно закрыть — когда банк подтвердит оплату, заказ появится в «Моих записях».</p></div>`;
}
const WAIT_SVG=`<svg width="300" height="220" viewBox="0 0 300 220" fill="none" aria-hidden="true">
  <path d="M60 70c20-50 90-62 140-38 40 19 72 40 66 92-6 50-48 82-110 82S48 186 40 140c-4-24 8-46 20-70Z" fill="#EEF6F7"/>
  <path d="M86 108c-22-8-40-6-56 2 10 4 18 10 22 18 10-6 22-9 36-8Z" fill="#3D9AA3"/><path d="M80 122c-16 0-30 4-42 12 10 2 18 6 22 13 8-6 18-10 30-11Z" fill="#2F858D"/>
  <path d="M214 112c22-8 40-6 56 2-10 4-18 10-22 18-10-6-22-9-36-8Z" fill="#3D9AA3"/><path d="M220 126c16 0 30 4 42 12-10 2-18 6-22 13-8-6-18-10-30-11Z" fill="#2F858D"/>
  <rect x="88" y="72" width="128" height="84" rx="10" transform="rotate(6 152 114)" fill="#FFD36B"/>
  <rect x="88" y="72" width="128" height="58" rx="10" transform="rotate(6 152 114)" fill="#F3AA00"/>
  <rect x="92" y="84" width="124" height="12" transform="rotate(6 152 114)" fill="#FFD36B"/>
  <rect x="108" y="104" width="34" height="6" rx="3" transform="rotate(6 152 114)" fill="#D89400"/><rect x="108" y="114" width="26" height="6" rx="3" transform="rotate(6 152 114)" fill="#D89400"/>
  <circle cx="194" cy="124" r="5" fill="#D89400"/>
  <path d="M100 34l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#F3AA00"/><path d="M236 56l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#F3AA00"/><path d="M226 158l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#F3AA00"/>
  <circle cx="76" cy="64" r="3" fill="#F3AA00"/><circle cx="44" cy="146" r="5" fill="#F3AA00"/><circle cx="246" cy="98" r="3" fill="#F3AA00"/><circle cx="94" cy="180" r="3" fill="#F3AA00"/><circle cx="262" cy="166" r="3" fill="#F3AA00"/>
</svg>`;
$('#cchg').innerHTML=CART_CHG.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
$('#cchg').addEventListener('change',e=>{CHG.cart=e.target.value;CHG.ack=false;if(cur&&cur.s==='cart'){renderCart();updateFooters('s-cart');chgOpenCart()}SC.ev('cchg:'+CHG.cart)});
$('#paychg').innerHTML=PAY_RES.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
$('#paychg').addEventListener('change',e=>{CHG.pay=e.target.value;CHG.price=null;CHG.priceAck=false;if(cur&&cur.s==='co'){renderCO();updateFooters('s-co')}SC.ev('paymode:'+CHG.pay)});
function chgSel(){
  const c=$('#cchg-ctl'), p=$('#pay-ctl'); if(!c||!p) return;
  c.hidden=!(CUR_ID==='s-cart'&&cart.size>1&&!isClinic(LAB)); p.hidden=CUR_ID!=='s-co';
  const pl=$('#pl-ctl'); if(pl) pl.hidden=!(CUR_ID==='s-map'||(CUR_ID==='s-cart'&&LAB&&cart.size));
}
$('#plsel').addEventListener('change',e=>{PL=e.target.value==='on';if(cur&&cur.s==='cart'){renderCart();updateFooters('s-cart')}if(cur&&cur.s==='map'){renderMSheet();renderMarkers()}});
function chgReset(){PL=true;$('#plsel').value='on';CHG.cart='none';CHG.pay='ok';CHG.ack=false;CHG.price=null;CHG.priceAck=false;$('#cchg').value='none';$('#paychg').value='ok';}

/* переключатель «Витрина» (состояния главной, ТЗ 2.1.2) */
$('#vit').innerHTML=VIT_OPTS.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
$('#vit').addEventListener('change',e=>{VIT=e.target.value;if(cur&&cur.s==='an'){$('#s-an').scrollTop=0;renderAnBody();updateFooters('s-an')}SC.ev('vit:'+VIT)});

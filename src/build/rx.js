/* =================== ГЛАВНАЯ: «ВРАЧ НАЗНАЧИЛ» (ТЗ 2.11; Figma 3354:52912, карточка 3504:56303, корзина 3467:55814) ===================
   Широкая карточка «Анализы по назначению» собирает анализы из заключения и кладёт их в корзину со снеком «Добавили список в корзину». */
const RX_IDS=['general-02','biochemistry-01','biochemistry-09','vitamins-03','hormones-01'];
const RX_IC={tube:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3D9AA3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v13a2 2 0 0 0 4 0V3M10 10h4"/></svg>',
  doc:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3D9AA3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></svg>',
  ear:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3D9AA3" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 15.5c0-2 2.5-2 2.5-4a2 2 0 1 0-4 0"/></svg>',
  dbl:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3D9AA3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 7 5 5-5 5M13 7l5 5-5 5"/></svg>',
  chev:'<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="m8 5 5 5-5 5" stroke="#F3AA00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
function rxTotal(){const s=RX_IDS.reduce((a,id)=>a+fromPrice(items[id]),0);return s+(RX_IDS.some(id=>isBlood(items[id]))?bloodOf(null):0)}
function rxBlock(){
  const nm=RX_IDS.map((id,k)=>{const n=listName(items[id].name).replace(/^Витамин B9, ?/,'');const s=id==='vitamins-03'?'фолиевая кислота (B9)':id==='hormones-01'?'ТТГ':n;return k&&!/^[A-ZА-ЯЁ]{2}/.test(s)?s[0].toLowerCase()+s.slice(1):s}).join(', ');
  return `<div class="rxw" id="rx-home"><button class="rxh" data-act="rx-all">Врач назначил${RX_IC.chev}</button>
    <button class="rxc wide" data-act="rx-cart"><span class="rxt"><b>Анализы по назначению:</b><span>${esc(nm.replace(/^Общий анализ крови, /,'Общий анализ крови, '))}</span></span>${RX_IC.tube}
      <span class="rxf"><span class="rxp">${anW(RX_IDS.length)} от ${fmt(rxTotal())}</span>${RX_IC.dbl}</span></button>
    <div class="rx2"><button class="rxc" data-act="rx-one"><span class="rxt"><span>Общий анализ крови</span></span>${RX_IC.doc}<span class="rxf"><span class="rxp">от ${fmt(fromPrice(items['general-02']))}</span>${RX_IC.dbl}</span></button>
      <button class="rxc" data-act="rx-lor"><span class="rxt"><span>Приём ЛОРа</span></span>${RX_IC.ear}<span class="rxf"><span class="rxp">от 3${nb}000 ₽</span>${RX_IC.dbl}</span></button></div>
    <div class="rxd"><i class="on"></i><i></i><i></i></div></div>`;
}
(function(){ // вставляем после «Рекомендаций»
  const w=document.createTreeWalker($('#s-home'),NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())) if(n.nodeValue.trim()==='Рекомендации') break;
  if(!n) return; let card=n.parentElement; for(let k=0;k<3;k++) card=card.parentElement; // белая карточка «Рекомендации»
  card.insertAdjacentHTML('afterend',rxBlock()); // 3354:52912: блок последний на главной
})();
let RX_FIXED=false;
function rxFix(){ // у обёрток главной высоты фиксированные (вёрстка из Figma): растягиваем их под новый блок, когда главная видна
  if(RX_FIXED) return; const r=$('#rx-home'); if(!r||!r.offsetHeight) return; RX_FIXED=true;
  const col=r.parentElement; let e=col.parentElement;
  for(;e&&e.id!=='s-home';e=e.parentElement){const h=parseFloat(e.style.height); if(!(h>200)) continue;
    const need=col.getBoundingClientRect().bottom-e.getBoundingClientRect().bottom+16; if(need>0) e.style.height=(h+need)+'px';}
}
function rxAct(a){
  switch(a){
    case 'rx-cart': LAB=null; RX_IDS.forEach(id=>{if(!inCart(id))addCart(id)}); resetTo({s:'home'}); go({s:'cart'}); setTimeout(()=>snack('Добавили список в корзину'),250); SC.ev('rx'); return true;
    case 'rx-one': go({s:'an',q:''}); go({s:'detail',id:'general-02'}); return true;
    case 'ia-go': closeSheet(); go({s:'an',q:''}); SC.ev('inapp-go'); return true;
    case 'rx-lor': case 'rx-all': toast('В этом прототипе раздел не подключён'); return true;
  }
  return false;
}

/* =================== ИНАПП «Анализы рядом с домом» (ТЗ 2.12.2; Figma 5798:101829, тёмная 5798:104324) ===================
   Показывается на главной при следующем входе после записи к врачу. В прототипе: ссылка #inapp и сценарий. */
function openInapp(){
  openSheet(`<div class="sbody"></div><div class="sfoot chgs inapp"><div class="ia-top"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div><button class="ia-x" data-act="close" aria-label="Закрыть"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="ia-art"><i class="nc-disc"></i><i class="ia-basket" style="background-image:url(${ASSET.basket})"></i></div>
    <div class="sh" style="font-size:22px;line-height:28px">Анализы рядом с домом</div>
    <p class="chgp" style="margin-bottom:16px">Выберите анализы и удобную лабораторию.</p>
    ${PL?`<div class="ia-pts">${SV.coinY}<span>Баллы, полученные за записи, можно потратить на оплату части заказа</span></div>`:''}
    <button class="big wide ia-go" data-act="ia-go">Выбрать анализы</button><button class="lnk" data-act="close">Не сейчас</button>${hi()}</div>`);
  SC.ev('inapp');
}

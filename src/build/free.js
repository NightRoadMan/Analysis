/* Бесплатные клиники: только «Где сдать» на детальке анализа (Figma 6635:60383).
   Отдельный тип: не входит в LABS/WLABS, карту, расчёт цены или оформление. */
const FREE_CLINICS=[{
  id:'poly51',kind:'free',name:'Городская поликлиника № 51',
  address:'г. Санкт-Петербург, пр. Космонавтов, д. 33–35',rating:'4,5',reviews:'1 300 отзывов',
  district:'Московский',metro:[{name:'Московская',distance:'1,8 км',color:'#702785'},{name:'Ленинский проспект',distance:'',color:'#EA7125'}],
  hours:'Пн–пт, 08:00–20:00',phone:'+7 (812) 241-28-33',
  week:[['Понедельник','08:00–20:00'],['Вторник','08:00–20:00'],['Среда','08:00–20:00'],['Четверг','08:00–20:00'],['Пятница','08:00–20:00'],['Суббота','Выходной'],['Воскресенье','Выходной']]
}];
const freeIcon=(name,cls='')=>`<img class="free-icon ${cls}" src="${FREE_ASSET[name]}" alt="">`;
function freeCard(c){
  return `<article class="free-card" data-free-clinic="${c.id}" aria-label="Бесплатная клиника: ${esc(c.name)}">
    <button class="free-head" type="button" data-act="free-open:${c.id}" aria-label="Открыть ${esc(c.name)}"><img class="free-photo" src="${FREE_ASSET.photo}" alt="">
      <div class="free-info"><h3>${esc(c.name)}</h3><div class="free-address">${esc(c.address)}</div>
        <div class="free-rating">${freeIcon('star')}<span>${c.rating}</span>${freeIcon('dot','free-dot')}<span>${c.reviews}</span></div>
        ${c.metro.map(m=>`<div class="free-metro"><i style="background:${m.color}"></i><span>${esc(m.name)}${m.distance?', '+m.distance:''}</span></div>`).join('')}
      </div>
    </button>
    <button class="free-contact" data-act="free-hours:${c.id}" aria-label="График работы ${esc(c.name)}">${freeIcon('clock')}<span>${c.hours}</span>${freeIcon('chevron','free-chevron')}</button>
    <button class="free-contact" data-act="free-call:${c.id}" aria-label="Позвонить в ${esc(c.name)}: ${c.phone}">${freeIcon('phone')}<span>${c.phone}</span>${freeIcon('phone-dot','free-dot')}<span>Позвонить</span>${freeIcon('chevron','free-chevron')}</button>
  </article>`;
}
function freeApply(box){
  const old=box.querySelector('.free-list'); if(old)old.remove();
  const visible=FREE_CLINICS.filter(c=>!DF.pts&&geoOk(DF,c.metro.map(m=>m.name),c.district));
  if(visible.length)box.insertAdjacentHTML('beforeend',`<div class="free-list">${visible.map(freeCard).join('')}</div>`);
  return visible.length;
}
function freeAct(a){
  const [action,id]=a.split(':'),c=FREE_CLINICS.find(c=>c.id===id); if(!c)return false;
  if(action==='free-open'){openClinic('poly',cur&&cur.s==='detail'?cur.id:null);return true;}
  if(action==='free-hours'){
    openSheet(`<div class="sbody"><div class="csec" style="border-radius:0 0 24px 24px"><div class="sh">График работы</div><b>${esc(c.name)}</b><div class="hrs">${c.week.map(([day,h])=>`<div class="hr"><span>${day}</span><b>${h}</b></div>`).join('')}</div></div></div><div class="sfoot"><button class="big wide" data-act="close">Понятно</button>${hi()}</div>`);return true;
  }
  if(action==='free-call'){toast(`Звоним в ${c.name}: ${c.phone}…`);SC.ev('free-call');return true;}
  return false;
}

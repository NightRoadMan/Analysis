/* ---------- удаление из корзины тремя способами (Figma 6044:56268) ----------
   1) кнопка-мусорка в строке → шторка «Удалить анализ из корзины?» → снек «Анализ удален из корзины»;
   2) свайп влево открывает красную кнопку 68px справа → по нажатию та же шторка → снек;
   3) длинный свайп — красная полоса тянется за пальцем, удаляем сразу без шторки → снек. */
const SW={open:null,drag:null,eat:false};
const SW_W=68;
const swLong=w=>w.offsetWidth*.5; // порог длинного свайпа
function swSet(w,x,anim){const c=w.querySelector('.citem'),b=w.querySelector('.cdel'),tr=anim?'transform .25s cubic-bezier(.2,.8,.2,1)':'none';
  c.style.transition=tr;c.style.transform=x?`translateX(${x}px)`:'';
  b.style.transition=anim?'width .25s cubic-bezier(.2,.8,.2,1)':'none';b.style.width=Math.max(SW_W,-x)+'px';
  b.style.visibility=x<0?'visible':'hidden';b.tabIndex=x<=-SW_W?0:-1;
  b.classList.toggle('long',-x>=swLong(w));w.classList.toggle('open',x<0);}
function swClose(anim=true){if(SW.open&&SW.open.isConnected)swSet(SW.open,0,anim);SW.open=null}
function swRemove(id,w){ // ряд уезжает влево и схлопывается, затем удаляем и показываем снек
  const done=()=>{SW.open=null;delCart(id);if(!cart.size)LAB=null;renderCart();updateFooters('s-cart');snack('Анализ удален из корзины')};
  w=w||document.querySelector(`#cart-body .csw[data-sw="${id}"]`); if(!w)return done();
  const c=w.querySelector('.citem'),b=w.querySelector('.cdel');w.style.height=w.offsetHeight+'px';
  c.style.transition='transform .2s ease-in';c.style.transform='translateX(-100%)';b.style.visibility='visible';b.style.transition='width .2s ease-in';b.style.width='100%';
  setTimeout(()=>{w.classList.add('gone');w.style.height='0px'},180);
  setTimeout(done,420);}
function swAsk(id){ // шторка подтверждения (6044:52948)
  openSheet(`<div class="sbody"></div><div class="sfoot chgs"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px">Удалить анализ из корзины?</div>
    <p class="chgp">«${esc(items[id].name)}» пропадёт из корзины. Добавить его снова можно из каталога</p>
    <button class="big wide neg" data-rmok="${id}">Удалить</button><button class="lnk" data-act="close">Отмена</button>${hi()}</div>`);}
document.addEventListener('click',e=>{
  const ok=e.target.closest('[data-rmok]');
  if(ok){e.stopPropagation();const id=ok.dataset.rmok;closeSheet();swRemove(id);return}
  if(e.target.closest('#sheet [data-act=close]')||e.target.id==='dim')setTimeout(()=>swClose(),0); // «Отмена» — строка закрывается
  if(SW.eat&&!e.target.closest('.cdel')){e.stopPropagation();e.preventDefault()} // после свайпа не открывать анализ и не ставить галочку
},true);
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('#dim'))return; // шторка поверх — строку не трогаем
  const w=e.target.closest('#cart-body .csw');
  if(SW.open&&SW.open!==w&&!e.target.closest('.cdel')){swClose();SW.eat=true;setTimeout(()=>SW.eat=false,400)} // тап мимо — закрыть
  if(!w||e.target.closest('.cdel')||(e.pointerType==='mouse'&&e.button))return;
  SW.drag={w,x0:e.clientX,y0:e.clientY,base:SW.open===w?-SW_W:0,dx:0,on:false,id:e.pointerId};
},true);
document.addEventListener('pointermove',e=>{const D=SW.drag;if(!D||e.pointerId!==D.id)return;
  const dx=e.clientX-D.x0,dy=e.clientY-D.y0;
  if(!D.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){SW.drag=null;return} if(Math.abs(dx)<8)return; D.on=true; try{D.w.setPointerCapture(e.pointerId)}catch(_){} D.w.classList.add('dragging')}
  e.preventDefault();
  let x=D.base+dx; if(x>0)x=x/4; x=Math.max(x,-D.w.offsetWidth);
  D.dx=dx; swSet(D.w,x,false);
},{passive:false});
function swEnd(e){const D=SW.drag;if(!D||e.pointerId!==D.id)return;SW.drag=null;if(!D.on)return;
  D.w.classList.remove('dragging'); SW.eat=true; setTimeout(()=>SW.eat=false,50);
  const x=D.base+D.dx;
  if(-x>=swLong(D.w)){swRemove(D.w.dataset.sw,D.w);return} // длинный свайп — без шторки
  if(x<-SW_W/2){if(SW.open&&SW.open!==D.w)swClose();swSet(D.w,-SW_W,true);SW.open=D.w}
  else{swSet(D.w,0,true);if(SW.open===D.w)SW.open=null}}
document.addEventListener('pointerup',swEnd,true);document.addEventListener('pointercancel',swEnd,true);
function swClearAsk(){ // «Очистить корзину?» (Figma 6383:49669)
  openSheet(`<div class="sbody"></div><div class="sfoot chgs"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px">Очистить корзину?</div>
    <p class="chgp">Все анализы пропадут из корзины. Добавить их снова можно из каталога</p>
    <button class="big wide neg" data-act="clear-ok">Очистить корзину</button><button class="lnk" data-act="close">Отмена</button>${hi()}</div>`);}

/* ---------- свайп влево по анализу в корзине: красная кнопка с мусоркой справа ---------- */
const SW={open:null,drag:null,eat:false};
const SW_W=76; // ширина кнопки 64 + зазор 12
function swSet(w,x,anim){const c=w.querySelector('.citem');c.style.transition=anim?'transform .25s cubic-bezier(.2,.8,.2,1)':'none';c.style.transform=x?`translateX(${x}px)`:'';
  const b=w.querySelector('.cdel');b.style.opacity=Math.min(1,-x/SW_W);b.tabIndex=x<=-SW_W?0:-1;
  b.classList.toggle('full',x<-w.offsetWidth*.55);w.classList.toggle('open',x<0);}
function swClose(anim=true){if(SW.open&&SW.open.isConnected)swSet(SW.open,0,anim);SW.open=null}
function swGone(w,done){ // ряд уезжает влево и схлопывается, затем удаляем
  const c=w.querySelector('.citem');w.style.height=w.offsetHeight+'px';c.style.transition='transform .2s ease-in';c.style.transform='translateX(-110%)';
  w.querySelector('.cdel').classList.add('full');
  requestAnimationFrame(()=>{w.classList.add('gone');setTimeout(()=>{w.style.height='0px'},120)});
  setTimeout(()=>{SW.open=null;done()},340);}
document.addEventListener('pointerdown',e=>{
  const w=e.target.closest('#cart-body .csw');
  if(SW.open&&SW.open!==w&&!e.target.closest('.cdel')){swClose();SW.eat=true;setTimeout(()=>SW.eat=false,400)} // тап мимо — закрыть
  if(!w||e.target.closest('.cdel')||(e.pointerType==='mouse'&&e.button))return;
  SW.drag={w,x0:e.clientX,y0:e.clientY,base:SW.open===w?-SW_W:0,dx:0,on:false,id:e.pointerId};
},true);
document.addEventListener('pointermove',e=>{const D=SW.drag;if(!D||e.pointerId!==D.id)return;
  const dx=e.clientX-D.x0,dy=e.clientY-D.y0;
  if(!D.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){SW.drag=null;return} if(Math.abs(dx)<8)return; D.on=true; try{D.w.setPointerCapture(e.pointerId)}catch(_){} D.w.classList.add('dragging')}
  e.preventDefault();
  let x=D.base+dx; if(x>0)x=x/4; // вправо — с сопротивлением
  D.dx=dx; swSet(D.w,x,false);
},{passive:false});
function swEnd(e){const D=SW.drag;if(!D||e.pointerId!==D.id)return;SW.drag=null;if(!D.on)return;
  D.w.classList.remove('dragging'); SW.eat=true; setTimeout(()=>SW.eat=false,50);
  const x=D.base+D.dx, full=x<-D.w.offsetWidth*.55;
  if(full){const b=D.w.querySelector('.cdel');b.click();return} // длинный свайп — сразу удалить
  if(x<-SW_W/2){if(SW.open&&SW.open!==D.w)swClose();swSet(D.w,-SW_W,true);SW.open=D.w}
  else{swSet(D.w,0,true);if(SW.open===D.w)SW.open=null}}
document.addEventListener('pointerup',swEnd,true);document.addEventListener('pointercancel',swEnd,true);
document.addEventListener('click',e=>{if(SW.eat&&!e.target.closest('.cdel')){e.stopPropagation();e.preventDefault()}},true); // после свайпа не открывать анализ и не ставить галочку

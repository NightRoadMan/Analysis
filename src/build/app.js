(function(){
'use strict';
const $=s=>document.querySelector(s);
const SC={ev:()=>{}}; // режим «Сценарии»: хуки событий, заполняется ниже
const $$=s=>[...document.querySelectorAll(s)];
const items={}; DATA.items.forEach(i=>items[i.id]=i);
const UNIQ=(()=>{const seen=new Set();return DATA.items.filter(i=>{const k=i.name.toLowerCase();if(seen.has(k))return false;seen.add(k);return true})})(); // «Все» без повторов между категориями
const cats={}; DATA.cats.forEach(c=>cats[c.id]=c);
const nb=' ';
const fmt=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,nb)+nb+'₽';
const r10=n=>Math.round(n/10)*10;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ic=(k,w,h)=>`<span class="ic" style="width:${w}px;height:${h||w}px">${IC[k]}</span>`;
const plural=(n,a,b,c)=>{const m10=n%10,m100=n%100;return m10==1&&m100!=11?a:(m10>=2&&m10<=4&&(m100<10||m100>=20)?b:c)};
const anW=n=>`${n}${nb}${plural(n,'анализ','анализа','анализов')}`;
const maxPrice=i=>r10(i.price*2.4);
const FROMP={}; // «от» = самая низкая цена анализа среди лабораторий и клиник прототипа, чтобы деталька, карта и «Где сдать» сходились
function fromPrice(i){if(FROMP[i.id]==null){let m=Infinity;try{LABS.forEach(L=>{if(labHas(L,i.id))m=Math.min(m,labPrice(L,i.id))});WLABS.forEach((w,k)=>{m=Math.min(m,labPrice(wlab(k),i.id))})}catch(e){} FROMP[i.id]=isFinite(m)?m:i.price} return FROMP[i.id]}
const clinicWord=n=>`Онлайн в ${n} ${plural(n,'клинике','клиниках','клиниках')}`;
const onlineCount=i=>fullCount([canon(i.id)]);
const isBlood=i=>/кров/i.test(i.bio);
const bloodOf=L=>(L&&L.blood)||380; // взятие крови: у Инвитро на Кушелевской 250 ₽ (Figma 620:26285), иначе 380 ₽
function hash(str){let h=2166136261;for(let k=0;k<str.length;k++){h^=str.charCodeAt(k);h=Math.imul(h,16777619)>>>0}return h}
const rnd=(str)=>hash(str)/4294967296;
const SV={
  chevR:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="m10 7 5 5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevD:'<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4.6 6.2h6.8c.45 0 .67.54.35.85L8.4 10.4a.57.57 0 0 1-.8 0L4.25 7.05c-.32-.31-.1-.85.35-.85Z" fill="#929297"/></svg>',
  chevUp:'<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="m5 12.5 5-5 5 5" stroke="#F3AA00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  grabDown:'<svg width="48" height="20" viewBox="0 0 48 20"><path d="M15 8l9 4 9-4" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tick:'<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="m3 7.2 2.6 2.6L11 4.4" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trashL:'<svg width="24" height="24" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.6 6.5v4.5M9.4 6.5v4.5"/></svg>',
  trash:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.6 6.5v4.5M9.4 6.5v4.5"/></svg>',
  info:'<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1.5 14.5 13H1.5Z" fill="currentColor"/><path d="M8 6v3.2" stroke="var(--info-bg)" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.1" r=".9" fill="var(--info-bg)"/></svg>',
  alert:'<svg width="16" height="16" viewBox="0 0 16 16" style="flex-shrink:0;margin-top:1px"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M8 4.5v4" stroke="#FFF" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.2" r="1" fill="#FFF"/></svg>',
  infoC:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="flex-shrink:0"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.4"/><path d="M8 7.2v3.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="5" r=".9" fill="currentColor"/></svg>',
  clinic:'<svg viewBox="0 0 16 16" fill="none" stroke="#F3AA00" stroke-width="1.5" stroke-linejoin="round"><rect x="2.5" y="2" width="11" height="12.5" rx="2"/><path d="M8 5v4M6 7h4M6.5 14.5v-2.5h3v2.5"/></svg>',
  pin:'<svg viewBox="0 0 16 16" fill="none" stroke="#F3AA00" stroke-width="1.5"><path d="M8 14.5s4.75-4.2 4.75-8A4.75 4.75 0 0 0 3.25 6.5c0 3.8 4.75 8 4.75 8Z"/><circle cx="8" cy="6.5" r="1.75"/></svg>',
  coin:'<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.25" stroke="#F3AA00" stroke-width="1.5"/><path d="M6 5.5v5M10 5.5v5M6 8h4" stroke="#F3AA00" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(.5 0)"/></svg>',
  coinY:'<svg width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#FFC63D"/><circle cx="12" cy="12" r="8" fill="#F3AA00"/><path d="M9.2 16.2V7.8h1.7v3.4h2.2V7.8h1.7v8.4h-1.7v-3.4h-2.2v3.4Z" fill="#FFF3C4"/></svg>',
  search:'<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="7.5" cy="7.5" r="6" stroke="currentColor" stroke-width="1.6"/><path d="m12 12 4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  metro:c=>`<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="${c}"/><path d="M3.8 11.2 5.6 4.8 8 9l2.4-4.2 1.8 6.4" fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  street:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 1.5 3 14.5M11 1.5l2 13M8 2.5v2M8 7v2M8 11.5v2"/></svg>',
  place:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 14.5s4.75-4.2 4.75-8A4.75 4.75 0 0 0 3.25 6.5c0 3.8 4.75 8 4.75 8Z"/><circle cx="8" cy="6.5" r="1.75"/></svg>',
  lab:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M6 1.5h4M6.5 1.5v4.2L2.8 12.6A1.3 1.3 0 0 0 4 14.5h8a1.3 1.3 0 0 0 1.2-1.9L9.5 5.7V1.5"/></svg>',
  star:'<svg width="14" height="14" viewBox="0 0 14 14"><path d="m7 1.2 1.8 3.7 4 .6-2.9 2.8.7 4L7 10.4l-3.6 1.9.7-4-2.9-2.8 4-.6Z" fill="#F3AA00"/></svg>',
  clock:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="7.5"/><path d="M10 6v4.3l2.8 1.7" stroke-linecap="round"/></svg>',
  cal:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="4" width="14" height="13" rx="2.5"/><path d="M3 8h14M7 2.5v3M13 2.5v3"/></svg>',
  pinO:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 18s6-5.3 6-10.2A6 6 0 0 0 4 7.8C4 12.7 10 18 10 18Z"/><circle cx="10" cy="8" r="2.2"/></svg>',
  pill:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.2" y="7" width="15.6" height="6.4" rx="3.2" transform="rotate(-45 10 10.2)"/><path d="m7.4 7.6 5 5"/></svg>',
  tube:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 2.5h6M8 2.5v11a2 2 0 0 0 4 0v-11M8 9h4"/></svg>',
  calX:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="4" width="14" height="13" rx="2.5"/><path d="M3 8h14M7 2.5v3M13 2.5v3M8 11l4 3.5M12 11l-4 3.5"/></svg>',
  glass:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4.5 3h11l-1.4 13.2a1.5 1.5 0 0 1-1.5 1.3H7.4a1.5 1.5 0 0 1-1.5-1.3Z"/><path d="M5.3 9h9.4"/></svg>',
  fork:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 2.5v5a2 2 0 0 0 4 0v-5M8 2.5v15M14 17.5V2.5c-1.7.8-2.5 3-2.5 5.5V11H14M3 3l14 14"/></svg>',
  infoP:'<svg class="ic2" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="7.5"/><path d="M10 9v4.5" stroke-linecap="round"/><circle cx="10" cy="6.4" r=".6" fill="currentColor"/></svg>',
  flask:c=>`<span class="ic" style="width:16px;height:16px;color:${c}">${IC.flask.replace(/fill="#[0-9A-Fa-f]{3,8}"/g,'fill="currentColor"')}</span>`,
};
/* Иконки из Figma (экспорт SVG из макетов «Карты», 4293:48261 / 4697:63909 / 4702:65599, 01.12) */
const FIG={
  star:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M8.12791 1.21289C8.75092 1.27225 9.1221 1.75927 9.34959 2.14453C9.60712 2.58077 9.86608 3.21079 10.1709 3.94629L10.3584 4.39746C10.4553 4.63128 10.5069 4.75494 10.5527 4.83984C10.5578 4.84924 10.5635 4.85681 10.5674 4.86328C10.5748 4.86497 10.584 4.86815 10.5947 4.87012C10.6896 4.88758 10.8231 4.89964 11.0752 4.91992L11.5703 4.95898C12.3591 5.02246 13.0351 5.07503 13.5273 5.18555C13.9627 5.28341 14.5377 5.48668 14.7861 6.05859L14.832 6.17773L14.8652 6.30078C15.0016 6.90954 14.6566 7.41243 14.3623 7.74805C14.0296 8.12733 13.5143 8.56793 12.914 9.08398L12.5283 9.41602C12.337 9.58045 12.236 9.66757 12.1699 9.7373C12.1625 9.74516 12.1563 9.75213 12.1513 9.75781C12.1521 9.76549 12.1528 9.77504 12.1543 9.78613C12.1669 9.88141 12.1965 10.0115 12.2549 10.2568L12.372 10.7471C12.5557 11.52 12.7149 12.181 12.7617 12.6846C12.8058 13.1592 12.7851 13.8227 12.2187 14.2334C11.652 14.6441 11.0145 14.4573 10.5771 14.2676C10.1132 14.0663 9.53465 13.7091 8.8574 13.2939L8.44431 13.041C8.22835 12.9086 8.1135 12.8388 8.02634 12.7969C8.01635 12.7921 8.00705 12.7882 7.99998 12.7852C7.99302 12.7882 7.98436 12.7922 7.97459 12.7969C7.88739 12.8387 7.77192 12.9084 7.55564 13.041L7.14353 13.2939C6.46616 13.7092 5.88687 14.0662 5.42283 14.2676C4.9855 14.4573 4.34874 14.6438 3.7822 14.2334C3.21549 13.8227 3.19509 13.1593 3.23924 12.6846C3.28608 12.1809 3.44517 11.5201 3.62888 10.7471L3.74509 10.2568C3.80344 10.0114 3.83406 9.88142 3.84666 9.78613C3.84805 9.77555 3.84693 9.76626 3.84763 9.75879C3.8427 9.75318 3.83734 9.74503 3.83006 9.7373C3.76397 9.66765 3.66343 9.58006 3.47263 9.41602L3.08591 9.08398C2.48585 8.56808 1.97131 8.12725 1.63865 7.74805C1.32475 7.39011 0.952589 6.84183 1.16892 6.17773C1.38532 5.51392 2.00822 5.28991 2.47263 5.18555C2.96483 5.07499 3.64069 5.02247 4.42966 4.95898L4.92576 4.91992C5.17794 4.89963 5.31138 4.88762 5.40623 4.87012C5.4166 4.86817 5.42532 4.8649 5.43259 4.86328C5.43646 4.85675 5.44208 4.84939 5.44724 4.83984C5.4931 4.75492 5.54557 4.6315 5.64256 4.39746L5.82908 3.94629C6.13395 3.21061 6.39375 2.58081 6.65134 2.14453C6.89397 1.7337 7.29943 1.20719 7.99998 1.20703L8.12791 1.21289Z" fill="#F3AA00"/></svg>',
  flask:c=>`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M8 0C9.65685 0 11 0.671573 11 1.5C11 1.88008 10.716 2.22492 10.25 2.48926V5.39062C10.25 5.46164 10.2716 5.53114 10.3115 5.58984L13.4365 10.1738C13.7656 10.6565 13.956 11.2182 13.9922 11.7988C13.9965 11.8642 14 11.9309 14 12C14 12.035 13.9977 12.0698 13.9961 12.1045C13.9919 12.1938 13.9835 12.282 13.9688 12.3691C13.9585 12.4296 13.9459 12.4895 13.9307 12.5488C13.9003 12.6674 13.8608 12.7838 13.8115 12.8975C13.7622 13.0112 13.7031 13.1221 13.6357 13.2305C13.5684 13.3388 13.4925 13.4444 13.4082 13.5469C13.324 13.6492 13.2319 13.7487 13.1318 13.8447C12.8311 14.1332 12.4605 14.3917 12.0342 14.6143C11.9631 14.6514 11.8905 14.6876 11.8164 14.7227C11.5943 14.8277 11.3586 14.9232 11.1113 15.0088C10.9465 15.0658 10.7764 15.1182 10.6016 15.166C10.077 15.3094 9.50994 15.4098 8.91406 15.4609C8.61602 15.4865 8.31078 15.5 8 15.5C7.68922 15.5 7.38398 15.4865 7.08594 15.4609C6.49006 15.4098 5.92305 15.3094 5.39844 15.166C5.22365 15.1182 5.05354 15.0658 4.88867 15.0088C4.64139 14.9232 4.40574 14.8277 4.18359 14.7227C4.10946 14.6876 4.0369 14.6514 3.96582 14.6143C3.53948 14.3917 3.16888 14.1332 2.86816 13.8447C2.7681 13.7487 2.67595 13.6492 2.5918 13.5469C2.50752 13.4444 2.43157 13.3388 2.36426 13.2305C2.29694 13.1221 2.23782 13.0112 2.18848 12.8975C2.13917 12.7838 2.09969 12.6674 2.06934 12.5488C2.05414 12.4895 2.04151 12.4296 2.03125 12.3691C2.01648 12.282 2.00811 12.1938 2.00391 12.1045C2.00227 12.0698 2 12.035 2 12V11L2.5 10.2666L2.50293 10.2656C2.52251 10.2347 2.54281 10.2041 2.56348 10.1738L5.68848 5.58984C5.72844 5.53114 5.75 5.46164 5.75 5.39062V2.48926C5.28398 2.22492 5 1.88008 5 1.5C5 0.671573 6.34315 0 8 0ZM8.75 2.9502C8.51019 2.98107 8.25909 3 8 3C7.74091 3 7.48981 2.98107 7.25 2.9502V5.39062C7.25 5.76319 7.13761 6.12773 6.92773 6.43555L4.72656 9.66211C4.81791 9.63923 4.90941 9.61529 5.00195 9.59375C5.05968 9.58032 5.11748 9.56637 5.17578 9.55371C5.22082 9.54392 5.26611 9.53467 5.31152 9.52539C5.38968 9.50943 5.46849 9.49472 5.54785 9.48047C5.58389 9.47399 5.61994 9.46703 5.65625 9.46094C5.72826 9.44887 5.80089 9.43815 5.87402 9.42773C5.93644 9.41883 5.99919 9.40992 6.0625 9.40234C6.10941 9.39673 6.15668 9.39253 6.2041 9.3877C6.2777 9.38018 6.35183 9.37269 6.42676 9.36719C6.49197 9.3624 6.55775 9.3596 6.62402 9.35645C6.68189 9.35369 6.7401 9.35007 6.79883 9.34863C6.87139 9.34687 6.94461 9.34826 7.01855 9.34863C7.08118 9.34895 7.14434 9.34767 7.20801 9.34961C7.26587 9.35138 7.32405 9.3562 7.38281 9.35938C7.462 9.36365 7.54215 9.36706 7.62305 9.37402C7.7598 9.3858 7.89905 9.40183 8.04102 9.42188L8.5 9.5C10.3956 9.87894 10.5465 10.6582 12.166 10.9736L9.07227 6.43555C8.86239 6.12773 8.75 5.76319 8.75 5.39062V2.9502Z" fill-rule="evenodd" clip-rule="evenodd" fill="${c||'#D9892D'}"/></svg>`,
  info:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M7.83984 7.30078C8.22631 7.30081 8.53986 7.61357 8.54004 8V10.667C8.53987 11.0534 8.22631 11.3672 7.83984 11.3672C7.45335 11.3672 7.13981 11.0535 7.13965 10.667V8C7.13982 7.61355 7.45335 7.30078 7.83984 7.30078Z" fill="#929297"/><path d="M7.83984 4.63281C8.22629 4.63285 8.53984 4.9466 8.54004 5.33301C8.54004 5.71959 8.22642 6.03317 7.83984 6.0332H7.83301C7.44649 6.03311 7.13281 5.71955 7.13281 5.33301C7.13301 4.94663 7.44661 4.6329 7.83301 4.63281H7.83984Z" fill="#929297"/><path d="M8 1C11.866 1 15 4.13401 15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1ZM8 2.40039C4.90721 2.40039 2.40039 4.90721 2.40039 8C2.40039 11.0928 4.90721 13.5996 8 13.5996C11.0928 13.5996 13.5996 11.0928 13.5996 8C13.5996 4.90721 11.0928 2.40039 8 2.40039Z" fill-rule="evenodd" clip-rule="evenodd" fill="#929297"/></svg>',
  exc:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M8 1C11.866 1 15 4.13401 15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1ZM8 10.6172C7.48028 10.6172 7.05872 11.0389 7.05859 11.5586C7.05859 12.0784 7.4802 12.5 8 12.5C8.51969 12.4999 8.94141 12.0783 8.94141 11.5586C8.94128 11.039 8.51962 10.6173 8 10.6172ZM8 3.5C7.53231 3.5 7.15255 3.87904 7.15234 4.34668V8.15332C7.15255 8.62096 7.53231 9 8 9C8.46759 8.99988 8.84647 8.62089 8.84668 8.15332V4.34668C8.84647 3.87911 8.46759 3.50012 8 3.5Z" fill-rule="evenodd" clip-rule="evenodd" fill="#F09D3E"/></svg>',
  heart:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M8 3.8252C10.297 1.96 12.2897 2.55289 13.4336 4.14258C15.1494 7.00414 12.8615 10.8195 8 13.999C3.13852 10.8195 0.850572 7.00414 2.56641 4.14258C3.71032 2.55289 5.70297 1.96 8 3.8252ZM9.33301 5.66602C8.965 5.66624 8.66699 5.96495 8.66699 6.33301V7.33301H7.33301V6.33301C7.33301 5.96493 7.03503 5.66619 6.66699 5.66602C6.2988 5.66602 6 5.96482 6 6.33301V9.66602C6 10.0342 6.2988 10.333 6.66699 10.333C7.03503 10.3328 7.33301 10.0341 7.33301 9.66602V8.66602H8.66699V9.66602C8.66699 10.0341 8.965 10.3328 9.33301 10.333C9.7012 10.333 10 10.0342 10 9.66602V6.33301C10 5.96482 9.7012 5.66602 9.33301 5.66602Z" fill="#31858C"/></svg>',
  clock:'<svg width="20" height="20" viewBox="0 0 20 20" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M9.99951 1.66602C14.6018 1.66602 18.3323 5.3968 18.3325 9.99902C18.3325 14.6014 14.6019 18.332 9.99951 18.332C5.39729 18.3319 1.6665 14.6013 1.6665 9.99902C1.66668 5.39691 5.3974 1.66619 9.99951 1.66602ZM9.99951 3.33203C6.31787 3.33221 3.3327 6.31738 3.33252 9.99902C3.33252 13.6808 6.31776 16.6658 9.99951 16.666C13.6814 16.666 16.6665 13.6809 16.6665 9.99902C16.6663 6.31727 13.6813 3.33203 9.99951 3.33203ZM9.99951 5.83301C10.4597 5.83301 10.8325 6.20578 10.8325 6.66602V9.6543L13.0884 11.9102C13.4138 12.2356 13.4138 12.7634 13.0884 13.0889C12.763 13.4137 12.2359 13.4138 11.9106 13.0889L9.41064 10.5889C9.25447 10.4326 9.1665 10.22 9.1665 9.99902V6.66602C9.1665 6.20589 9.53942 5.83318 9.99951 5.83301Z" fill="#929297"/></svg>',
  chev:'<svg width="20" height="20" viewBox="0 0 20 20" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M8.3335 14.166L12.5002 9.99935L8.3335 5.83268" stroke-width="1.67" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></svg>',
  phone:'<svg width="20" height="20" viewBox="0 0 20 20" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M17.6572 12.291C17.1465 11.6101 16.4584 11.0827 15.6682 10.7666L15.628 10.7506C14.4626 10.2844 13.1386 10.4596 12.1345 11.2126L11.6851 11.5497C11.4362 11.7363 11.0881 11.7116 10.8681 11.4917L8.50971 9.13324C8.28978 8.91331 8.26504 8.56512 8.45166 8.3163L8.78876 7.86683C9.54181 6.86276 9.71693 5.53872 9.2508 4.37339L9.23473 4.33321C8.91862 3.54294 8.39126 2.85483 7.71035 2.34414L7.47215 2.1655C6.70762 1.5921 5.71043 1.43028 4.80381 1.73248L4.56712 1.81138C3.26673 2.24484 2.24632 3.26526 1.81285 4.56565C1.44618 5.66567 1.40082 6.84756 1.68205 7.97246C2.21817 10.1169 3.32707 12.0756 4.89011 13.6386L6.36272 15.1112C7.92576 16.6743 9.88444 17.7832 12.0289 18.3193C13.1538 18.6005 14.3357 18.5552 15.4357 18.1885C16.7361 17.755 17.7565 16.7346 18.19 15.4342L18.2689 15.1976C18.5711 14.2909 18.4093 13.2937 17.8359 12.5292L17.6572 12.291ZM6.45034 4.02414L6.21215 3.8455C5.99891 3.68556 5.72077 3.64043 5.46789 3.72472L5.2312 3.80361C4.55788 4.02805 4.02953 4.55641 3.80509 5.22973C3.56473 5.95081 3.53498 6.72565 3.71935 7.46314C4.16316 9.2384 5.08116 10.8598 6.37504 12.1537L7.84765 13.6263C9.14152 14.9202 10.763 15.8382 12.5382 16.282C13.2757 16.4664 14.0506 16.4366 14.7716 16.1963C15.445 15.9718 15.9733 15.4435 16.1978 14.7702L16.2767 14.5335C16.3609 14.2806 16.3158 14.0025 16.1559 13.7892L15.9772 13.551C15.6976 13.1782 15.3209 12.8895 14.8882 12.7164L14.8481 12.7004C14.3632 12.5064 13.8123 12.5793 13.3945 12.8926L12.9451 13.2297C11.8602 14.0434 10.3421 13.9355 9.3832 12.9766L7.02479 10.6182C6.06588 9.65926 5.958 8.14117 6.77166 7.0563L7.10876 6.60683C7.42208 6.18907 7.49494 5.63817 7.301 5.15332L7.28493 5.11313C7.11186 4.68047 6.82314 4.30373 6.45034 4.02414Z" fill-rule="evenodd" clip-rule="evenodd" fill="#929297"/></svg>',
  coin:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="flex-shrink:0" aria-hidden="true"><circle cx="8" cy="8" r="6.67" fill="#FFB700"/><circle cx="8" cy="8" r="6.17" stroke="#FFEAA3" stroke-width="1"/><path d="M10.6668 5.33399V10.6673H9.00016V8.66732H7.00016V10.6673H5.3335V5.33399L7.00016 5.33398V7.33398H9.00016V5.33398L10.6668 5.33399Z" fill="white"/></svg>'
};
/* Цена филиала (Figma Price 839:40504, 4690:54537, «Услуга» 4697:64097):
   сеть — цена, «за k из N» + колба, «Доступна оплата баллами»; клиника — скидка НаПоправку (зачёркнутая цена, «−20% от НаПоправку»);
   «С ПЛ в корзине» (решение 01.12) — на карте из корзины и в корзине цена с учётом списания баллов в зелёной плашке. На выборке баллы в цену не вшиваем. */
let PL=true; // у пользователя есть баллы (переключатель «Баллы» над телефоном)
const NAP=0.8; // скидка НаПоправку у обычных клиник
const plOff=p=>PL?ptsOff(p):0;
const ptsFor=(L,n)=>L&&L.pts&&(!isClinic(L)||(n===1&&bkMode(n)==='rtz')); // у обычной клиники баллы только при онлайн-записи (ТЗ 2.7.2, 2.7.4)
function priceBlock(L,r,o){o=o||{};const p=r.p, cl=isClinic(L), old=cl?r10(p/NAP):0, off=o.pl&&ptsFor(L,r.k)?plOff(p):0;
  const cnt=r.full?'':`<span class="pcnt">за ${r.k} из ${r.N}${FIG.flask()}</span>`;
  const nap=cl?`<span class="pln">${FIG.heart}<span>−20% от НаПоправку</span>${FIG.info}</span>`:'';
  if(off) return `<div class="pblk pl"><div class="pr1"><b>${fmt(p-off)}</b><s>${fmt(p)}</s>${cnt}</div><span class="pln"><span>с учетом −${off}</span>${FIG.coin}<span>баллов</span>${FIG.info}</span>${nap}</div>`;
  return `<div class="pblk"><div class="pr1"><b>${fmt(p)}</b>${old?`<s>${fmt(old)}</s>`:''}${cnt}</div>${nap||(L.pts&&!cl?`<span class="pln"><span>Доступна оплата</span>${FIG.coin}<span>баллами</span>${FIG.info}</span>`:'')}</div>`;
}
const missTag=r=>{if(r.full)return '';const nm=r.miss.map(id=>{const n=shortName(items[id].name);return /^[А-ЯЁ][а-яё]/.test(n)?n[0].toLowerCase()+n.slice(1):n});
  let k=Math.min(2,nm.length); while(k>1&&(nm.slice(0,k).join(', ')+(nm.length>k?` и ещё ${nm.length-k}`:'')).length>30)k--; // в одну строку, как в Price 839:40504
  return `<span class="mtag">${FIG.exc}<span>Нет: ${esc(nm.slice(0,k).join(', '))}${nm.length>k?` и ещё ${nm.length-k}`:''}</span></span>`};
const hi=()=>`<div class="hi">${IC.homeind}</div>`;

/* ---------- theme ---------- */
const root=document.documentElement;
function curTheme(){return root.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function syncSeg(){const t=curTheme();$$('[data-theme-set]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeSet===t)))}
$$('[data-theme-set]').forEach(b=>b.addEventListener('click',()=>{root.dataset.theme=b.dataset.themeSet;try{localStorage.setItem('vitrina-theme',b.dataset.themeSet)}catch(e){}syncSeg()}));
syncSeg();

/* ---------- state ---------- */
const cart=new Map(); // id -> {on:bool}
let LAB=null;          // выбранная лаборатория
let ONE=null;          // «Записаться на 1 анализ» (ТЗ 2.6, 2.12.3): {id,L} — оформление мимо корзины
const curLab=()=>ONE?ONE.L:LAB;
let PATIENT=0;
const PATIENTS=[
  {n:'Смирнова Ксения Алексеевна',d:'06.08.1989 (37 лет)',img:ASSET.woman},
  {n:'Смирнов Дмитрий Андреевич',d:'14.03.1987 (39 лет)',img:ASSET.man},
  {n:'Смирнов Миша Дмитриевич',d:'21.05.2017 (9 лет)',img:ASSET.child},
];
const BALANCE=2190;
const FX='<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const PTS_PER=50; // баллы за каждый анализ (баннер в детальке, корзина)
const fmt0=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
let PAY={method:'card',consent:true,usePts:true,brkOpen:true};
// вид кнопки в списках задан макетами: поиск и корзина — мини, категории и популярные — «В корзину»
const PDATA=[
  {f:'Смирнова',i:'Ксения',o:'Алексеевна',b:'06.08.1989',g:'f'},
  {f:'Смирнов',i:'Дмитрий',o:'Андреевич',b:'14.03.1987',g:'m'},
  {f:'Смирнов',i:'Миша',o:'Дмитриевич',b:'21.05.2017',g:'m'},
];
let PF=null; // поля экрана «Данные пациента»
const CONTACT={phone:'+7 911 167 45 67',email:'analysis@napopravku.ru'};

/* ---------- navigation ---------- */
const stack=[]; let cur=null;
const VITRINA=new Set(['s-cat','s-ctg','s-detail']); // экраны, где плавает мини-корзина
const TABS={'s-home':'home','s-orders':'orders'}; // экраны с таббаром: главная и «Мои записи»
function show(id){const was=CUR_ID;CUR_ID=id;
  if(id==='s-home'&&typeof rxFix==='function')requestAnimationFrame(rxFix);
  if(id==='s-cart'&&was!=='s-cart'&&typeof chgOpenCart==='function')setTimeout(chgOpenCart,200);
  $$('.scr').forEach(s=>s.hidden=s.id!==id);
  const tb=TABS[id]; $('#tabbar').hidden=!tb; if(tb)$$('#tabbar .tbi').forEach(b=>{const on=b.dataset.tab===tb;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});
  updateFooters(id); // внутри: контролы над телефоном только на своих экранах (Артем, 26.11)
}
function render(view){
  if(ONE&&!['pat','co','res','ok','fail'].includes(view.s)) ONE=null; // запись на 1 анализ живёт только в оформлении
  if(view.s==='home') show('s-home');
  else if(view.s==='clinic'){CL.src=view.src;CL.ctx=view.ctx||null;CL.tab=view.tab||'info';show('s-clinic');renderClinic();}
  else if(view.s==='orders'){show('s-orders');renderOrders();}
  else if(view.s==='order'){show('s-order');renderOrder();}
  else if(view.s==='gs'){renderGS(view.q||'');show('s-gs');}
  else if(view.s==='an'){renderAn();show('s-an');}
  else if(view.s==='cat'){renderCat();show('s-cat');}
  else if(view.s==='ctg'){renderCtg();show('s-ctg');}
  else if(view.s==='detail'){renderDetail(view.id);show('s-detail');}
  else if(view.s==='cart'){renderCart();show('s-cart');}
  else if(view.s==='map'){show('s-map');renderMap(true);}
  else if(view.s==='geo'){show('s-geo');renderGeo();}
  else if(view.s==='pat'){renderPat();show('s-pat');}
  else if(view.s==='co'){renderCO();show('s-co');}
  else if(view.s==='res'){renderRes();show('s-res');}
  else if(view.s==='ok'){renderOK(view);show('s-ok');}
  else if(view.s==='fail'){show('s-fail');}
  else if(view.s==='wait'){renderWait();show('s-wait');}
  else if(view.s==='bk'){renderBK();show('s-bk');}
  else if(view.s==='slot'){renderSlot();show('s-slot');}
  else if(view.s==='bkf'){renderBKF();show('s-bkf');}
  else if(view.s==='bkok'){renderBKOK();show('s-bkok');}
}
let CUR_ID='s-home', NOANIM=true;
/* iOS push/pop: новый экран въезжает справа, старый уходит на 30% влево; назад наоборот */
const CHROME=['#tabbar','#f-cart','#f-detail','#f-page','#f-clinic'];
const visScr=()=>{const e=document.getElementById(CUR_ID);return e&&!e.hidden?e:document.querySelector('.scr:not([hidden])')};
const visChrome=()=>CHROME.map(q=>$(q)).filter(e=>!e.hidden);
function snap(){const el=visScr();return el?{el,top:el.scrollTop,chrome:visChrome()}:null}
function slide(prev,dir){
  const next=visScr();
  if(NOANIM||!prev||!next||prev.el===next||!next.animate||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.getAnimations().forEach(a=>{if(a.id==='nav')a.finish()});
  const nextChrome=visChrome(), push=dir>0;
  const prevChrome=prev.chrome.filter(e=>!nextChrome.includes(e));
  prev.el.hidden=false; prev.el.scrollTop=prev.top; prevChrome.forEach(e=>e.hidden=false);
  const zp=push?1:3, zn=push?3:1;
  const set=(e,z)=>{e.style.zIndex=z};
  set(prev.el,zp); prevChrome.forEach(e=>set(e,zp+1)); set(next,zn); nextChrome.forEach(e=>set(e,zn+1));
  const o={duration:420,easing:'cubic-bezier(.32,.72,0,1)',id:'nav'};
  const IN=push?[{transform:'translateX(100%)'},{transform:'translateX(0)'}]:[{transform:'translateX(-30%)'},{transform:'translateX(0)'}];
  const OUT=push?[{transform:'translateX(0)'},{transform:'translateX(-30%)'}]:[{transform:'translateX(0)'},{transform:'translateX(100%)'}];
  const top=push?next:prev.el; top.style.boxShadow='-10px 0 30px rgba(0,0,0,.14)';
  const shade=document.createElement('div'); shade.className='navshade'; shade.style.zIndex=2; $('#ph').appendChild(shade);
  shade.animate(push?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],o);
  [next,...nextChrome].forEach(e=>e.animate(IN,o));
  const anims=[prev.el,...prevChrome].map(e=>e.animate(OUT,o));
  anims[0].finished.catch(()=>{}).then(()=>{
    prev.el.hidden=prev.el.id!==CUR_ID;
    prevChrome.forEach(e=>e.hidden=true); updateFooters(CUR_ID);
    [prev.el,next,...prev.chrome,...nextChrome].forEach(e=>{e.style.zIndex='';e.style.boxShadow=''});
    shade.remove();
  });
}
function go(view,push=true,anim=push){
  saveCart();
  const prev=snap();
  if(push&&cur){cur.scroll=prev?prev.top:0;stack.push(cur);}
  cur=view; closeSheet(); render(view);
  const el=document.querySelector('.scr:not([hidden])'); if(el){el.scrollTop=view.scroll&&!push?view.scroll:0;CUR_ID=el.id}
  if(anim) slide(prev,1);
  SC.ev('scr:'+view.s);
}
function back(){
  const prev=snap();
  const v=stack.pop(); if(!v){go({s:'home'},false);return}
  cur=v; closeSheet(); render(v); const el=document.querySelector('.scr:not([hidden])'); if(el){el.scrollTop=v.scroll||0;CUR_ID=el.id}
  slide(prev,-1);
  SC.ev('scr:'+v.s);
}
function resetTo(view,dir){const prev=snap();stack.length=0;cur=null;go(view,false,false);if(dir)slide(prev,dir)}
function curScr(){return CUR_ID}

/* ---------- cart core ---------- */
const CANON={}; // один анализ лежит в нескольких категориях под разными id — в корзине он один
const canon=id=>{if(CANON[id])return CANON[id];const n=items[id]?items[id].name:id;const f=DATA.items.find(x=>x.name===n);return CANON[id]=f?f.id:id};
const inCart=id=>cart.has(canon(id));
function addCart(id){id=canon(id);if(!cart.has(id)){cart.set(id,{on:true});if(LAB&&!labHas(LAB,id))cart.get(id).on=false}}
function delCart(id){cart.delete(canon(id))}
function toggleCart(id){inCart(id)?delCart(id):addCart(id)}
function refresh(){
  saveCart();
  $$('[data-cart]').forEach(b=>{b.outerHTML=b.dataset.k?rowBtn(b.dataset.cart,b.dataset.k):btnHTML(b.dataset.cart,b.dataset.up)});
  if(cur&&cur.s==='detail'){setDetailAdd(cur.id);updWhere();}
  if(cur&&cur.s==='clinic') clRefreshList();
  updateFooters(curScr());
}
function btnHTML(id,up){
  const u=up?` data-up="1"`:'';
  return inCart(id)
    ? `<button class="btn in" data-cart="${id}"${u}>${ic('check',20)}В корзине</button>`
    : `<button class="btn" data-cart="${id}"${u}>${ic('basketW',24)}Добавить в корзину</button>`;
}
function updateFooters(id){
  if(typeof bkSel==='function'){bkSel();moSel();chgSel();moPtsSel();vitSel();}
  const n=cart.size;
  $('#f-cart').hidden=!(n>0&&(id==='s-cat'||id==='s-an'||id==='s-ctg')&&$('#dim').hidden);
  $('#f-cart-n').textContent=anW(n);
  $('#f-detail').hidden=id!=='s-detail';
  const c=$('#d-cnt'); c.hidden=!n; c.textContent=n;
  $('#f-page').hidden=!['s-cart','s-pat','s-co','s-res','s-ok','s-fail','s-bkok','s-wait'].includes(id);
  if(!$('#f-page').hidden) renderPageFooter(id);
  if(id==='s-clinic') renderClinicFooter(); else $('#f-clinic').hidden=true;
}

/* ---------- analysis card (catalog) ---------- */
function tagsHTML(i){
  let t=`<span class="tag">${ic('flask',16)}<span>${esc(i.bio)}</span></span>`;
  if(i.days) t+=`<span class="tag ck">${ic('clock',16)}<span>${esc(i.days)}</span></span>`;
  if(i.fast) t+=`<span class="tag" style="padding-inline:6px"><span>Натощак</span></span>`;
  return t;
}
const priceHTML=(i,lg)=>`<div class="prs"><span class="pr"><i>от</i><b>${fmt(fromPrice(i))}</b></span></div>`; // 439:110840: только «от»
function cardHTML(i){
  return `<article class="card tap" data-open="${i.id}">
    <div class="ctop"><div class="cn">${esc(i.name)}</div><div class="cc">${clinicWord(onlineCount(i))}</div><div class="tags">${tagsHTML(i)}</div></div>
    ${priceHTML(i)}
    ${btnHTML(i.id,1)}
  </article>`;
}
/* строка списка: mini — круглая кнопка (поиск, корзина; Figma 562:46676), full — «В корзину» (категории, популярные, допродажа; Figma 562:61332) */
function rowBtn(id,mode){
  const on=inCart(id);
  return mode==='full'
    ? `<button class="cbtn2${on?' in':''}" data-cart="${id}" data-k="full">${on?ic('check',16):ic('basketW',16)}${on?'В корзине':'В корзину'}</button>`
    : `<button class="cbtn${on?' in':''}" data-cart="${id}" data-k="mini" aria-label="${on?'В корзине':'В корзину'}">${on?ic('check',24):ic('basketW',28)}</button>`;
}
const listName=n=>n.replace(/\s*\([^)]*\)/g,'').replace(/\s+,/g,',').trim(); // в списках — короткие названия, как в макетах (без скобок)
function rowHTML(i,mode,tags,q){
  return `<article class="srow tap" data-open="${i.id}">
    <div class="sl"><div class="cn">${q?hlName(listName(i.name),q):esc(listName(i.name))}</div><div class="cc">${clinicWord(onlineCount(i))}</div>${tags?`<div class="tags">${tagsHTML(i)}</div>`:''}<span class="pr"><i>от</i><b>${fmt(fromPrice(i))}</b></span></div>${rowBtn(i.id,mode||'mini')}
  </article>`;
}
function miniAddRow(i){ // «Вместе с этим сдают», «Часто добавляют», «Популярные»
  return `<div class="mrow2"><div class="n tap" data-open="${i.id}">${esc(i.name)}</div>${i.price?priceHTML(i):''}${btnHTML(i.id)}</div>`;
}

/* ---------- search ---------- */
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
const STOP=new Set(['анализ','анализы','анализа','на','и','в','с','для','сдать','крови?']);
function search(q,pool){
  const toks=norm(q).split(/[^a-zа-я0-9]+/i).filter(t=>t&&!STOP.has(t)&&t.length>1);
  if(!toks.length) return [];
  const seen=new Set(),res=[];
  (pool||DATA.items).forEach(i=>{
    const key=norm(i.name); if(seen.has(key)) return;
    const hay=norm(i.name); // ищем по названию: по описанию и биоматериалу «кровь» находила почти весь каталог (496:26975)
    const ok=toks.every(t=>hay.includes(t.length>=5?t.slice(0,Math.max(4,t.length-2)):t));
    if(ok){seen.add(key);res.push(i);}
  });
  const nm=toks[0];
  res.sort((a,b)=>(norm(b.name).includes(nm)?1:0)-(norm(a.name).includes(nm)?1:0));
  return res;
}
const byName=n=>DATA.items.find(i=>i.name===n);

/* ---------- general search («Запись и анализы») ---------- */
function gsRow(i){ // без корзины: только переход на детальку
  return `<button class="row" data-open="${i.id}"><span class="l"><span>${esc(i.name)}</span><span class="p">от ${fmt(fromPrice(i))}</span></span><span style="color:#D7D7D9">${SV.chevR}</span></button>`;
}
function renderGS(q){
  const inp=$('#q'); if(inp.value!==q) inp.value=q; $('#q-wrap').classList.toggle('has',!!q);
  const body=$('#gs-body');
  if(q.trim()){
    const res=search(q);
    body.innerHTML=res.length?`<div class="secs"><div class="sec pb0"><div class="sh">Анализы <em>${res.length}</em></div><div class="rows">${res.slice(0,40).map(gsRow).join('')}</div></div></div>`
      :EMPTY_TX()+`<div style="display:flex;justify-content:center"><button class="more" data-act="allan">Все анализы</button></div>`;
    return;
  }
  const catRow=c=>`<button class="row" data-cat="${c.id}"><span>${c.title}</span><span style="color:#D7D7D9">${SV.chevR}</span></button>`;
  const first=DATA.cats.slice(0,5), rest=DATA.cats.slice(5);
  const glu=byName('Глюкоза'), alt=byName('АлАТ (АЛТ, Аланинаминотрансфераза)')||DATA.items[21], hom=DATA.items.find(i=>/Гомоцистеин/.test(i.name));
  const soon=t=>`<button class="row" data-act="soon"><span>${t}</span><span style="color:#D7D7D9">${SV.chevR}</span></button>`;
  body.innerHTML=`<div class="secs">
   <div class="sec pb0"><div class="sh">История поиска</div><div class="rows">
     <button class="row" data-q="Витамины"><span>Витамины</span><span style="color:#D7D7D9">${SV.chevR}</span></button>
     <button class="row" data-q="Биохимия"><span>Биохимия</span><span style="color:#D7D7D9">${SV.chevR}</span></button>
     ${hom?gsRow(hom):''}
     <button class="row" data-q="ПЦР"><span>ПЦР-тест на коронавирус</span><span style="color:#D7D7D9">${SV.chevR}</span></button>
   </div></div>
   <div class="sec pb0"><div class="sh">История просмотра</div><div class="rows">
     ${glu?gsRow(glu):''}${alt?gsRow(alt):''}
     <div data-act="soon" class="tap">${PEOPLE[0]}</div><div data-act="soon" class="tap">${PEOPLE[1]}</div><div data-act="soon" class="tap">${PEOPLE[2]}</div>
   </div></div>
   <div class="sec pb0"><div class="sh">Может быть полезно</div><div class="rows">${soon('УЗИ брюшной полости')}${soon('Консультация кардиолога')}${soon('МРТ головного мозга')}</div></div>
   <div class="sec pb0"><div class="sh">Популярные</div><div class="rows">${soon('Осмотр офтальмолога')}${soon('ЭКГ сердца')}${soon('Рентген грудной клетки')}${soon('Консультация дерматолога')}${soon('Биохимический анализ крови')}</div></div>
  </div>`;
}


/* ---------- «Анализы»: главная витрины (Figma 466:134038) ---------- */
const CATSUB={vitamins:'Дефициты и избытки',biochemistry:'Печень, почки, обмен веществ',hormones:'Щитовидная железа, половые',hematology:'Исследования крови',infections:'ПЦР и антитела',allergy:'Панели аллергенов: пыльца, еда, животные',tumor_markers:'Оценка рисков',general:'Моча, кал'};
const TILES=['vitamins','biochemistry','hematology','infections','hormones','allergy','tumor_markers','general']; // сетка 2×4 по макету
const CHIPS_ORD=['vitamins','biochemistry','hormones','general','hematology','infections','allergy','tumor_markers']; // чипсы категорий (562:61332)
const POPULAR_OLD=(()=>{
  const out=[],have=new Set(),add=i=>{if(i&&!have.has(i.name)){have.add(i.name);out.push(i)}};
  [/^Глюкоза$/,/АЛТ/,/^Ферритин/,/Гомоцистеин/].forEach(re=>add(UNIQ.find(i=>re.test(i.name))));
  return out;
})();
const studyW=n=>`${n}${nb}${plural(n,'исследование','исследования','исследований')}`;
function tileHTML(cid){
  const c=cats[cid], imgs=(CATIMG[cid]||[]).map((u,k)=>`<i class="aimg a${k+1}" style="background-image:url(${u})"></i>`).join('');
  return `<button class="atile t-${cid}" data-cat="${cid}" aria-label="${c.title}"><span class="atx"><b>${c.title}</b><span>${CATSUB[cid]||''}</span></span>${imgs}</button>`;
}
const POP8=['25-ОН витамин D','Ферритин','Пролактин','Тестостерон','Железо сыворотки','Сифилис RPR','Опухолевый маркёр HE4','Хеликобактер пилори'].map(n=>DATA.items.find(i=>i.name===n||i.name.startsWith(n))).filter(Boolean);
const PLUS='<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 6v12M6 12h12" stroke="#F3AA00" stroke-width="2" stroke-linecap="round"/></svg>';
function renderAn(){
  $('#an-total').textContent=studyW(UNIQ.length);
  renderAnBody();
}
/* Состояния главной витрины (ТЗ 2.1.2, Figma 562:44816, 5496:95701, 5763:101664) — переключатель «Витрина» над телефоном */
const VIT_OPTS=[['std','Стандартно'],['pop','Меньше 3 плиток: только популярные'],['sec','Без плиток и популярных: выборки по городу'],['nocity','В городе нет анализов']];
let VIT='std';
function anSections(){ // 5496:95701: секции по категориям, до 6 анализов, «Показать все» → категория в нужном чипсе
  const seen=new Set();
  return TILES.filter(c=>cats[c]).map(c=>{const list=cats[c].items.map(id=>items[id]).filter(i=>i.cat===c&&!seen.has(i.name)&&seen.add(i.name)).sort((x,y)=>y.clinics-x.clinics).slice(0,6); // только профильные анализы, без повторов, порядок как у плиток
    return `<div class="sec slist apop"><div class="sh">${esc(cats[c].title)}</div><div class="rows3">${list.map(i=>rowHTML(i,'full')).join('')}</div><button class="ashow" data-cat="${c}">Показать все ${SV.chevR}</button></div>`}).join('');
}
function renderAnBody(){
  const s=$('#s-an'); s.classList.toggle('nocity',VIT==='nocity');
  if(VIT==='nocity'){ // 5763:101664: в городе нет предложений
    $('#an-body').innerHTML=`<div class="ncity"><div class="nc-art"><svg class="nc-orb" viewBox="0 0 375 587" fill="none" aria-hidden="true"><path d="M761.053 -65.9834C629.974 -9.71858 428.301 190.583 426.842 191.657C337.645 257.718 213.013 353.914 215.867 414.332C218.507 470.126 433.556 202.194 435.784 141.09C440.002 25.2765 -76.1968 416.93 -88.0255 547.073C-99.8542 677.215 281.342 227.105 289.518 130.497C298.038 29.8462 -137.941 429.489 -152 440.548" stroke="#fff" stroke-opacity=".55" stroke-width="3.5"/></svg><i class="nc-disc"></i><i class="nc-basket" style="background-image:url(${ASSET.basket})"></i><i class="nc-pin" style="background-image:url(${ASSET.pin})"></i></div>
      <div class="nc-tx"><h1>В ${esc(NC_CITY)} пока нельзя сдать анализы</h1><p>Выберите другой город — покажем лаборатории в нём</p></div>
      <div class="nc-btns"><button class="big wide" data-act="nc-city">Выбрать другой город</button><button class="lnk" data-act="nc-home">На главную</button></div></div>`;
    anBar(); return;
  }
  const grid=VIT==='std'?`<div class="sec agrid-w"><div class="agrid">${TILES.map(tileHTML).join('')}</div></div>`:'';
  const pop=VIT==='sec'?anSections():`<div class="sec slist apop"><div class="sh">Популярные анализы</div><div class="rows3">${POP8.map(i=>rowHTML(i,'full')).join('')}</div></div>`;
  $('#an-body').innerHTML=`<div class="secs" style="padding-bottom:0">${grid}${pop}</div>`; // «Частые вопросы» убраны с главной витрины (ТЗ 2.1.2)
  anBar();
}
const NC_CITY='Петропавловске-Камчатском';
function ncCitySheet(){
  openSheet(`<div class="sbody"><div class="csec" style="border-radius:0 0 24px 24px;padding-top:0;gap:8px">
    <div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px">Выберите город</div>
    <div class="rows">${['Москва','Санкт-Петербург','Казань'].map(c=>`<button class="row" data-act="nc-pick"><span>${c}</span><span style="color:var(--light)">${SV.chevR}</span></button>`).join('')}</div>
  ${hi()}</div></div>`);
}
function vitSel(){const w=$('#vit-ctl'); if(w) w.hidden=CUR_ID!=='s-an';}
function anBar(){
  const s=$('#s-an'), h=$('#an-hero'), b=$('#an-bar'); if(!h||s.hidden) return;
  b.classList.toggle('sc',s.scrollTop>=h.offsetHeight-4);
}
$('#s-an').addEventListener('scroll',anBar,{passive:true});

/* ---------- search (Figma 562:46676): без чипсов, «Отмена» — назад ---------- */
/* История поиска витрины (ТЗ 2.2, Figma 5496:93556): до 3 разных анализов, чью выборку открыли из поиска; рекомендации — до 3 под историей, без истории до 6, без анализов из корзины */
const HIST=[];
function pushHist(id){const i=items[id]; if(!i) return; const k=HIST.findIndex(x=>x.name===i.name); if(k>=0) HIST.splice(k,1); HIST.unshift(i); HIST.length=Math.min(HIST.length,3);}
const EMPTY_SVG='<svg width="240" height="168" viewBox="0 0 240 168" fill="none" aria-hidden="true"><ellipse cx="120" cy="150" rx="88" ry="10" fill="#EAEBED"/><path d="M40 96c-6-46 34-82 80-82s86 30 80 74c-4 34-34 54-80 54S44 128 40 96Z" fill="#E6F4F6"/><circle cx="108" cy="78" r="38" fill="#fff" stroke="#61B7C6" stroke-width="10"/><path d="m136 106 34 34" stroke="#31858C" stroke-width="14" stroke-linecap="round"/><path d="M96 66c2-8 9-12 15-12 8 0 14 5 14 12 0 9-11 10-11 18" stroke="#F3AA00" stroke-width="6" stroke-linecap="round"/><circle cx="114" cy="96" r="4" fill="#F3AA00"/><path d="m46 40 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#F3AA00"/><path d="m194 52 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#61B7C6"/></svg>';
const EMPTY_TX=w=>`<div class="emp2">${EMPTY_SVG}<p>Мы очень старались, но ничего не нашли по вашему запросу – попробуйте изменить параметры ${w||'поиска'}</p></div>`;
function hlName(n,q){ // 5496:94061: совпадение в названии акцентным цветом
  const t=norm(q).split(/[^a-zа-я0-9]+/i).filter(x=>x.length>1)[0]; if(!t) return esc(n);
  const k=norm(n).indexOf(t.length>=5?t.slice(0,Math.max(4,t.length-2)):t); if(k<0) return esc(n);
  const L=t.length>=5?Math.min(t.length,n.length-k):t.length;
  return esc(n.slice(0,k))+'<em class="hl">'+esc(n.slice(k,k+L))+'</em>'+esc(n.slice(k+L));
}
function renderCat(){
  const q=cur.q||'', qq=q.trim();
  const cq=$('#cq'); if(cq.value!==q) cq.value=q; $('#cq-wrap').classList.toggle('has',!!q);
  if(qq){const list=search(q,UNIQ);
    $('#cat-body').innerHTML=list.length?`<div class="sec slist"><div class="sh">Анализы <em>${list.length}</em></div><div class="rows3">${list.map(i=>rowHTML(i,'full',false,q)).join('')}</div></div>`:EMPTY_TX();
    return;}
  const hn=new Set(HIST.map(i=>i.name)), recs=POP8.filter(i=>!inCart(i.id)&&!hn.has(i.name)).slice(0,HIST.length?3:6);
  $('#cat-body').innerHTML=(HIST.length?`<div class="sec slist"><div class="sh">История</div><div class="rows3">${HIST.map(i=>rowHTML(i,'full')).join('')}</div></div>`:'')
    +(recs.length?`<div class="sec slist"><div class="sh">Рекомендации</div><div class="rows3">${recs.map(i=>rowHTML(i,'full')).join('')}</div></div>`:'');
}
/* ---------- category (Figma 562:61332): плитка витрины → категория, чипсы с количеством ---------- */
function renderCtg(keep){
  const cid=cur.c&&cats[cur.c]?cur.c:TILES[0]; cur.c=cid;
  const cc=$('#ctg-chips');
  if(keep&&cc.children.length) [...cc.children].forEach(c=>c.classList.toggle('on',c.dataset.chip===cid)); // лента чипсов остаётся на месте
  else{cc.innerHTML=CHIPS_ORD.map(id=>`<button class="chip${id===cid?' on':''}" data-chip="${id}">${esc(cats[id].title)}</button>`).join('');
    requestAnimationFrame(()=>{const on=cc.querySelector('.on'); if(on) cc.scrollTo({left:on.offsetLeft-16})});}
  const list=cats[cid].items.map(id=>items[id]).sort((a,b)=>b.clinics-a.clinics);
  $('#ctg-body').innerHTML=`<div class="sec slist"><div class="sh">${esc(cats[cid].title)}</div><div class="rows3">${list.map(i=>rowHTML(i,'full')).join('')}</div></div>`;
}

/* ---------- upsell sheet ---------- */
function cartRecs(ids){ // как в макете 575:72760: популярные, без того, что уже в корзине
  const r=POP8.filter(i=>!inCart(i.id)).slice(0,7); return r.length>=5?r:r.concat(related(ids,7-r.length)).slice(0,7);
}
function related(ids,n){
  const have=new Set([...cart.keys(),...ids]); const out=[];
  ids.forEach(id=>{const c=cats[items[id].cat]; c.items.forEach(x=>{if(!have.has(x)&&out.length<n*3){out.push(items[x]);have.add(x)}})});
  const fill=['Ферритин','Гомоцистеин','Группа крови и резус-фактор'];
  out.sort((a,b)=>rnd(a.id+ids.join())-rnd(b.id+ids.join()));
  return out.slice(0,n);
}
function openUpsell(id){ // только при добавлении с детальки анализа (Figma 564:63433)
  SC.ev('upsell');
  const i=items[id];
  openSheet(`<div class="sbody">
    <div class="csec upok" style="border-radius:0 0 24px 24px;padding-top:0">
      <div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
      <div class="upill">${SUCCESS}</div>
      <h2>Добавили в корзину</h2>
      <div class="upitem"><div class="tx"><b>${esc(i.name)}</b><span>${clinicWord(onlineCount(i))}</span></div><span class="pr"><i>от</i><b>${fmt(fromPrice(i))}</b></span></div>
    </div>
    <div class="csec slist" style="padding-bottom:4px"><div class="sh">Вместе с этим сдают</div><div class="rows3">${related([id],8).map(x=>rowHTML(x,'full')).join('')}</div></div>
  </div>
  <div class="sfoot"><button class="big in wide" data-act="upcat">Искать ещё</button><button class="gocart" data-act="cart" id="up-go"><span class="t"><b>Перейти в корзину</b><span>${anW(cart.size)}</span></span>${CHEVW}</button>${hi()}</div>`);
}
/* ---------- часы забора (Figma 571:66491) ---------- */
const HOURS=[['Понедельник','07:30—19:00'],['Вторник','07:00—19:30'],['Среда','07:30—19:00'],['Четверг','08:00—20:00'],['Пятница','07:30—17:00'],['Суббота','08:00—14:00'],['Воскресенье','Выходной']];
const today=()=>(new Date().getDay()+6)%7;
const hoursToday=()=>{const h=HOURS[today()][1];return h.includes('—')?'Забор до '+h.split('—')[1]:'Сегодня выходной'};
function openHours(){
  const td=today();
  openSheet(`<div class="sbody"><div class="csec" style="border-radius:0 0 24px 24px;padding-top:0;gap:8px">
    <div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px">Часы забора биоматериала</div>
    <div class="hrs">${HOURS.map(([d,h],k)=>`<div class="hr${k===td?' on':''}"><span>${d}</span><b>${h}</b></div>`).join('')}</div>
  </div></div>
  <div class="sfoot"><button class="big wide" data-act="close">Понятно</button>${hi()}</div>`);
}

/* ---------- detail ---------- */
const CLINIC_BASE=3750;
function setDetailAdd(id){
  const i=items[id], b=$('#d-add'), inC=inCart(id), n=cart.size;
  b.innerHTML=`<b>Добавить в корзину</b><span>от ${fmt(fromPrice(i))}</span>`;
  $('#d-row').hidden=inC; $('#d-inc').hidden=!inC;
  $('#d-inc-n').textContent=anW(n);
  const t=$('#d-top-add'); if(t){t.className='big'+(inC?' in':''); t.dataset.act=inC?'cart':'dadd'; t.innerHTML=inC?`${ic('check',24)}В корзине`:'Добавить в корзину';}
}
function renderDetail(id){
  const i=items[id], c=cats[i.cat];
  $('#d-title').textContent=i.name;
  const blood=isBlood(i);
  const others=c.items.filter(x=>x!==id).map(x=>items[x]);
  const pair=others[0];
  const note=i.note||(pair?`Часто сдают вместе с анализом «${pair.name}».`:'');
  const fac=i.price/CLINIC_BASE;
  const sym=i.symptoms||[], con=i.conditions||[], ctl=i.control||[];
  $('#d-body').innerHTML=`
  <div class="dtop">
    <div style="display:flex;flex-direction:column;gap:24px">
      <div style="display:flex;flex-direction:column;gap:8px">
        <span class="tag ck dtag">${ic('clock',16)}<span>Срок выполнения ${esc(i.days)}</span></span>
        <div class="dn">${esc(i.name)}</div>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${priceHTML(i)}
          ${blood?`<div class="fee"><span class="l">Забор крови</span><span class="d"></span><i>от</i><b>${fmt(350)}</b></div>`:''}
        </div>
      </div>
      <div class="kv"><div><div class="k">Метод исследования</div><div class="v">${esc(i.method)}</div></div><div class="sep"></div><div><div class="k">Биоматериал</div><div class="v">${esc(i.biomat||i.bio)}</div></div></div>
    </div>
  </div>
  <div class="dmid">
    <div class="a">
      <div style="display:flex;flex-direction:column;gap:8px"><div class="desc" id="d-desc">${esc(i.desc)}</div><button class="showall" data-act="showall"><span>Показать полностью</span>${ic('chevS',16)}</button></div>
      <div data-act="map" class="tap" id="d-map">${MAP}</div>
    </div>
  </div>
  <div class="dchips" id="d-chips"><div class="in">
    <button class="chip on" data-jump="b-prep">Подготовка</button><button class="chip" data-jump="b-ind">Показания и противопоказания</button><button class="chip" data-jump="b-where">Где сдать анализы</button>
  </div></div>
  <section class="blk" id="b-prep"><div class="bh">Подготовка</div>
    <div class="prep"><div class="top"><b>${esc(i.prep.title)}</b>${i.prep.sub?`<span>${esc(i.prep.sub)}</span>`:''}</div>
    ${i.prep.list.length?`<ul>${i.prep.list.map(x=>`<li>${ic('tick',16)}<span>${esc(x)}</span></li>`).join('')}</ul>`:''}</div>
  </section>
  <section class="blk" id="b-ind"><div class="bh">Показания к сдаче анализа</div>
    <div class="ind">
      ${sym.length?`<div class="g"><div class="gh">Если вы замечаете</div><div class="pills">${sym.map(s=>`<span class="pill">${esc(s)}</span>`).join('')}</div></div>`:''}
      ${con.length?`<div class="g"><div class="gh">Если у вас есть или врач подозревает</div><ul class="bul">${con.map(s=>`<li>${ic('dot',12)}<span>${esc(s)}</span></li>`).join('')}</ul></div>`:''}
      ${ctl.length?`<div class="g"><div class="gh">Для контроля</div><ul class="bul">${ctl.map(s=>`<li>${ic('dot',12)}<span>${esc(s)}</span></li>`).join('')}</ul></div>`:''}
      <div class="contra"><div class="h">${ic('okc',24)}Противопоказаний нет</div>${note?`<div class="sep"></div><p>${esc(note)}</p>`:''}</div>
    </div>
  </section>
  <div id="b-where" style="scroll-margin-top:calc(var(--smt,230px) - 8px)">${WHERE}</div>
`;
  $$('#b-where .cp').forEach(el=>{el.textContent=fmt(r10(+el.dataset.base*fac))});
  $$('#d-map .pp').forEach(el=>{el.textContent=el.dataset.pre+fmt(r10(+el.dataset.base*fac))});
  $$('#b-where [data-clinic-add]').forEach(b=>b.dataset.cartId=id);
  $$('#b-where .lhrs b.hz').forEach(b=>b.textContent=hoursToday());
  wInit(); setDetailAdd(id); updWhere(); wApply(); window.__detailSticky&&window.__detailSticky();
  
}

/* ---------- labs (map + cart) ---------- */
const BRANDS=[{k:'inv',n:'Invitro',f:1.08},{k:'kdl',n:'KDL',f:.98},{k:'gem',n:'Гемотест',f:.94},{k:'rem',n:'Рэмси Диагностика',f:1.02}];
const MW=1500,MH=1700,MC=[750,850];
function nearestMetro(x,y){return PLACES.filter(p=>p.t==='metro').map(m=>({m,d:Math.hypot(m.x-x,m.y-y)*1.6})).sort((a,b)=>a.d-b.d)[0]}
const distTxt=d=>d<1000?`${Math.max(100,Math.round(d/50)*50)} м`:`${(d/1000).toFixed(1).replace('.',',')} км`;
const LABS=(function(){
  const r=(()=>{let s=20261119;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}})();
  const pts=[MC.slice()]; let g=0;
  while(pts.length<44&&g++<8000){const x=70+r()*(MW-140),y=150+r()*(MH-220); if(pts.every(p=>Math.abs(p[0]-x)>110||Math.abs(p[1]-y)>70)) pts.push([Math.round(x),Math.round(y)]);}
  const streets=STREETPTS;
  return pts.map(([x,y],idx)=>{
    const br=idx===0?BRANDS[0]:BRANDS[Math.floor(r()*BRANDS.length)];
    const st=streets.map(s=>({s,d:Math.hypot(s.x-x,s.y-y)})).sort((a,b)=>a.d-b.d)[Math.floor(r()*2)].s;
    const me=nearestMetro(x,y);
    return {id:'lab'+idx,x,y,brand:br,n:`${br.n} на ${st.loc}`,a:`г. Санкт-Петербург, ${st.full}, д. ${1+Math.floor(r()*120)}`,
      metro:me.m.n,mc:me.m.c,md:distTxt(me.d),rate:(4+r()*0.9).toFixed(1).replace('.',','),rev:8+Math.floor(r()*140),
      cov:idx===0?1:(r()<.45?1:.55+r()*.4), f:br.f*(.86+r()*.32), pts:r()<.65, hours:r()<.5?['7:30—12:00','8:00—12:00']:['7:00—19:00','8:00—14:00']};
  });
})();
function labHas(L,id){return L.cov>=1||(L.always&&L.always.has(id))||rnd(L.id+'|'+id)<L.cov}
function labPrice(L,id){if(L.px){const p=pxOf(L,id);if(p!=null)return p} return L.w?r10(items[id].price*L.f):r10(items[id].price*L.f*(.92+rnd(id+L.id)*.16))}
/* филиалы из карточек «Где сдать» на детальке: выбор филиала прямо оттуда (ТЗ 2.6) */
function wlab(k){const w=WLABS[k];return {id:'w'+k,w:1,x:MC[0],y:MC[1],brand:BRANDS.find(b=>b.k===w.brand)||BRANDS[0],n:w.n,a:w.a,metro:w.metro,mc:w.mc,md:w.md,rate:(()=>{try{const t=WRATE[k];return t?String(t[0]).replace('.',','):'4,5'}catch(e){return '4,5'}})(),rev:(()=>{try{const t=WRATE[k];return t?t[1]:36}catch(e){return 36}})(),cov:w.brand==='gem'?.55:1,f:w.base/CLINIC_BASE,pts:true,hours:['7:30—19:30','8:00—14:00']}}
const PIN_W='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>';
function updWhere(){ // вариант A: «В корзине» у выбранного филиала, «Сдать здесь» у остальных, пока анализ в корзине
  const id=cur&&cur.id; if(!id) return;
  document.querySelectorAll('#b-where .cp').forEach(cp=>{const wc=cp.closest('.wcard'); if(!wc) return; const k=+wc.dataset.k, cl=WLABS[k].brand==='rem'; // 923:65161, 4702:65515/65599
    if(!(cp.nextElementSibling&&cp.nextElementSibling.classList.contains('wpts'))&&(cl||!wc.dataset.nopts)) cp.insertAdjacentHTML('afterend',cl?`<div class="wpts pln">${FIG.heart}<span>−20% от НаПоправку</span>${FIG.info}</div>`:`<div class="wpts pln"><span>Доступна оплата</span>${FIG.coin}<span>баллами</span>${FIG.info}</div>`);
    if(cl){const v=+String(cp.firstChild&&cp.firstChild.nodeType===3?cp.firstChild.nodeValue:cp.textContent).replace(/\D/g,''); let o=cp.querySelector('s.cpold'); if(!o){cp.insertAdjacentHTML('beforeend','<s class="cpold"></s>');o=cp.querySelector('s.cpold')} o.textContent=fmt(r10(v/NAP));} // у клиник на выборке скидка НаПоправку, баллы в цену не вшиваем
  });
  const inC=inCart(id), labW=LAB&&String(LAB.id).startsWith('w');
  document.querySelectorAll('#b-where [data-clinic-add]').forEach(b=>{
    const wid='w'+b.dataset.wk, sel=!!(inC&&LAB&&LAB.id===wid), here=inC&&!sel;
    const ico=b.firstElementChild, tx=b.lastElementChild, book=b.nextElementSibling;
    if(ico&&!b.dataset.ico) b.dataset.ico=ico.innerHTML;
    if(ico) ico.innerHTML=sel?ic('check',24):here?PIN_W:b.dataset.ico;
    if(tx) tx.textContent=sel?'В корзине':here?'Сдать здесь':'Добавить в корзину';
    b.classList.toggle('inc',sel); b.classList.toggle('here',here);
    b.setAttribute('role','button'); b.setAttribute('aria-label',sel?'В корзине, убрать из корзины':here?'Сдать здесь':'Добавить в корзину');
    if(book) book.hidden=inC;
  });
}
function labFor(L,ids){
  const avail=ids.filter(id=>labHas(L,id)), miss=ids.filter(id=>!labHas(L,id));
  return {k:avail.length,N:ids.length,full:!miss.length,miss,avail,p:avail.reduce((a,id)=>a+labPrice(L,id),0)+(avail.some(id=>isBlood(items[id]))?bloodOf(L):0)};
}
const shortName=n=>{let s=n.split(/[(,:]/)[0].trim();return s};
const fullCount=ids=>LABS.filter(L=>ids.some(id=>labHas(L,id))).length; // ТЗ 2.7.1: где доступен хотя бы один отмеченный анализ

/* ---------- cart screen ---------- */
const checkedIds=()=>[...cart.entries()].filter(([id,v])=>v.on).map(([id])=>id);
function cartTotals(){
  if(ONE){const id=ONE.id,sum=labPrice(ONE.L,id),blood=0;return {ids:[id],sum,blood,total:sum+blood}}
  const na=typeof chgNA==='function'?chgNA():null;
  const ids=checkedIds().filter(id=>(!LAB||labHas(LAB,id))&&id!==na);
  const sum=ids.reduce((a,id)=>a+(LAB?labPrice(LAB,id):fromPrice(items[id])),0);
  const blood=ids.some(id=>isBlood(items[id]))?bloodOf(LAB):0;
  return {ids,sum,blood,total:sum+blood};
}
function labHead(L,act,rt){
  return `<div class="lab"><div class="logo" style="background-image:url(${LOGO[L.brand.k]})"><span class="of">${IC.official||''}</span></div>
    <div class="tx"><b>${esc(L.n)}</b><span class="ad">${esc(L.a)}</span>${rt&&isClinic(L)&&L.rate?`<span class="lrt">${FIG.star}<span>${String(L.rate).replace('.',',')}</span><i></i><span>${plRev(L.rev||36)}</span></span>`:''}<span class="mt"><u style="background:${L.mc}"></u>${esc(L.metro)}, ${L.md}</span></div>${act||''}</div>`;
}
function renderCart(){
  saveCart();
  const b=$('#cart-body');
  if(!cart.size){
    // пустая корзина (Figma 439:111882): популярные — те же 8 анализов, строки с круглой кнопкой
    b.innerHTML=`<div class="csec"><div class="ebig"><div style="width:74px;height:74px;background:url(${ASSET.basket}) center/contain no-repeat"></div><h2>В корзине пока что пусто</h2><p>Добавьте анализы — покажем, в каких клиниках вашего города их можно сдать</p><button class="big" data-act="allan">Перейти к анализам</button></div></div>
    <div class="csec slist"><div class="sh">Популярные анализы</div><div class="rows3">${POP8.slice(0,7).map(i=>rowHTML(i,'full')).join('')}</div></div>`;
    return;
  }
  const na=chgNA(), ids=[...cart.keys()], allOn=ids.every(id=>cart.get(id).on||(LAB&&!labHas(LAB,id))||id===na);
  const elig=ids.filter(id=>(!LAB||labHas(LAB,id))&&id!==na), onN=elig.filter(id=>cart.get(id).on).length, ckCls=onN&&onN===elig.length?' on':(onN?' mid':'');
  const t=cartTotals(), P=PATIENTS[PATIENT];
  const place=LAB?`<div class="csec"><div class="tapl" data-clplace="${LAB.id}">${labHead(LAB,'<button class="sbtn" data-act="tomap">Изменить</button>')}</div>${isClinic(LAB)?'':`<div class="infobar"><span style="color:var(--ink)">${SV.info}</span>Срок сдачи 14 дней после оплаты</div>`}</div>`
    :`<button class="csec pickrow" data-act="tomap" style="flex-direction:row"><span class="illu" style="background-image:url(${ASSET.pin})"></span><span class="tx"><b>Выбрать клинику</b><span>Доступно в ${fullCount(elig.filter(id=>cart.get(id).on).length?elig.filter(id=>cart.get(id).on):elig)} ${plural(fullCount(elig.filter(id=>cart.get(id).on).length?elig.filter(id=>cart.get(id).on):elig),'клинике','клиниках','клиниках')}</span></span><span>${SV.chevR}</span></button>`;
  const isMiss=id=>(LAB&&!labHas(LAB,id))||id===na; // недоступные в городе или лабе — под активными, перед «Взятием крови»
  const OT=!LAB?'<i>от</i>':''; // «от» — пока место не выбрано (3000:41940 у клиники без «от»)
  const row=id=>{const i=items[id],v=cart.get(id),cityNa=id===na,miss=(LAB&&!labHas(LAB,id))||cityNa;
    return `<div class="csw" data-sw="${id}"><button class="cdel" data-rm="${id}" aria-label="Удалить из корзины" tabindex="-1">${SV.trashL}</button><div class="citem${miss?' off':''}"><button class="cb${v.on&&!miss?' on':''}" data-ck="${id}" ${miss?'disabled':''} aria-label="Отметить"><i>${SV.tick}</i></button>
      <div class="b"><div class="n tap" data-open="${id}">${esc(i.name)}</div>${miss?`<div class="miss">${cityNa?'Недоступен для записи в этом городе':'Нет в этой лаборатории'}</div>`:`<span class="pr">${OT}<b>${fmt(LAB?labPrice(LAB,id):fromPrice(i))}</b></span><div class="m">Готовность за ${esc(i.days||'1 день')}</div>`}</div>
      <div class="rc"><button class="sbtn sq" data-rm="${id}" aria-label="Удалить">${SV.trash}</button></div></div></div>`};

  // один островок: «Выбрать всё», анализы, забор, итого и баллы (Figma 439:109975)
  b.innerHTML=`${place}
  <div class="csec cbox">
    <div class="ckrow"><button class="lrow" data-act="ckall" style="width:auto"><span class="cb${ckCls}" role="checkbox" aria-checked="${ckCls===' on'?'true':ckCls?'mixed':'false'}"><i>${SV.tick}</i></span><span style="font-size:14px;font-weight:600">Выбрать всё</span></button><button class="sbtn" data-act="clear-cart" ${onN?'':'disabled'}>Очистить</button></div>
    <div class="clist">${[...ids.filter(id=>!isMiss(id)),...ids.filter(isMiss)].map(row).join('')}
    ${t.blood?`<div class="draw"><div class="n">Взятие крови из вены</div><span class="pr">${OT}<b>${fmt(bloodOf(LAB))}</b></span></div>`:''}</div>
    ${(()=>{const off=ptsFor(LAB,t.ids.length)?plOff(t.total):0; // «Корзина при ПЛ» 4701:64944
      return off?`<div class="tot pl"><span>Итого</span><div class="tr"><span class="pr"><b>${fmt(t.total-off)}</b><s>${fmt(t.total)}</s></span><span class="pln"><span>с учетом −${off}</span>${FIG.coin}<span>баллов</span>${FIG.info}</span></div></div>`
      :`<div class="tot"><span>Итого</span><span class="pr">${OT}<b style="font-size:18px">${fmt(t.total)}</b></span></div>`})()}
    ${!LAB||(isClinic(LAB)&&bkMode(t.ids.length)==='call')?'':`<div class="ptsrow"><div class="tx"><b>Начислим баллы</b><span>${isClinic(LAB)?"после приёма в клинике":"после сдачи в лаборатории-партнёре"}</span></div><span class="ptp lg">+${fmt0(t.ids.length*PTS_PER)}${SV.coinY}</span></div>`}
  </div>
  <button class="csec pickrow" data-act="prep" style="flex-direction:row"><span class="illu" style="background-image:url(${ASSET.prep})"></span><span class="tx"><b>Подготовка к анализам</b><span>Чтобы результаты были точными</span></span><span>${SV.chevR}</span></button>
  <div class="csec slist"><div class="sh" style="font-size:22px;line-height:28px">Часто добавляют к этим анализам</div><div class="rows3">${cartRecs(ids).map(i=>rowHTML(i,'full')).join('')}</div></div>`;
}
function renderPageFooter(id){
  const f=$('#f-page');
  if(id==='s-cart'){
    if(!cart.size){f.hidden=true;return}
    const t=cartTotals();
    f.innerHTML=isClinic(LAB)&&bkMode(t.ids.length)==='call'?`<div class="callnote">${SV.clock}В клинику можно записаться только по телефону</div><button class="big wide callbtn" data-act="call" ${t.ids.length?'':'disabled'}>${IC_PH}Позвонить</button>${hi()}`
      :`${t.ids.length?(LAB&&[...cart.keys()].some(id=>!labHas(LAB,id))?`<div class="callnote warnn">${SV.infoC}Не все анализы можно сдать в этой лаборатории</div>`:''):`<div class="callnote off">${SV.infoC}Выберите анализы, чтобы перейти к оформлению заказа</div>`}<button class="big wide two" data-act="${LAB?'checkout':'pickfirst'}" ${t.ids.length?'':'disabled'}><span class="t">Перейти к оформлению</span>${CHEVW}</button>${hi()}`;
  } else if(id==='s-pat'){
    f.innerHTML=`<button class="big wide two" data-act="patnext"><span class="t">Продолжить</span>${CHEVW}</button>${hi()}`;
  } else if(id==='s-co'){
    const t=cartTotals(), pts=coPts(t), pay=t.total-(PAY.usePts?pts:0);
    const bal=String(BALANCE).replace(/\B(?=(\d{3})+(?!\d))/g,nb);
    f.innerHTML=`${PL&&ptsFor(curLab(),t.ids.length)?'':'<!--'}<div class="pts-row${pts?'':' dis'}"><button class="sw${PAY.usePts&&pts?' on':''}" data-act="pts" role="switch" aria-checked="${!!(PAY.usePts&&pts)}" aria-label="Списать баллы" ${pts?'':'disabled'}></button><div class="tx"><b>Списать ${fmt(PTS_FIX)} баллами</b><span>${pts?`У вас ${SV.coinY} ${bal} баллов`:BALANCE<PTS_FIX?`Нужно ${PTS_FIX} баллов, у вас ${SV.coinY} ${bal}`:`Доступно для заказа дороже ${fmt(PTS_FIX)}`}</span></div></div>${PL&&ptsFor(curLab(),t.ids.length)?'':'-->'}
      <button class="big wide paybtn" data-act="pay" ${PAY.consent?'':'disabled'}><span>Оплатить ${fmt(pay)}</span><span class="sep"></span><span class="bn">${SV.coinY}+${fmt0(t.ids.length*PTS_PER)}</span></button>${hi()}`;
  } else if(id==='s-res'){
    f.innerHTML=`<button class="big wide" data-act="resok">Даю согласие</button><button class="lnk" data-act="resskip">Пропустить</button>${hi()}`;
  } else if(id==='s-ok'){
    f.innerHTML=`<button class="big wide" data-act="home">Хорошо</button>${hi()}`;
  } else if(id==='s-bkok'){
    f.innerHTML=`<button class="big wide" data-act="home">Хорошо</button><button class="lnk" data-act="bk-orders">Перейти в “Мои записи”</button>${hi()}`;
  } else if(id==='s-wait'){
    f.innerHTML=`<button class="big wide" data-act="wait-ok">Хорошо</button>${hi()}`;
  } else if(id==='s-fail'){
    f.innerHTML=`<button class="big wide" data-act="retry">Попробовать ещё раз</button><button class="lnk" data-act="closefail">Закрыть</button>${hi()}`;
  }
}

/* ---------- prep instruction ---------- */
function openPrep(ids){
  ids=ids&&ids.length?ids:[...cart.keys()];
  const L=ids.map(id=>items[id]);
  const names=a=>a.map(i=>shortName(i.name)).slice(0,4).join(', ')+(a.length>4?` и ещё ${a.length-4}`:'');
  const g=[];
  const meds=L.filter(i=>/препарат|варфарин|витамин|врач/i.test((i.prep.list||[]).join(' ')+i.prep.title));
  if(meds.length) g.push([SV.pill,'Отмена препаратов','За неделю до исследования врач может отменить прием препаратов из ингибиторов протонной помпы (омепразол, эзомепразол, рабепразол и др.); за один день до исследования отменить прием антацидов и альгинатов (альмагель, фосфалюгель, ренни, маалокс, гевискон и др.); заранее проконсультируйтесь со своим врачом относительно прерывания приема лекарственных средств',meds]);
  const kal=L.filter(i=>/кал/i.test(i.bio));
  if(kal.length) g.push([SV.tube,'Кал','Собирается в специальный стерильный контейнер. Не допускать попадания мочи. Для некоторых анализов (на скрытую кровь) нужна специальная диета за 3 дня.',kal]);
  const uri=L.filter(i=>/моч|соскоб/i.test(i.bio));
  if(uri.length) g.push([SV.calX,'Не сдавать во время менструации','',uri]);
  const fast=L.filter(i=>i.fast||/натощак/i.test(i.prep.title));
  if(fast.length){g.push([SV.glass,'Вода','Можно пить чистую негазированную воду до исследования',fast]);g.push([SV.fork,'Натощак','8–14 часов голодания',fast]);}
  const none=L.filter(i=>/без подготовки|не требуется/i.test(i.prep.title));
  if(none.length) g.push([SV.infoP,'Специальной подготовки не требуется','',none]);
  const titles=new Set(L.map(i=>i.prep.title)); const conflict=titles.size>1;
  openSheet(`<div class="sbody">
    <div class="csec" style="border-radius:0 0 24px 24px;padding-top:0"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div><div class="sh" style="font-size:22px;line-height:28px">Подготовка к анализам</div>
    ${g.slice(0,1).map(([icn,t,p])=>`<div class="pcard in">${icn}<div class="tx"><b>${t}</b>${p?`<p>${p}</p>`:''}</div></div>`).join('')}</div>
    ${g.slice(1).map(([icn,t,p])=>`<div class="pcard">${icn}<div class="tx"><b>${t}</b>${p?`<p>${p}</p>`:''}</div></div>`).join('')}
    ${conflict?`<div class="csec"><div class="warn">${SV.alert}<div style="font-weight:500">Есть анализы с разными требованиями к подготовке, которые могут противоречить друг другу. Проконсультируйтесь с врачом</div></div></div>`:''}
  </div><div class="sfoot"><button class="big wide" data-act="close">Отлично</button>${hi()}</div>`);
}

/* ---------- patient data (Figma 518:32601) ---------- */
function patFill(k){const d=k!=null&&k>=0?PDATA[k]:{f:'',i:'',o:'',b:'',g:'m'};PF={...d,k,phone:CONTACT.phone,email:CONTACT.email,err:{}};}
function fld(k,label,req,opts){
  const v=PF[k]||'', e=PF.err[k];
  return `<label class="fld${v?' has':''}${e?' err':''}"><span class="fl">${label}${req?'<i>*</i>':''}</span><input data-f="${k}" value="${esc(v)}" placeholder="${label}" ${opts||''} autocomplete="off"><button class="fx" type="button" data-act="fclear" data-fk="${k}" aria-label="Очистить">${CLEARIC}</button></label>${e?`<div class="ferr">${e}</div>`:''}`;
}
function renderPat(){
  if(!PF){PATIENT=0;patFill(0);} // Figma 518:32601: открывается с первым пациентом
  const chips=PATIENTS.map((p,k)=>`<button class="pchip${k===PF.k?' on':''}" data-pk="${k}">${esc(p.n)}</button>`).join('');
  $('#pat-body').innerHTML=`
  <div class="csec pform"><div class="sh" style="font-size:22px;line-height:28px">Кто будет сдавать</div>
    <p class="pdesc">Указывайте данные, как в документе того, кто сдаёт. В лаборатории попросят его паспорт или другой документ</p>
    <div class="pchips hscroll">${chips}</div>
    ${fld('f','Фамилия',1)}${fld('i','Имя',1)}${fld('o','Отчество',0)}${fld('b','Дата рождения',1,'inputmode="numeric" maxlength="10"')}
    <div class="glab">Пол</div><div class="gseg" role="radiogroup" aria-label="Пол"><button data-g="m" role="radio" aria-checked="${PF.g==='m'}" class="${PF.g==='m'?'on':''}">Мужчина</button><button data-g="f" role="radio" aria-checked="${PF.g==='f'}" class="${PF.g==='f'?'on':''}">Женщина</button></div>
    ${fld('phone','Номер телефона',1,'inputmode="tel"')}${fld('email','Эл. почта',1,'inputmode="email"')}
  </div>`;
}
function patValid(){
  const e={}; const need={f:'Укажите фамилию',i:'Укажите имя',b:'Укажите дату рождения',phone:'Укажите номер телефона',email:'Укажите почту'};
  Object.entries(need).forEach(([k,m])=>{if(!(PF[k]||'').trim())e[k]=m});
  if(!e.b&&!/^\d{2}\.\d{2}\.\d{4}$/.test(PF.b.trim()))e.b='Дата в формате ДД.ММ.ГГГГ';
  if(!e.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(PF.email.trim()))e.email='Проверьте адрес почты';
  if(!PF.g)e.g=1;
  PF.err=e; return !Object.keys(e).length;
}

/* ---------- checkout ---------- */
const PTS_FIX=500; // списать можно только ровно 500 баллов: это и минимум, и максимум
const ptsOff=total=>BALANCE>=PTS_FIX&&total>PTS_FIX?PTS_FIX:0;
const coPts=t=>PL&&ptsFor(curLab(),t.ids.length)?ptsOff(t.total):0; // на оплате: баллы только если доступны у филиала и включены (ТЗ 2.7.3 п.3)
function renderCO(){
  const t=cartTotals();
  const pm=[
    ['card','Банковской картой',`<svg width="34" height="26" viewBox="0 0 34 26"><rect x="1" y="2" width="28" height="19" rx="3" fill="#D7D9DE"/><rect x="1" y="6" width="28" height="3.5" fill="#B5B9C2"/><rect x="4" y="13" width="9" height="3" rx="1" fill="#fff"/><circle cx="27" cy="20" r="6" fill="#6ABF68"/><path d="M27 17v6M24 20h6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`],
    ['sbp','Оплата СБП',`<svg width="34" height="26" viewBox="0 0 34 26"><path d="M3 4.5 7.6 13v5.2L3 22Z" fill="#5B57A2"/><path d="m11.6 9.4 4.3-2.6 8.8-.1-13.1 8Z" fill="#D90751"/><path d="M11.6 8.9v9.6L7.6 13Z" fill="#FAB718"/><path d="M24.7 6.7 15.9 12 11.6 9.4 3 4.5Z" fill="#ED6F26"/><path d="M11.6 18.5V13.6l-4-2.5 8.3 5Z" fill="#63B22F"/><path d="m15.9 16.2 8.8 5.4H11.6l-8.6-.1Z" fill="#1487C9"/><path d="M11.6 21.6v-3.1l4.3-2.3 8.8 5.4Z" fill="#017F36"/></svg>`]];
  $('#co-body').innerHTML=`
  <div class="csec"><button class="ttl${PAY.brkOpen?' open':''}" data-act="brk"><span>Итого</span><span class="v">${fmt(t.total-(PAY.usePts?coPts(t):0))}${SV.chevUp}</span></button>
    ${PAY.brkOpen?`<div class="brk">${t.ids.map(id=>`<div><span>${esc(shortName(items[id].name))}</span><b>${fmt(labPrice(curLab(),id))}</b></div>`).join('')}${t.blood?`<div><span>Взятие крови из вены</span><b>${fmt(t.blood)}</b></div>`:''}${PAY.usePts&&coPts(t)?`<div class="ptsl"><span>Оплата баллами</span><b>−${fmt(coPts(t))}</b></div>`:''}</div>`:''}
  </div>
  <div class="csec"><div class="sh" style="font-size:22px;line-height:28px">Способы оплаты</div>
    <div>${pm.map(([k,n,svg])=>`<button class="pay" data-pm="${k}"><span class="pi">${svg}</span><span class="pn">${n}</span><span class="radio${PAY.method===k?' on':''}"></span></button>`).join('')}</div>
    <button class="consent" data-act="consent"><span class="cb y${PAY.consent?' on':''}"><i>${SV.tick}</i></span><span>Даю <u>согласие</u> на обработку моих персональных данных</span></button>
  </div>`;
}
let PAID=null, PAY_T=0;
function pay(){
  if(CHG.pay==='price'&&!CHG.priceAck){chgPaySheet();SC.ev('chg-pay');return} // 3652:46358
  const t=cartTotals(); const total=t.total-(PAY.usePts?coPts(t):0);
  $('#loader').hidden=false;
  clearTimeout(PAY_T);PAY_T=setTimeout(()=>{
    $('#loader').hidden=true;
    if(CHG.pay==='wait'){go({s:'wait'});return} // 3579:45604
    if(CHG.pay==='fail'){const fp=PAY.usePts?coPts(cartTotals()):0,b=$('#fail-pts');b.hidden=!fp;if(fp)b.innerHTML=`${SV.coinY}<span>Вернули ${fp} ${plural(fp,'балл','балла','баллов')} за этот заказ</span>`;go({s:'fail'});return} // 439:112254
    const d=new Date(); d.setDate(d.getDate()+14);
    PAID={lab:curLab(),total,ids:t.ids.slice(),until:d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}),untilD:d,pts:PAY.usePts?coPts(t):0};
    PAID.order=addOrder(PAID); // заказ сразу в «Моих записях» со статусом «Оформляем заказ»
    if(!ONE) t.ids.forEach(id=>cart.delete(id));
    resetTo({s:'res'});
  },1300);
}
function renderRes(){ // Figma 557:39952: согласие на получение результатов, между оплатой и успехом
  $('#res-body').innerHTML=`<div class="csec resc">
    <h2>Результаты анализов<br>в НаПоправку</h2>
    <p class="pdesc">Чтобы результаты приходили в НаПоправку, нужно ваше согласие.</p>
    <div class="rlist">
      <div><i style="background-image:url(${ASSET.res1})"></i><span>Результаты появятся в «Моих записях»</span></div>
      <div><i style="background-image:url(${ASSET.res2})"></i><span>Видно, какие анализы уже готовы</span></div>
      <div><i style="background-image:url(${ASSET.res3})"></i><span>Открыть их можно в приложении на телефоне</span></div>
    </div>
    <div class="rnote"><p>Нажимая «Даю согласие», вы принимаете <u>согласие на получение результатов в НаПоправку</u>.</p><p>Без согласия результаты можно будет получить только в лаборатории.</p></div>
  </div>`;
}
function renderOK(){
  const P=PAID; if(!P){return}
  const L=P.lab;
  $('#ok-body').innerHTML=`<div class="okbox"><div style="width:171px;height:120px;display:flex;align-items:center;justify-content:center">${SUCCESS}</div><h1>Заказ оплачен<br>${fmt(P.total)}</h1><div class="s">Вам будет начислено ${SV.coinY} ${fmt0(P.ids.length*PTS_PER)}</div></div>
  <div style="display:flex;flex-direction:column;gap:8px">
  <button class="csec pickrow" data-act="prep-paid" style="flex-direction:row"><span class="illu" style="background-image:url(${ASSET.prep})"></span><span class="tx"><b>Подготовка к анализам</b><span>Чтобы результаты были точными</span></span><span>${SV.chevR}</span></button>
  <div class="csec" style="gap:24px">
    <div class="irow">${SV.cal}<div class="tx"><b>Сдать анализы нужно до ${P.until}</b><span class="k">Заказ действителен 14 дней</span></div></div>
    <div class="irow">${SV.pinO}<div class="tx"><b>${esc(L.n)}</b><span>${esc(L.a)}</span><span class="mt"><u style="background:${L.mc}"></u>${esc(L.metro)}, ${L.md}</span></div></div>
    <div class="irow">${SV.clock}<div class="tx"><b>Часы приёма биоматериала</b><span class="k">С понедельника по пятницу</span><span>${L.hours[0]}</span><span class="k">С субботы по воскресенье</span><span>${L.hours[1]}</span></div></div>
    <div class="pass"><span style="display:flex;gap:8px;align-items:center">${SV.infoC}Не забудьте взять с собой паспорт</span><span class="im" style="background-image:url(${ASSET.passport})"></span></div>
  </div>
  </div>`;
}

/* ---------- обычная клиника: запись только по телефону (CJM 765:23378 → шторка 836:26532) ---------- */
const isClinic=L=>!!(L&&L.brand&&L.brand.k==='rem'); // Рэмси — обычная клиника без онлайн-оплаты
const IC_PH='<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.2 3.3 9.4 7c.4.7.3 1.5-.3 2l-1.2 1.1a11.5 11.5 0 0 0 6 6l1.1-1.2c.5-.6 1.3-.7 2-.3l3.7 2.2c.7.4.9 1.3.5 2l-1.1 1.7c-.6.9-1.6 1.4-2.6 1.2C10.3 20.6 3.4 13.7 2.3 6.5c-.2-1 .3-2 1.2-2.6L5.2 2.8c.7-.4 1.6-.2 2 .5Z"/></svg>';
const IC_MISS='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 15.5c5.2-4.7 13.8-4.7 19 0l-2.3 2.3-3.4-1.6v-2.6a12 12 0 0 0-7.6 0v2.6l-3.4 1.6Z"/></svg>';
const IC_X='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6.5 6.5 11 11m0-11-11 11"/></svg>';
const IC_OK='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
function callClinic(L){ // в прототипе звонок имитируем, после него спрашиваем, записались ли
  SC.ev('call');
  clearTimeout(PAY_T);PAY_T=setTimeout(()=>openSheet(`<div class="sbody"></div><div class="sfoot callq"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px">Удалось записаться?</div>
    <div class="callq2"><button class="big cq-yes" data-act="call-yes">${IC_OK}Да</button><button class="big cq-no" data-act="call-no">${IC_X}Нет</button></div>
    <button class="big wide cq-miss" data-act="call-miss">${IC_MISS}Не дозвонились</button>${hi()}</div>`),900);
}

/* ---------- sheet & dialog & toast ---------- */
function openSheet(html){const s=$('#sheet');s.innerHTML=html;$('#dim').hidden=false;updateFooters(curScr());}
function closeSheet(){if(!$('#dim').hidden){$('#dim').hidden=true;updateFooters(curScr());if(cur&&cur.s==='cat')renderCat();if(cur&&cur.s==='ctg')renderCtg(true);if(cur&&cur.s==='an')renderAnBody();}}
function dialog(title,text,acts){
  const d=$('#dlg'); d.innerHTML=`<div class="box" role="alertdialog" aria-modal="true"><h3>${title}</h3>${text?`<p>${text}</p>`:''}<div class="acts">${acts.map((a,k)=>`<button class="big${k?' in':''}" data-dlg="${k}">${a[0]}</button>`).join('')}</div></div>`;
  d.hidden=false; d.onclick=e=>{const b=e.target.closest('[data-dlg]'); if(b){d.hidden=true;acts[+b.dataset.dlg][1]()} else if(e.target===d) d.hidden=true;};
}
let tt; function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)}

/* =================== MAP =================== */
const PEEK=104;
const MV={s:0.9,x:0,y:0,sheet:'peek',sel:null,card:false,place:null,brands:new Set(),pts:false,full:false,q:'',searching:false,inited:false};
const vp=$('#m-vp'), world=$('#m-world'), layer=$('#m-layer');
const vpW=()=>vp.clientWidth, vpH=()=>vp.clientHeight;
const HDR=98;
function sheetH(){const H=vpH(),hh=($('#s-map .mhdr')||{}).offsetHeight||HDR;return MV.card?0:(MV.sheet==='peek'?PEEK:MV.sheet==='half'?Math.round(H*0.5):H-hh)}
function visibleH(){return vpH()-(MV.card?300:sheetH())}
function clampView(){
  const W=vpW(),H=vpH(),s=MV.s;
  MV.x=Math.min(60,Math.max(W-MW*s-60,MV.x));
  MV.y=Math.min(HDR+40,Math.max(H-MH*s-200,MV.y));
}
function centerOn(wx,wy,s){
  if(s) MV.s=s;
  const top=HDR, bot=vpH()-(MV.card?300:Math.min(sheetH(),vpH()*0.5));
  MV.x=vpW()/2-wx*MV.s; MV.y=(top+bot)/2-wy*MV.s+20; clampView(); applyView();
}
function applyView(){world.style.transform=`translate(${MV.x}px,${MV.y}px) scale(${MV.s})`;renderMarkers();if(MV.sheet==='half'&&!MV.card&&!MV.searching)renderMList();}
const mapIds=()=>{const ids=checkedIds(); return ids.length?ids:[...cart.keys()]};
function filtered(){
  const ids=mapIds();
  return LABS.filter(L=>(!MV.brands.size||MV.brands.has(L.brand.k))&&(!MV.pts||L.pts)&&(!MV.full||labFor(L,ids).full)&&labFor(L,ids).k>0&&geoOk(MV,[L.metro],L.dist));
}
const toScr=(L)=>[MV.x+L.x*MV.s, MV.y+L.y*MV.s];
function inView(L){const [sx,sy]=toScr(L);return sx>-10&&sx<vpW()+10&&sy>HDR-10&&sy<visibleH()+10}
function renderMarkers(){
  const ids=mapIds(), labs=filtered();
  let html='';
  if(MV.s<0.62){ // кластеры
    const cell=150/MV.s*0.9, groups=new Map();
    labs.forEach(L=>{const k=Math.floor(L.x/cell)+':'+Math.floor(L.y/cell);(groups.get(k)||groups.set(k,[]).get(k)).push(L)});
    groups.forEach(g=>{
      const cx=g.reduce((a,L)=>a+L.x,0)/g.length, cy=g.reduce((a,L)=>a+L.y,0)/g.length;
      const min=Math.min(...g.map(L=>pinP(L,labFor(L,ids)))); const anyFull=g.some(L=>labFor(L,ids).full);
      const sx=MV.x+cx*MV.s, sy=MV.y+cy*MV.s;
      if(g.length===1){html+=mk(g[0],ids);return}
      html+=`<div class="mk group ${anyFull?'d':'p'}" data-cl="${cx},${cy}" style="left:${sx}px;top:${sy}px" role="button" tabindex="0" aria-label="${g.length} ${plural(g.length,'клиника','клиники','клиник')}, от ${fmt(min)}"><div class="b"><b>${g.length} от ${fmt(min)}</b></div><svg class="group-tail" width="18" height="8" viewBox="0 0 18 8" aria-hidden="true"><path fill="var(--mk)" d="M1 0H17V3L10.4 6.3Q9 7.7 7.6 6.3L1 3Z"/><path fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" d="M1 3L7.6 6.3Q9 7.7 10.4 6.3L17 3"/></svg></div>`;
    });
  } else labs.forEach(L=>{html+=mk(L,ids)});
  if(MV.place){const sx=MV.x+MV.place.x*MV.s, sy=MV.y+MV.place.y*MV.s; html+=`<div class="ppin${MV.place.me?' me':''}" style="left:${sx}px;top:${sy}px"></div>`}
  else {const L=LABS[0], sx=MV.x+(L.x+60)*MV.s, sy=MV.y+(L.y+90)*MV.s; html+=`<div class="ppin me" style="left:${sx}px;top:${sy}px" aria-label="Вы здесь"></div>`} // 439:110224: «я здесь» видно сразу
  layer.innerHTML=html;
}
const pinP=(L,r)=>r.p-(ptsFor(L,r.k)?plOff(r.p):0);
function mk(L,ids){
  const r=labFor(L,ids), [sx,sy]=toScr(L);
  if(sx<-80||sx>vpW()+80||sy<-40||sy>vpH()+60) return '';
  const cls=L.id===MV.sel?'a':(r.full?'d':'p'), pp=pinP(L,r); // ТЗ 2.7.2: на пине та же сумма, что в карточке
  return `<div class="mk ${cls}" data-mk="${L.id}" role="button" tabindex="0" aria-label="${esc(L.n)}, ${fmt(pp)}, ${r.k} из ${r.N}" style="left:${sx}px;top:${sy}px"><div class="b"><b>${fmt(pp)}</b>${r.full?'':`<span>${r.k} из ${r.N}${nb}${r.N%10===1&&r.N%100!==11?'анализа':'анализов'}</span>`}</div><i></i></div>`;
}
const lcardHTML=(L,ids,dist)=>{const r=labFor(L,ids);
  return `<button class="lcard${L.id===MV.sel?' sel':''}" data-lab="${L.id}">
    <div class="lab"><div class="logo" style="background-image:url(${LOGO[L.brand.k]})"><span class="of">${IC.official||''}</span></div><div class="tx"><b>${esc(L.n)}</b><span class="ad">${esc(L.a)}</span>${isClinic(L)&&L.rate?`<span class="lrt">${FIG.star}<span>${String(L.rate).replace('.',',')}</span><i></i><span>${plRev(L.rev||36)}</span></span>`:''}<span class="mt"><u style="background:${L.mc}"></u>${esc(L.metro)}, ${L.md}</span>${dist?`<span class="mt" style="color:var(--brand-ink)">${SV.place}${dist}</span>`:''}</div></div>
    <span class="lhrs3">${FIG.clock}<b>Забор до ${(L.hours&&L.hours[0]||'—19:30').split('—')[1]}</b>${FIG.chev}</span>
    ${priceBlock(L,r,{pl:true})}
    ${missTag(r)}
  </button>`};
function sortedLabs(list,ids){
  if(MV.place) return list.map(L=>({L,d:Math.hypot(L.x-MV.place.x,L.y-MV.place.y)*1.6})).sort((a,b)=>a.d-b.d);
  return list.map(L=>({L,d:null})).sort((a,b)=>{const ra=labFor(a.L,ids),rb=labFor(b.L,ids);return (rb.full-ra.full)||(rb.k-ra.k)||(pinP(a.L,ra)-pinP(b.L,rb))}); // ТЗ 2.7.2: весь набор, затем по числу доступных, затем по цене
}
function renderMList(){
  const el=$('#m-list'); if(!el) return;
  const ids=mapIds(); let list=filtered();
  const area=MV.sheet==='half';
  if(area) list=list.filter(inView);
  const arr=sortedLabs(list,ids);
  const head='';
  el.innerHTML=head+(arr.length?arr.map(o=>lcardHTML(o.L,ids,o.d!=null?distTxt(o.d)+' от места':'')).join(''):(MV.brands.size||MV.pts||MV.full||MV.place?EMPTY_TX('фильтров'):`<div class="empty"><b>Здесь нет лабораторий</b><span>Сдвиньте или отдалите карту.</span></div>`));
}
function chipsHTML(){
  const bn=MV.brands.size?(MV.brands.size===1?BRANDS.find(b=>MV.brands.has(b.k)).n:`Сети: ${MV.brands.size}`):'Лаборатория';
  const pl=MV.place&&!MV.place.me?MV.place.n:'Где';
  const okI='<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.25" stroke="#F3AA00" stroke-width="1.5"/><path d="m5.4 8.1 1.8 1.8 3.4-3.6" stroke="#F3AA00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // чипсы-фильтры (Figma 518:32466): выбранный — жёлтая обводка и крестик сброса
  const X=k=>`<span class="fx" aria-hidden="true">${FX}</span>`;
  const plOn=MV.place&&!MV.place.me, brOn=MV.brands.size>0;
  const gn=geoN(MV);
  return `<button data-act="f-pts" class="${MV.pts?'on':''}" aria-pressed="${MV.pts}">${SV.coin}Оплата баллами${MV.pts?X('f-pts-x'):''}</button><button data-act="f-full" class="${MV.full?'on':''}" aria-pressed="${MV.full}">${okI}Всё в наличии${MV.full?X('f-full-x'):''}</button><button data-act="f-geo" class="${gn?'on':''}" aria-pressed="${!!gn}">${SV.pin}Где${gn?`<span class="gbadge">${gn}</span>`:''}${SV.chevD}</button>`;
}
function renderMSheet(){
  const s=$('#m-sheet'), ids=mapIds();
  const isFull=MV.sheet==='full'&&!(MV.card&&MV.sel); s.classList.toggle('card',!!(MV.card&&MV.sel)); s.classList.toggle('full',isFull); $('#s-map').classList.toggle('mfull',isFull);
  if(MV.card&&MV.sel){
    const L=LABS.find(x=>x.id===MV.sel), r=labFor(L,ids);
    s.style.height='auto';
    s.innerHTML=`<div class="chev-ctl" data-act="mclose" style="color:var(--ink)">${SV.grabDown}</div><div class="mcardwrap">
      <div class="tapl" data-clplace="${L.id}" role="button" tabindex="0" aria-label="Открыть страницу лаборатории">${labHead(L,"",true)}</div>
      <div class="lcard" style="margin:0;padding:0;border:0;gap:12px;background:none"><span class="lhrs3" data-act="hours">${FIG.clock}<b>Забор до ${(L.hours&&L.hours[0]||'—19:30').split('—')[1]}</b>${FIG.chev}</span>${priceBlock(L,r,{pl:true})}
      ${r.full?'':`<div class="warn">${SV.alert}<div>${r.miss.length>1?'Анализы недоступны для сдачи:':'Анализ недоступен для сдачи:'}<p>${esc(r.miss.map(id=>{const n=shortName(items[id].name);return /^[А-ЯЁ][а-яё]/.test(n)?n[0].toLowerCase()+n.slice(1):n}).join(', '))}</p></div></div>`}</div>
      <button class="big" data-act="mpick">Выбрать</button></div>${hi()}`;
    $('#m-ctrls').style.bottom=(s.offsetHeight+12)+'px'; $('#m-toggle').hidden=true;
    return;
  }
  const H=sheetH();
  s.style.height=H+'px';
  s.innerHTML=`<div class="grabber" id="m-grab" data-act="mgrab" role="button" aria-label="Список лабораторий"><i></i></div>
    <div class="mtop"><div class="qf" id="m-qf">${chipsHTML()}</div></div>
    ${MV.searching?`<div class="mlist" id="m-sugg" style="background:var(--base)"></div>`:(MV.sheet==='peek'?'':`<div class="mlist" id="m-list"></div>`)}`;
  if(MV.searching) renderSugg(); else renderMList();
  if(MV.qfFocus){qfShow('#m-qf',MV.qfFocus); MV.qfFocus=null;}
  const ctl=$('#m-ctrls'); ctl.style.bottom=(H+12)+'px'; ctl.hidden=MV.sheet==='full';
  const tg=$('#m-toggle'); tg.hidden=true; tg.style.bottom=(MV.sheet==='full'?28:H+16)+'px';
  tg.innerHTML=MV.sheet==='full'?`${SV.place}Карта`:`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 4h9M5 8h9M5 12h9M2 4h.01M2 8h.01M2 12h.01"/></svg>Списком`;
  tg.dataset.act=MV.sheet==='full'?'mmap':'mlist';
}
function setSheet(st){if(MV.card)MV.sel=LAB?LAB.id:null;MV.sheet=st;MV.card=false;renderMSheet();renderMarkers();}
function renderMap(fresh){
  if(fresh&&MV.keep){fresh=false;MV.keep=false;} // вернулись с «Где»: список остаётся как был (1725:79486)
  if(fresh){
    MV.card=false;MV.searching=false;
    if(!MV.inited){MV.inited=true;MV.sel=LAB?LAB.id:null;MV.s=LAB?0.9:0.55;}
    if(LAB) MV.sel=LAB.id;
    MV.sheet='half'; // 439:110224: при открытии список приоткрыт, при взаимодействии с картой прячется
    requestAnimationFrame(()=>{const L=LABS.find(x=>x.id===MV.sel)||LABS[0];centerOn(L.x,L.y);renderMSheet();});
  }
  renderMSheet(); applyView();
}
function selectLab(id,card=true){
  MV.sel=id; MV.searching=false; const L=LABS.find(x=>x.id===id);
  if(card){MV.card=true;renderMSheet();SC.ev('pin');if(!labFor(L,mapIds()).full)SC.ev('pin-partial');}
  if(card==='pin'){ // тап по метке: карта не прыгает, сдвигаем только если метку закроет карточка (Артем, 26.11)
    const [sx,sy]=toScr(L), bot=vpH()-310, top=HDR+40;
    if(sy>bot||sy<top||sx<40||sx>vpW()-40){MV.x+=Math.max(40-sx,Math.min(0,vpW()-40-sx));MV.y+=sy>bot?bot-sy:sy<top?top-sy:0;clampView();applyView();} else renderMarkers(); // выбранная метка подсвечивается сразу
    return;
  }
  centerOn(L.x,L.y,Math.max(MV.s,0.8));
}
function mapTouch(){if(MV.sheet==='half'&&!MV.card&&!MV.searching)setSheet('peek')}
function zoomAt(f,cx,cy){
  mapTouch();
  const s0=MV.s, s1=Math.min(1.7,Math.max(0.36,s0*f)); if(s1===s0) return;
  cx=cx??vpW()/2; cy=cy??(HDR+visibleH())/2;
  const wx=(cx-MV.x)/s0, wy=(cy-MV.y)/s0; MV.s=s1; MV.x=cx-wx*s1; MV.y=cy-wy*s1; clampView(); applyView(); if(s1>s0)SC.ev('zoom');
}
/* place search */
function renderSugg(){
  const el=$('#m-sugg'); if(!el) return;
  const q=norm(MV.q.trim());
  const hl=t=>{if(!q) return esc(t);const i=norm(t).indexOf(q);return i<0?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+q.length))+'</mark>'+esc(t.slice(i+q.length))};
  const row=(icn,t,sub,attr)=>`<button class="sg" ${attr}><span class="si">${icn}</span><span class="tx"><b>${hl(t)}</b>${sub?`<span>${sub}</span>`:''}</span></button>`;
  const pl=PLACES.filter(p=>!q||norm(p.n).includes(q)||norm(p.full||'').includes(q));
  const labs=q?LABS.filter(L=>norm(L.n+' '+L.a).includes(q)).slice(0,6):[];
  const kind={metro:'Метро',street:'Улица',poi:'Место'};
  let h='';
  if(!q) h+=`<div class="sghd">Быстрый выбор</div><div class="sugg">${row(`<span style="color:#2F80ED">${SV.place}</span>`,'Рядом со мной','Покажем ближайшие лаборатории','data-me="1"')}</div><div class="sghd">Метро</div>`;
  const metros=pl.filter(p=>p.t==='metro'), others=pl.filter(p=>p.t!=='metro');
  h+=`<div class="sugg">${metros.map(p=>row(SV.metro(p.c),p.n,kind.metro,`data-place="${p.i}"`)).join('')}</div>`;
  if(others.length) h+=`${q?'':'<div class="sghd">Улицы и места</div>'}<div class="sugg">${others.slice(0,q?12:8).map(p=>row(`<span style="color:var(--soft)">${p.t==='street'?SV.street:SV.place}</span>`,p.full||p.n,kind[p.t],`data-place="${p.i}"`)).join('')}</div>`;
  if(labs.length) h+=`<div class="sghd">Лаборатории</div><div class="sugg">${labs.map(L=>row(`<span style="color:var(--soft)">${SV.lab}</span>`,L.n,esc(L.a),`data-lab="${L.id}"`)).join('')}</div>`;
  if(q&&!pl.length&&!labs.length) h+=`<div class="empty"><b>Ничего не нашли</b><span>Попробуйте название станции метро или улицы</span></div>`;
  el.innerHTML=h;
}
function pickPlace(p){
  MV.place=p; MV.q=p.me?'':(p.full||p.n); MV.searching=false; MV.sheet='half'; MV.card=false;
  $('#mq')&&$('#mq').blur();
  renderMSheet(); centerOn(p.x,p.y,Math.max(MV.s,0.85));
  const near=sortedLabs(filtered(),mapIds())[0]; if(near) {MV.sel=near.L.id; renderMarkers(); renderMList();}
}
function openBrandSheet(){
  openSheet(`<div class="sbody"><div class="csec" style="border-radius:0 0 24px 24px;padding-top:0"><div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div><div class="sh" style="font-size:22px;line-height:28px">Лаборатория</div>
  <div>${BRANDS.map(b=>`<button class="pat" data-brand="${b.k}"><span class="logo" style="background-image:url(${LOGO[b.k]});width:40px;height:40px"></span><span class="tx"><b>${b.n}</b><span>${LABS.filter(L=>L.brand.k===b.k).length} ${plural(LABS.filter(L=>L.brand.k===b.k).length,'филиал','филиала','филиалов')} на карте</span></span><span class="cb${MV.brands.has(b.k)?' on':''}"><i>${SV.tick}</i></span></button>`).join('')}</div></div></div>
  <div class="sfoot"><button class="big wide" data-act="brand-ok">Показать</button><button class="lnk" data-act="brand-reset" style="height:36px">Сбросить</button>${hi()}</div>`);
}
/* map gestures: pan, wheel, pinch */
(function(){
  const pts=new Map(); let start=null, moved=false;
  vp.addEventListener('pointerdown',e=>{
    if(e.target.closest('.mk')) return;
    vp.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]);
    start={x:MV.x,y:MV.y,s:MV.s,p:[...pts.values()].map(a=>a.slice())}; moved=false;
  });
  vp.addEventListener('pointermove',e=>{
    if(!pts.has(e.pointerId)||!start) return; if(e.pointerType==='mouse'&&!e.buttons){moved=true;end(e);return} pts.set(e.pointerId,[e.clientX,e.clientY]);
    const P=[...pts.values()];
    if(P.length===1&&start.p.length===1){const dx=P[0][0]-start.p[0][0],dy=P[0][1]-start.p[0][1]; if(!moved&&Math.hypot(dx,dy)>5){moved=true;vp.classList.add('drag');mapTouch()} if(moved){MV.x=start.x+dx;MV.y=start.y+dy;clampView();applyView();}}
    else if(P.length>=2&&start.p.length>=2){
      const d0=Math.hypot(start.p[0][0]-start.p[1][0],start.p[0][1]-start.p[1][1]), d1=Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]);
      const r=vp.getBoundingClientRect(), cx=(P[0][0]+P[1][0])/2-r.left, cy=(P[0][1]+P[1][1])/2-r.top;
      const s1=Math.min(1.7,Math.max(0.36,start.s*d1/d0)); const wx=(cx-start.x)/start.s, wy=(cy-start.y)/start.s;
      if(!moved)mapTouch(); MV.s=s1; MV.x=cx-wx*s1; MV.y=cy-wy*s1; clampView(); applyView(); moved=true;
    }
  });
  const end=e=>{pts.delete(e.pointerId); if(pts.size<2&&start&&start.p.length>=2){start=null;pts.clear()} if(!pts.size){vp.classList.remove('drag'); if(!moved&&start&&!e.target.closest('.mk')){ if(MV.card){MV.card=false;MV.sel=LAB?LAB.id:null;renderMSheet();renderMarkers();} else if(MV.searching){MV.searching=false;renderMSheet();} else mapTouch(); } start=null;}};
  vp.addEventListener('pointerup',end); vp.addEventListener('pointercancel',end); vp.addEventListener('lostpointercapture',e=>{if(pts.has(e.pointerId)){moved=true;end(e)}}); vp.addEventListener('dragstart',e=>e.preventDefault());
  vp.addEventListener('wheel',e=>{e.preventDefault();const r=vp.getBoundingClientRect();zoomAt(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)},{passive:false});
  // sheet drag between peek / half / full
  let sd=null;
  $('#m-sheet').addEventListener('pointerdown',e=>{if(!e.target.closest('#m-grab')||MV.card)return;sd={y:e.clientY,h:$('#m-sheet').offsetHeight,moved:false};$('#m-sheet').setPointerCapture(e.pointerId);$('#m-sheet').classList.add('nodrag')});
  $('#m-sheet').addEventListener('pointermove',e=>{if(!sd)return;const dy=e.clientY-sd.y;if(Math.abs(dy)>4)sd.moved=true;$('#m-sheet').style.height=Math.max(120,Math.min(vpH()-HDR+4,sd.h-dy))+'px'});
  $('#m-sheet').addEventListener('pointerup',e=>{if(!sd)return;const s=$('#m-sheet');s.classList.remove('nodrag');const h=s.offsetHeight,H=vpH();
    if(!sd.moved){sd=null;setSheet(MV.sheet==='peek'?'half':MV.sheet==='half'?'full':'peek');return}
    const opts=[['peek',PEEK],['half',H*.5],['full',H-HDR]];opts.sort((a,b)=>Math.abs(a[1]-h)-Math.abs(b[1]-h));sd=null;MV.searching=false;setSheet(opts[0][0]);});
})();

/* ---------- запись на 1 анализ: сразу к данным пациента, корзина не меняется ---------- */
function startOne(id,L){if(isClinic(L)){bkStart(L,[id],true);return}ONE={id,L};PF=null;go({s:'pat'});SC.ev('one')}

/*@@MODULES@@*/

/* таббар: «Главная» и «Мои записи» работают, остальные вкладки — заглушки */
$('#tabbar').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;const t=b.dataset.tab;
  if(t==='home'){if(CUR_ID!=='s-home')resetTo({s:'home'})}
  else if(t==='orders'){if(CUR_ID!=='s-orders'){MO.tab='rec';resetTo({s:'orders'})}SC.ev('tab:orders')}
  else toast('В этом прототипе раздел не подключён')});
$('#tabbar').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.tab){e.preventDefault();e.target.click()}});

/* ---------- events ---------- */
$('#ph').addEventListener('click',e=>{
  if(!e.target.closest('#dlg')&&bkClick(e)) return;
  const t=e.target.closest('[data-mk],[data-cl],[data-lab],[data-place],[data-me],[data-brand],[data-cart],[data-open],[data-cat],[data-chip],[data-q],[data-jump],[data-rm],[data-ck],[data-pat],[data-pm],[data-pk],[data-g],[data-act],[data-clinic-add]');
  if(!t) return;
  if(t.closest('#dlg')) return;
  const d=t.dataset;
  if(d.mk){selectLab(d.mk,'pin');return}
  if(d.cl){const [x,y]=d.cl.split(',').map(Number);centerOn(x,y,0.8);return}
  if(d.lab){selectLab(d.lab);return}
  if(d.place!==undefined){pickPlace(PLACES[+d.place]);return}
  if(d.me){const L=LABS[0];pickPlace({n:'Рядом со мной',x:L.x+60,y:L.y+90,me:true});return}
  if(d.brand){MV.brands.has(d.brand)?MV.brands.delete(d.brand):MV.brands.add(d.brand);t.querySelector('.cb').classList.toggle('on');return}
  if(d.cart){e.stopPropagation();const id=d.cart;const was=inCart(id);toggleCart(id);refresh();if(!was)SC.ev('add@'+curScr());
    if(!$('#dim').hidden&&$('#up-go')){$('#up-go .t span').textContent=anW(cart.size);if(was)toast('Убрали из корзины')}
    else{if(was)toast('Убрали из корзины'); if(curScr()==='s-cart'){renderCart();updateFooters('s-cart')}}
    return}
  if(d.clinicAdd!==undefined){ // вариант A (ТЗ 2.6): один филиал на корзину
    const id=t.dataset.cartId, W=wlab(+t.dataset.wk); W.always=new Set([id]);
    const setLab=()=>{LAB=W}; // филиал с выборки = предпочтение корзины; галочки не трогаем (ТЗ 2.6). Шторки «Заменить филиал?» больше нет — удалена из макетов
    const nm=shortName(items[id].name);
    if(inCart(id)&&LAB&&LAB.id===W.id){delCart(id);if(!cart.size)LAB=null;refresh();toast(`${nm} убран из корзины`);SC.ev('wrm');return}
    if(inCart(id)){const had=!!LAB;setLab();refresh();if(had)toast(`Сдадите в ${W.n}`);SC.ev('here');return}
    setLab();addCart(id);cart.get(canon(id)).on=true;refresh();openUpsell(id);
    return}
  if(d.rm){swAsk(d.rm);return} // кнопка в строке или красная кнопка свайпа — переспрашиваем шторкой (6044:56268)
  if(d.ck){const v=cart.get(d.ck);v.on=!v.on;renderCart();updateFooters('s-cart');return}
  if(d.pat!==undefined){PATIENT=+d.pat;closeSheet();renderCart();return}
  if(d.pm){PAY.method=d.pm;renderCO();SC.ev('pm:'+d.pm);return}
  if(d.pk!==undefined){PATIENT=+d.pk;patFill(PATIENT);renderPat();if(PATIENT>=0)SC.ev('patfill');return}
  if(d.g){PF.g=d.g;delete PF.err.g;renderPat();return}
  if(d.open){if(!$('#dim').hidden)closeSheet();if(['s-cat','s-gs'].includes(curScr()))pushHist(d.open);go({s:'detail',id:d.open});return}
  if(d.cat){go({s:'ctg',c:d.cat});return}
  if(d.chip){const sc=$('#s-ctg'),y=sc.scrollTop;cur.c=d.chip;renderCtg(true);sc.scrollTop=y;SC.ev('chip');return}
  if(d.q){cur.q=d.q;renderGS(d.q);return}
  if(d.jump){window.__chipLock&&window.__chipLock();t.parentNode.scrollTo({left:t.offsetLeft-16,behavior:'smooth'});$$('#d-chips .chip').forEach(c=>c.classList.toggle('on',c===t));$('#'+d.jump).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return}
  const a=d.act;
  if(a&&(freeAct(a)||bkAct(a,t)||chgAct(a)||rxAct(a))) return;
  switch(a){
    case 'back': if(curScr()==='s-res'){resetTo({s:'ok'});break} back(); break;
    case 'resok': if(PAID){PAID.res=true;if(PAID.order)PAID.order.consent=true} resetTo({s:'ok'}); break;
    case 'resskip': if(PAID&&PAID.order)PAID.order.consent=false; resetTo({s:'ok'}); break;
    case 'hours': openHours(); break;
    case 'wcall': toast('Звоним в Рэмси Диагностика на Конституции…'); break;
    case 'upcat': closeSheet(); go({s:'an',q:''}); break;
    case 'nc-city': ncCitySheet(); break;
    case 'nc-pick': closeSheet(); VIT='std'; $('#vit').value='std'; renderAnBody(); updateFooters('s-an'); toast('Город изменён'); break;
    case 'nc-home': resetTo({s:'home'}); break;
    case 'search': go({s:'gs',q:''}); setTimeout(()=>$('#q').focus(),50); break;
    case 'catsearch': go({s:'cat',c:'all',q:''}); setTimeout(()=>$('#cq').focus(),50); break;
    case 'allan': go({s:'an',q:''}); break;
    case 'allcat': go({s:'cat',c:'all',q:''}); break;
    case 'clear': cur.q='';renderGS('');$('#q').focus(); break;
    case 'cclear': cur.q='';renderCat();$('#cq').focus(); break;
    case 'morecats': {const rows=$('#cat-rows');rows.innerHTML+=DATA.cats.slice(5).map(c=>`<button class="row" data-cat="${c.id}"><span>${c.title}</span><span style="color:#D7D7D9">${SV.chevR}</span></button>`).join('');t.remove();break;}
    case 'showall': $('#d-desc').classList.add('full');t.hidden=true; break;
    case 'dadd': if(!inCart(cur.id)){addCart(cur.id);refresh();openUpsell(cur.id)} else go({s:'cart'}); break;
    case 'drm': delCart(cur.id);refresh();toast('Убрали из корзины'); break;
    case 'cart': closeSheet(); go({s:'cart'}); break;
    case 'close': closeSheet(); break;
    case 'tomap': if(!cart.size){toast('Добавьте анализы в корзину');break} if(!checkedIds().length){toast('Отметьте анализы, которые будете сдавать');break} go({s:'map'}); break;
    case 'map': if(!inCart(cur.id))addCart(cur.id); refresh(); go({s:'map'}); break;
    case 'patient': openPatient(); break;
    case 'prep': openPrep(); break;
    case 'prep-paid': openPrep(PAID?PAID.ids:[]); break;
    case 'ckall': {const na=chgNA(),ids=[...cart.keys()].filter(id=>(!LAB||labHas(LAB,id))&&id!==na);const all=ids.every(id=>cart.get(id).on);ids.forEach(id=>cart.get(id).on=!all);renderCart();updateFooters('s-cart');break;}
    case 'clear-cart': swClearAsk(); break; // шторка 6383:49669
    case 'clear-ok': closeSheet(); cart.clear(); LAB=null; renderCart(); updateFooters('s-cart'); snack('Корзина очищена'); break;
    case 'checkout': if(!cartTotals().ids.length){toast('Отметьте анализы');break} if(chgNA()&&!CHG.ack){chgCartSheet();SC.ev('chg-sheet');break} if(isClinic(LAB)){bkStart(LAB,cartTotals().ids);break} PF=null; go({s:'pat'}); break;
    case 'call': callClinic(LAB); break;
    case 'call-yes': callYes(); SC.ev('call-yes'); break; // 923:57415
    case 'call-no': closeSheet(); SC.ev('call-ans'); break; // 855:52271: «Нет» и «Не дозвонились» — остаёмся в корзине
    case 'call-miss': closeSheet(); SC.ev('call-ans'); break;
    case 'pickfirst': if(!checkedIds().length){toast('Отметьте анализы, которые будете сдавать');break} toast('Сначала выберите клинику'); go({s:'map'}); break;
    case 'patnext': if(!patValid()){renderPat();toast(PF.err.g&&Object.keys(PF.err).length===1?'Укажите пол':'Заполните обязательные поля');const f=$('#pat-body .err input');if(f)f.focus();break} PAY.brkOpen=true; go({s:'co'}); break;
    case 'fclear': {const k=t.dataset.fk;PF[k]='';delete PF.err[k];renderPat();const i=$(`#pat-body [data-f="${k}"]`);if(i)i.focus();break;}
    case 'brk': PAY.brkOpen=!PAY.brkOpen; renderCO(); break;
    case 'consent': PAY.consent=!PAY.consent; renderCO(); renderPageFooter('s-co'); break;
    case 'pts': PAY.usePts=!PAY.usePts; renderCO(); renderPageFooter('s-co'); break;
    case 'pay': if(!PAY.consent){toast('Нужно согласие на обработку данных');break} pay(); break;
    case 'retry': back(); break;
    case 'closefail': while(stack.length>1&&stack[stack.length-1].s!=='cart') stack.pop(); stack.length>1?back():resetTo({s:'cart'}); break; // «Закрыть» — в корзину
    case 'support': e.preventDefault(); toast('Откроем чат поддержки'); break;
    case 'records': MO.tab='rec'; resetTo({s:'orders'},1); break;
    case 'home': resetTo({s:'home'},-1); break;
    /* map */
    case 'zin': zoomAt(1.3); break;
    case 'zout': zoomAt(1/1.3); break;
    case 'me': {const L=LABS[0];pickPlace({n:'Рядом со мной',x:L.x+60,y:L.y+90,me:true});break;}
    case 'mlist': setSheet(MV.sheet==='peek'?'half':'full'); break;
    case 'mfull': setSheet('full'); break;
    case 'mmap': setSheet('half'); break;
    case 'mclose': MV.card=false; MV.sel=LAB?LAB.id:null; renderMSheet(); renderMarkers(); break; // сняли выбор — метка сбрасывается
    case 'mqclear': MV.q='';MV.place=null;MV.searching=true;renderMSheet();renderMarkers();$('#mq').focus(); break;
    case 'f-brand': openBrandSheet(); break;
    case 'brand-ok': closeSheet(); renderMSheet(); renderMarkers(); break;
    case 'brand-reset': MV.brands.clear(); closeSheet(); renderMSheet(); renderMarkers(); break;
    case 'f-place': MV.q=''; MV.searching=true; MV.sheet='full'; renderMSheet(); break;
    case 'f-place-x': MV.place=null; MV.q=''; MV.searching=false; renderMSheet(); renderMarkers(); break;
    case 'f-brand-x': MV.brands.clear(); renderMSheet(); renderMarkers(); break;
    case 'wf': {const on=t.classList.toggle('on'); t.setAttribute('aria-pressed',String(on)); const x=t.querySelector('.fx'); if(on&&!x) t.insertAdjacentHTML('beforeend',`<span class="fx">${FX}</span>`); else if(!on&&x) x.remove(); break;}
    case 'f-pts': MV.qfFocus='f-pts'; MV.pts=!MV.pts; renderMSheet(); renderMarkers(); break; // всё тело чипса: включает и выключает
    case 'f-pts-x': MV.qfFocus='f-pts'; MV.pts=false; renderMSheet(); renderMarkers(); break;
    case 'f-full': MV.qfFocus='f-full'; MV.full=!MV.full; renderMSheet(); renderMarkers(); break;
    case 'f-full-x': MV.qfFocus='f-full'; MV.full=false; renderMSheet(); renderMarkers(); break;
    case 'f-geo': openGeo('map'); break;
    case 'f-geo-x': MV.metro.clear(); MV.dist.clear(); renderMSheet(); renderMarkers(); break;
    case 'd-pts': DF.pts=!DF.pts; wApply('d-pts'); break;
    case 'd-pts-x': DF.pts=false; wApply('d-pts'); break;
    case 'd-full': DF.full=!DF.full; wApply('d-full'); break;
    case 'd-full-x': DF.full=false; wApply('d-full'); break;
    case 'd-geo': openGeo('detail'); break;
    case 'd-geo-x': DF.metro.clear(); DF.dist.clear(); wApply('d-geo'); break;
    case 'd-reset': DF.pts=false; DF.full=false; DF.metro.clear(); DF.dist.clear(); wApply(); break;
    case 'geo-x': back(); break;
    case 'geo-reset': GEO.metro.clear(); GEO.dist.clear(); GEO.q=''; renderGeo(); break;
    case 'geo-show': applyGeo(); back(); break;
    case 'mpick': {
      const L=LABS.find(x=>x.id===MV.sel), r=labFor(L,mapIds());
      const done=()=>{LAB=L; [...cart.keys()].forEach(id=>{if(!labHas(L,id))cart.get(id).on=false;}); back(); toast(`Выбрали ${L.n}`); SC.ev('labpick')};
      done(); // CJM: «Выбрать» ведёт в корзину и для неполного филиала
      break;}
    case 'soon': toast('В этом прототипе раздел не подключён'); break;
    case 'sort': sortSheet(); break;
    case 'pdf': toast('Подготовим PDF и откроем «Поделиться»'); break;
    case 'coininfo': toast(`Начислим ${PTS_PER} баллов за каждый анализ после сдачи`); break;
    default: if(a&&a.startsWith('cat:')) go({s:'ctg',c:a.slice(4)});
      else if(a&&a.startsWith('d-sort:')){DF.sort=a.slice(7); closeSheet(); wApply(); const w=$('#b-where'),s=$('#s-detail'); if(w&&s) s.scrollTo({top:w.offsetTop-150,behavior:'smooth'});}
      else if(a&&a.startsWith('geo-tab:')){const k=a.slice(8); if(k==='map'){applyGeo(); back(); if(!inCart(cur.id))addCart(cur.id); refresh(); go({s:'map'});} else {GEO.tab=k; GEO.q=''; renderGeo();}}
      else if(a&&a.startsWith('geo-t:')){const [,tp,n]=a.split(':'); const S=tp==='m'?GEO.metro:GEO.dist, v=decodeURIComponent(n); S.has(v)?S.delete(v):S.add(v); renderGeo();}
  }
});
$('#dim').addEventListener('click',e=>{if(e.target.id==='dim') closeSheet()});
$('#q').addEventListener('input',e=>{cur.q=e.target.value;renderGS(e.target.value)});
$('#pat-body').addEventListener('input',e=>{const k=e.target.dataset.f;if(!k)return;let v=e.target.value;
  if(k==='b'){const dg=v.replace(/\D/g,'').slice(0,8);v=dg.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2}\.\d{2})(\d)/,'$1.$2');if(v!==e.target.value)e.target.value=v;}
  PF[k]=v;const l=e.target.closest('.fld');l.classList.toggle('has',!!v);if(PF.err[k]){delete PF.err[k];l.classList.remove('err');const n=l.nextElementSibling;if(n&&n.classList.contains('ferr'))n.remove();}});
$('#cq').addEventListener('input',e=>{cur.q=e.target.value;renderCat();const i=$('#cq');i.focus();if(cur.q.trim().length>1)SC.ev('q')});
$('#m-sheet').addEventListener('input',e=>{if(e.target.id!=='mq')return;MV.q=e.target.value;$('#mq-wrap').classList.toggle('has',!!MV.q);if(!MV.searching){MV.searching=true;MV.sheet='full';const v=MV.q;renderMSheet();const i=$('#mq');i.focus();i.setSelectionRange(v.length,v.length);}else renderSugg();});
$('#m-sheet').addEventListener('focusin',e=>{if(e.target.id==='mq'&&!MV.searching){MV.searching=true;MV.sheet='full';renderMSheet();const i=$('#mq');i.focus();}});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.dataset&&(e.target.dataset.mk||e.target.dataset.cl||e.target.dataset.cat)){e.target.click();return}
  if(e.key==='Escape'){if(!$('#dlg').hidden)$('#dlg').hidden=true;else if(!$('#dim').hidden)closeSheet();else if(MV.card){MV.card=false;MV.sel=LAB?LAB.id:null;renderMSheet();renderMarkers();}}
});
window.addEventListener('resize',()=>{if(curScr()==='s-map'){renderMSheet();applyView()}});

/* sticky chips in detail */
(function(){
  const s=$('#s-detail'); let lock=0;
  function upd(){
    const h=s.querySelector('.hdr'), c=$('#d-chips'); if(!h||!c||s.hidden) return;
    const hb=h.offsetHeight; s.style.setProperty('--hb',hb+'px'); s.style.setProperty('--smt',(hb+c.offsetHeight+8)+'px'); // чипсы прилипают под шапкой (Артем, 26.11)
    const stuck=c.getBoundingClientRect().top-s.getBoundingClientRect().top<=hb+.5;
    s.classList.toggle('stuck',stuck);
    if(Date.now()<lock) return;
    const lim=hb+c.offsetHeight+40; let on='b-prep';
    ['b-prep','b-ind','b-where'].forEach(id=>{const e=$('#'+id); if(e&&e.getBoundingClientRect().top-s.getBoundingClientRect().top<=lim) on=id});
    if(!stuck){on='b-prep'; const inr=c.querySelector('.in'); if(inr&&inr.scrollLeft) inr.scrollLeft=0;} // наверху активна «Подготовка» (439:110840)
    c.querySelectorAll('.chip').forEach(x=>{const was=x.classList.contains('on');x.classList.toggle('on',x.dataset.jump===on);if(!was&&x.dataset.jump===on){c.querySelector('.in').scrollTo({left:x.offsetLeft-16,behavior:'smooth'})}});
  }
  s.addEventListener('scroll',upd,{passive:true});
  window.__detailSticky=()=>{s.classList.remove('stuck');requestAnimationFrame(upd)};
  window.__chipLock=()=>{lock=Date.now()+700};
})();


/* =================== ФИЛЬТРЫ И СОРТИРОВКА «ГДЕ СДАТЬ» (Figma 1703:77584 «Работа фильтров») =================== */
const OKI='<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.25" stroke="#F3AA00" stroke-width="1.5"/><path d="m5.4 8.1 1.8 1.8 3.4-3.6" stroke="#F3AA00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const WGEO=[ // районы и метро карточек «Где сдать» (по WLABS)
 {d:'Московский',m:['Парк Победы']},{d:'Приморский',m:['Беговая']},{d:'Центральный',m:['Маяковская','Площадь Восстания','Владимирская']},
 {d:'Кировский',m:['Ленинский проспект']},{d:'Невский',m:['Проспект Большевиков']},{d:'Выборгский',m:['Проспект Просвещения']},
 {d:'Василеостровский',m:['Василеостровская']},{d:'Петроградский',m:['Петроградская']},{d:'Центральный',m:['Обводный канал','Лиговский проспект']},
 {d:'Московский',m:['Московская','Парк Победы']}];
const MCOL={'Парк Победы':'#0078C9','Беговая':'#009A49','Маяковская':'#009A49','Площадь Восстания':'#D6083B','Владимирская':'#D6083B','Ленинский проспект':'#D6083B','Проспект Большевиков':'#EA7125','Проспект Просвещения':'#0078C9','Василеостровская':'#009A49','Петроградская':'#0078C9','Обводный канал':'#702785','Лиговский проспект':'#EA7125','Московская':'#0078C9'};
PLACES.filter(p=>p.t==='metro').forEach(p=>MCOL[p.n]=p.c);
const WRATE=[null,null,[4.5,36],[4.8,112],[4.2,18],[4.6,74],[4.9,203],null,[4.3,51],[4.8,101]]; // Рэмси — как в детальке 620:22245 // рейтинг и отзывы, чтобы сортировка была видна
const WNOPTS=new Set([8]); // без оплаты баллами — чтобы фильтр «Оплата баллами» что-то убирал
LABS.forEach(L=>{L.dist=L.x<750?(L.y<850?'Приморский':'Петроградский'):(L.y<850?'Выборгский':'Калининский')});
const DF={pts:false,full:false,metro:new Set(),dist:new Set(),sort:'pop'};
MV.metro=new Set(); MV.dist=new Set();
const GEO={ctx:'detail',tab:'metro',q:'',metro:new Set(),dist:new Set()};
const SORTS=[['pop','Популярные'],['price','По цене']];
const geoN=F=>F.metro.size+F.dist.size;
const geoOk=(F,metros,dist)=>!geoN(F)||metros.some(m=>F.metro.has(m))||F.dist.has(dist);
const plRev=n=>{const a=n%10,b=n%100;return n+' '+(a===1&&b!==11?'отзыв':a>=2&&a<=4&&(b<12||b>14)?'отзыва':'отзывов')};
const mParse=s=>/км/.test(s)?parseFloat(s.replace(',','.'))*1000:parseInt(s);
const WCH={};
function qfShow(sel,act){const go=()=>{const row=$(sel), f=row&&row.querySelector(`[data-act="${act}"]`); if(!f||!row.clientWidth) return false;
  const l=f.offsetLeft-row.offsetLeft, r=l+f.offsetWidth+16; if(r>row.scrollLeft+row.clientWidth) row.scrollLeft=r-row.clientWidth; else if(l-16<row.scrollLeft) row.scrollLeft=Math.max(0,l-16); return true};
  go(); setTimeout(go,60); setTimeout(go,480);}
function wCards(){return $$('#b-where [data-wcl]').map(h=>h.parentElement).filter(Boolean)}
function wInit(){
  const cards=wCards(); if(!cards.length) return;
  cards.forEach(c=>{const k=+c.querySelector('[data-wcl]').dataset.wcl; c.classList.add('wcard'); c.dataset.k=k; c.dataset.o=k; if(WNOPTS.has(k)) c.dataset.nopts=1;
    if(WLABS[k].brand!=='rem'){const tw=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while((n=tw.nextNode())){if(/^\d+ отзыв/.test(n.nodeValue.trim())){let e=n.parentElement;while(e.parentElement&&e.parentElement.textContent.trim().length<24)e=e.parentElement;e.style.display='none';break}}} // 4702:65515: у сетевой лабы на выборке без рейтинга
    const rt=WRATE[k]; if(rt){const tw=document.createTreeWalker(c,NodeFilter.SHOW_TEXT); let n; while((n=tw.nextNode())){const v=n.nodeValue.trim(); if(v==='4,5') n.nodeValue=String(rt[0]).replace('.',','); else if(/^\d+ отзыв/.test(v)) n.nodeValue=plRev(rt[1]);}}});
  const box=cards[0].parentElement; box.classList.add('wbox');
  const s=$('#b-where [data-act=sort]'); if(!s) return;
  const row=s.parentElement; row.id='w-qf'; row.classList.add('wqf');
  if(!WCH.st){const chips=[...row.querySelectorAll('.wfc')], pc=chips.find(x=>/Оплата/.test(x.textContent)), gc=chips.find(x=>/Район/.test(x.textContent));
    WCH.st=(pc.getAttribute('style')||'').replace(/background-color:[^;]*;?/,'');
    const lb=[...pc.querySelectorAll('div')].find(d=>d.children.length===0&&/Оплата/.test(d.textContent)); WCH.lb=lb?lb.getAttribute('style'):'';
    WCH.coin=pc.firstElementChild.outerHTML; WCH.pin=gc?gc.firstElementChild.outerHTML:SV.pin;}
}
function wChipsHTML(){
  const X=`<span class="fx" aria-hidden="true">${FX}</span>`;
  // без шеврона — переключатель (вкл: крестик); с шевроном — открывает экран «Где», активный с числом мест
  const c=(act,on,icon,label,geo,badge)=>`<div style="${WCH.st}" class="wfc${on?' on':''}" data-act="${act}" role="button" aria-pressed="${on}">${icon}<div style="${WCH.lb}">${label}</div>${geo?(badge||'')+SV.chevD:(on?X:'')}</div>`;
  const n=geoN(DF);
  return c('d-pts',DF.pts,WCH.coin,'Оплата баллами')+c('d-geo',n>0,WCH.pin,'Где',true,n?`<span class="gbadge">${n}</span>`:'');
}
function wMeta(c,ids,id){const k=+c.dataset.k, W=wlab(k), g=WGEO[k];
  return {c,k,ok:(!DF.pts||!WNOPTS.has(k))&&(!DF.full||ids.every(x=>labHas(W,x)))&&geoOk(DF,g.m,g.d),p:id?labPrice(W,id):0,rt:WRATE[k]?WRATE[k][0]:0,rv:WRATE[k]?WRATE[k][1]:0,dm:mParse(WLABS[k].md),o:+c.dataset.o}}
function wApply(focus){ if(!focus&&DF.focus){focus=DF.focus;} DF.focus=null;
  const row=$('#w-qf'); if(row&&WCH.st){const s=row.querySelector('[data-act=sort]'), sl=row.scrollLeft; row.innerHTML=''; row.append(s); row.insertAdjacentHTML('beforeend',wChipsHTML()); row.scrollLeft=sl;
    if(focus) qfShow('#w-qf',focus);}
  const cards=wCards(); if(!cards.length) return; const box=cards[0].parentElement;
  const id=cur&&cur.id, ids=[...new Set([...(id?[id]:[]),...cart.keys()])];
  // ТЗ 2.5: «Популярные» — по одному самому популярному филиалу каждой интегрированной сети (по цене), затем остальные интегрированные (по цене),
  // затем платные обычные клиники (по цене «от»), бесплатные в конце. «По цене» — платные по возрастанию, затем бесплатные.
  const metas=cards.map(c=>wMeta(c,ids,id));
  metas.forEach(m=>{const br=WLABS[m.k].brand; m.free=false; m.integ=br!=='rem'; m.br=br;});
  const top=new Map(); metas.filter(m=>m.integ&&!m.free).forEach(m=>{const t=top.get(m.br); if(!t||m.rv>t.rv||(m.rv===t.rv&&m.p<t.p)) top.set(m.br,m)});
  const grp=m=>m.free?3:!m.integ?2:([...top.values()].includes(m)?0:1);
  const S={pop:(a,b)=>grp(a)-grp(b)||a.p-b.p||a.o-b.o, price:(a,b)=>(a.free-b.free)||a.p-b.p||a.o-b.o};
  const arr=metas.sort(S[DF.sort]||S.pop);
  const after=cards[cards.length-1].nextSibling; // карточки подряд, в порядке сортировки, на прежнем месте
  arr.forEach(o=>{box.insertBefore(o.c,after); o.c.classList.toggle('woff',!o.ok)});
  const freeN=freeApply(box);
  let em=box.querySelector('.wempty'); const any=arr.some(o=>o.ok)||freeN>0;
  if(!any&&!em){box.insertAdjacentHTML('afterbegin',`<div class="wempty">${EMPTY_TX('фильтров')}</div>`)} else if(any&&em) em.remove();
}
function sortSheet(){
  openSheet(`<div class="sbody"><div class="csec" style="border-radius:0 0 24px 24px;padding-top:0;gap:0">
    <div class="chev-ctl" data-act="close" style="color:var(--ink)">${SV.grabDown}</div>
    <div class="sh" style="font-size:22px;line-height:28px;padding-bottom:8px">Сортировка</div>
    ${SORTS.map(([k,n])=>`<button class="sortrow" data-act="d-sort:${k}" role="radio" aria-checked="${DF.sort===k}"><span class="rdo${DF.sort===k?' on':''}"></span><span>${n}</span></button>`).join('')}
  </div></div><div class="sfoot" style="padding-top:0">${hi()}</div>`);
}
function openGeo(ctx){
  GEO.ctx=ctx; if(ctx==='map') MV.keep=true; const F=ctx==='detail'?DF:MV; GEO.metro=new Set(F.metro); GEO.dist=new Set(F.dist); GEO.q='';
  GEO.tab=F.dist.size&&!F.metro.size?'dist':'metro'; go({s:'geo'});
}
function applyGeo(){const F=GEO.ctx==='detail'?DF:MV; if(F===MV){MV.qfFocus='f-geo';MV.keep=true;} else DF.focus='d-geo'; F.metro=new Set(GEO.metro); F.dist=new Set(GEO.dist);}
function geoData(){
  let pool;
  if(GEO.ctx==='detail'){const id=stack.length&&stack[stack.length-1].id, ids=[...new Set([...(id?[id]:[]),...cart.keys()])];
    pool=WGEO.map((g,k)=>({m:g.m,d:g.d,ok:(!DF.pts||!WNOPTS.has(k))&&(!DF.full||ids.every(x=>labHas(wlab(k),x)))})).filter(o=>o.ok);
    if(!DF.pts)pool.push(...FREE_CLINICS.map(c=>({m:c.metro.map(m=>m.name),d:c.district})));}
  else {const ids=mapIds(); pool=LABS.filter(L=>(!MV.pts||L.pts)&&(!MV.full||labFor(L,ids).full)&&labFor(L,ids).k>0).map(L=>({m:[L.metro],d:L.dist}));}
  const mc=new Map(), dc=new Map();
  pool.forEach(o=>{o.m.forEach(m=>mc.set(m,(mc.get(m)||0)+1)); dc.set(o.d,(dc.get(o.d)||0)+1)});
  GEO.metro.forEach(m=>mc.has(m)||mc.set(m,0)); GEO.dist.forEach(d=>dc.has(d)||dc.set(d,0));
  const srt=m=>[...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],'ru'));
  return {metro:srt(mc),dist:srt(dc),n:pool};
}
function renderGeo(){
  const D=geoData(), q=GEO.q.trim().toLowerCase();
  const sel=[...[...GEO.metro].map(n=>['m',n]),...[...GEO.dist].map(n=>['d',n])];
  const list=(GEO.tab==='metro'?D.metro:D.dist).filter(([n])=>!q||n.toLowerCase().includes(q));
  const tabs=[['metro','Метро'],['dist','Район']]; // Figma 2164:90677: «Где» с детальки — как в списке лаб, без таба «Карта»
  const n=D.n.filter(o=>!sel.length||o.m.some(m=>GEO.metro.has(m))||GEO.dist.has(o.d)).length;
  $('#geo-body').innerHTML=`
    <div class="gtop"><label class="gsrch">${SEARCHIC}<input id="geo-q" type="search" placeholder="Метро или район" value="${esc(GEO.q)}" autocomplete="off"></label>
    ${sel.length?`<div class="gsel">${sel.map(([t,v])=>`<button class="gchip" data-act="geo-t:${t}:${encodeURIComponent(v)}" aria-label="Убрать ${esc(v)}">${t==='m'?`<u style="background:${MCOL[v]||'#999'}"></u>`:''}${esc(v)}<span class="gx">${FX}</span></button>`).join('')}</div>`:''}
    <div class="gtabs" role="tablist">${tabs.map(([k,v])=>`<button role="tab" aria-selected="${GEO.tab===k}" class="${GEO.tab===k?'on':''}" data-act="geo-tab:${k}">${v}</button>`).join('')}</div></div>
    <div class="glist">${list.length?list.map(([v,c])=>{const on=(GEO.tab==='metro'?GEO.metro:GEO.dist).has(v);return `<button class="grow" data-act="geo-t:${GEO.tab==='metro'?'m':'d'}:${encodeURIComponent(v)}" role="checkbox" aria-checked="${on}">${GEO.tab==='metro'?`<u style="background:${MCOL[v]||'#999'}"></u>`:''}<span class="gn">${esc(v)} <i>(${c})</i></span><b class="gck${on?' on':''}"></b></button>`}).join(''):`<div class="gempty">Ничего не нашли по запросу «${esc(GEO.q)}»</div>`}</div>`;
  $('#geo-foot').innerHTML=`<button class="big gshow" data-act="geo-show">Показать</button>${hi()}`;
  const inp=$('#geo-q'); inp.addEventListener('input',()=>{GEO.q=inp.value; const p=inp.selectionStart; renderGeo(); const i2=$('#geo-q'); i2.focus(); i2.setSelectionRange(p,p);});
}

/* start: #analyses, #cat-<id> (категория), #all/#find (поиск по анализам), #search (общий поиск), #cart, #map, #lab, #pat, #res, #ok,
   #clinic (клиника с анализом), #clinic-lab (лаборатория), #orders (Мои записи), #order (детали заказа) */
const CART_STORAGE='vitrina-cart-v1';
function saveCart(){try{localStorage.setItem(CART_STORAGE,JSON.stringify({items:[...cart],lab:LAB?LAB.id:null}));}catch(e){}}
function restoreCart(){try{
  const saved=JSON.parse(localStorage.getItem(CART_STORAGE)||'null'); if(!saved||!Array.isArray(saved.items))return;
  saved.items.forEach(entry=>{if(Array.isArray(entry)&&items[entry[0]])cart.set(canon(entry[0]),{on:entry[1]?.on!==false})});
  LAB=LABS.find(L=>L.id===saved.lab)||(/^w\d+$/.test(saved.lab||'')&&WLABS[+saved.lab.slice(1)]?wlab(+saved.lab.slice(1)):null);
}catch(e){cart.clear();LAB=null;}}
window.addEventListener('pagehide',saveCart);
restoreCart();
const start=(location.hash||'').slice(1);
cur={s:'home'}; show('s-home');
const demo=()=>['Пролактин','Билирубин общий','Глюкоза','Ферритин'].forEach(n=>{const i=DATA.items.find(x=>x.name===n||x.name.startsWith(n));if(i)addCart(i.id)});
const m=start.match(/^cat-(\w+)$/);
if(m&&cats[m[1]]){go({s:'an',q:''});go({s:'ctg',c:m[1]});}
else if(start==='all'||start==='find'){go({s:'an',q:''});go({s:'cat',q:''});}
else if(start==='clinic-free'||start==='clinic-free-prices'){go({s:'an',q:''});go(clView('poly',null,start==='clinic-free-prices'?'prices':'info'));}
else if(start==='clinic-free-analysis'){go({s:'an',q:''});go({s:'detail',id:'hormones-03'});go(clView('poly','hormones-03','prices'));}
else if(start==='free-clinics'){go({s:'an',q:''});go({s:'detail',id:'hormones-03'});requestAnimationFrame(()=>{const card=$('#b-where .free-card');if(card)card.scrollIntoView()});}
else if(start==='analyses') go({s:'an',q:''});
else if(start==='pat'){demo();LAB=LABS[0];go({s:'cart'});go({s:'pat'});}
else if(start==='res'){demo();LAB=LABS[0];const t=cartTotals();const d=new Date();d.setDate(d.getDate()+14);PAID={lab:LAB,total:t.total-ptsOff(t.total),ids:t.ids.slice(),until:d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})};t.ids.forEach(id=>cart.delete(id));go({s:'res'});}
else if(start==='ok'){demo();LAB=LABS[0];const t=cartTotals();const d=new Date();d.setDate(d.getDate()+14);PAID={lab:LAB,total:t.total-ptsOff(t.total),ids:t.ids.slice(),until:d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})};go({s:'ok'});}
else if(start==='book'){ // корзина обычной клиники (Рэмси), CJM 765:23378
  ['Пролактин','Билирубин общий'].forEach(n=>{const i=DATA.items.find(x=>x.name===n||x.name.startsWith(n));if(i)addCart(i.id)});
  LAB=wlab(WLABS.findIndex(w=>w.brand==='rem'));LAB.always=new Set(cart.keys());go({s:'cart'});}
else if(start==='search') go({s:'gs',q:''});
else if(start==='cart'){demo();go({s:'cart'});}
else if(start==='map'){demo();go({s:'cart'});go({s:'map'});}
else if(start==='lab'){demo();LAB=LABS[0];go({s:'cart'});}
else if(/^clinic(-lab)?$/.test(start)){ // деталька клиники с анализом (Рэмси) или лаборатории (Инвитро)
  const fe='hormones-03', wk=WLABS.findIndex(w=>w.brand==='rem'); // контекст макетов 619:20514 — пролактин
  go({s:'an',q:''});go({s:'detail',id:fe});go(start==='clinic'?clView('w'+wk,fe):clView('kush',fe));} // поликлиники ОМС нет (решение 26.11)
else if(start==='orders') resetTo({s:'orders'});
else if(start==='inapp') setTimeout(openInapp,300);
else if(start==='where'){cur=null; go({s:'detail',id:(POP8.find(i=>/^Ферритин/.test(i.name))||POP8[0]).id}); requestAnimationFrame(()=>{const s=$('#s-detail'),w=$('#b-where'); if(s&&w) s.scrollTop=w.offsetTop-150;});}
else if(start==='geomap'){cur=null; const f=(POP8.find(i=>/^Ферритин/.test(i.name))||POP8[0]).id; go({s:'detail',id:f}); addCart(f); go({s:'map'});}
else if(start==='order'){resetTo({s:'orders'});go({s:'order',i:0});}
NOANIM=false;

/* =================== РЕЖИМ «СЦЕНАРИИ ДЛЯ ПОКАЗА» (по CJM 439:109448, стрелки 604:13254) =================== */
(function(){
  const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
  const ferr=()=>(POP8.find(i=>/^Ферритин/.test(i.name))||POP8[0]).id;
  function fresh(){clearTimeout(PAY_T);$('#loader').hidden=true;chgReset();VIT='std';$('#vit').value='std';HIST.length=0;cart.clear();LAB=null;ONE=null;ORDERS.length=0;ORDERS.push(ORD_DEMO);ORD_DEMO.st='wait';MO.tab='rec';MO.more={};PAID=null;PF=null;PATIENT=0;PAY.method='card';PAY.usePts=true;PAY.consent=true;PAY.brkOpen=true;MV.card=false;MV.sel=null;MV.searching=false;MV.place=null;MV.q='';MV.inited=false;BK=null;BK_OVR='auto';$('#bk-mode').value='auto';$('#dlg').hidden=true;closeSheet();}
  function nav(views){const was=NOANIM;NOANIM=true;stack.length=0;cur=null;views.forEach((v,k)=>go(v,k>0,false));NOANIM=was;}
  const demo4=()=>['Пролактин','Билирубин общий','Глюкоза','Ферритин'].forEach(n=>{const i=DATA.items.find(x=>x.name===n||x.name.startsWith(n));if(i)addCart(i.id)});
  const PRL='hormones-03';
  const remCart=n=>{['Пролактин','Билирубин общий'].slice(0,n||2).forEach(n=>{const i=DATA.items.find(x=>x.name===n||x.name.startsWith(n));if(i)addCart(i.id)});LAB=wlab(REM());LAB.always=new Set(cart.keys())};
  const bkOvr=v=>{BK_OVR=v;$('#bk-mode').value=v};
  const REM=()=>WLABS.findIndex(w=>w.brand==='rem'), INV=()=>WLABS.findIndex(w=>w.brand==='inv');
  const wW=k=>{const W=wlab(k);W.always=new Set([ferr()]);return W};
  const scrollTo=(sel,scr)=>setTimeout(()=>{const e=$(sel),s=$(scr);if(e&&s)s.scrollTop+=e.getBoundingClientRect().top-s.getBoundingClientRect().top-(scr==='#s-detail'?380:140)},60);
  const pay0=()=>{const t=cartTotals();const d=new Date();d.setDate(d.getDate()+14);PAID={lab:LAB,total:t.total-ptsOff(t.total),ids:t.ids.slice(),until:d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})};t.ids.forEach(id=>cart.delete(id));};
  const A={s:'an',q:''}, CART={s:'cart'};
  const S=[
   {id:'catalog',t:'Каталог: с главной до корзины',d:'Плитка на главной, каталог, добавление и плашка мини-корзины',steps:[
    {t:'Тап по плитке «Сдача анализов» на главной',ev:'scr:an',hl:'#s-home [data-act=allan]',pre:()=>{fresh();nav([{s:'home'}])}},
    {t:'Пролистать каталог',ev:'scroll-an',hint:'Прокрутите экран вниз',pre:()=>{fresh();nav([A])}},
    {t:'Добавить анализ из «Популярных»',ev:'add@s-an',hl:'#an-body [data-cart]',pre:()=>{fresh();nav([A]);scrollTo('#an-body [data-cart]','#s-an')}},
    {t:'Плашка мини-корзины: «Перейти в корзину»',ev:'scr:cart',hl:'#f-cart .gocart',pre:()=>{fresh();addCart(POP8[0].id);nav([A]);scrollTo('#an-body [data-cart]','#s-an')}}]},
   {id:'search',t:'Поиск по анализам',d:'Поиск без чипсов, добавление из выдачи, «Отмена» возвращает назад',steps:[
    {t:'Тап в поиск в каталоге',ev:'scr:cat',hl:'#s-an [data-act=catsearch]',pre:()=>{fresh();nav([A])}},
    {t:'Ввести запрос, например «ферритин»',ev:'q',hl:'#cq-wrap',pre:()=>{fresh();nav([A,{s:'cat',c:'all',q:''}]);setTimeout(()=>$('#cq').focus(),80)}},
    {t:'Добавить анализ в корзину из выдачи',ev:'add@s-cat',hl:'#cat-body [data-cart]',pre:()=>{fresh();nav([A,{s:'cat',c:'all',q:'ферр'}]);$('#cq').value='ферр';renderCat()}},
    {t:'Перейти в корзину',ev:'scr:cart',hl:'#f-cart .gocart',pre:()=>{fresh();addCart(ferr());nav([A,{s:'cat',c:'all',q:'ферр'}]);$('#cq').value='ферр';renderCat()}}]},
   {id:'detail',t:'Категория и деталька анализа',d:'Категорийные экраны, поп-ап допродажи, выбор филиала (вариант A)',steps:[
    {t:'Открыть категорию плиткой',ev:'scr:ctg',hl:'#an-body [data-cat]',pre:()=>{fresh();nav([A])}},
    {t:'Переключить категорию чипсой',ev:'chip',hl:'#ctg-chips .chip:not(.on)',pre:()=>{fresh();nav([A,{s:'ctg',c:'vitamins'}])}},
    {t:'Открыть детальку анализа',ev:'scr:detail',hl:'#ctg-body [data-open]',pre:()=>{fresh();nav([A,{s:'ctg',c:'vitamins'}])}},
    {t:'Добавить с детальки: поп-ап допродажи',ev:'upsell',hl:'#d-add',pre:()=>{fresh();nav([A,{s:'detail',id:ferr()}])}},
    {t:'«Где сдать»: «Сдать здесь» у филиала',ev:'here',hl:'#b-where [data-clinic-add].here',pre:()=>{fresh();addCart(ferr());nav([A,{s:'detail',id:ferr()}]);scrollTo('#b-where [data-clinic-add]','#s-detail')}},
    {t:'«Сдать здесь» у другого филиала: филиал меняется сразу, без вопроса',ev:'here',hl:'#b-where [data-clinic-add].here',pre:()=>{fresh();addCart(ferr());LAB=wW(1);nav([A,{s:'detail',id:ferr()}]);scrollTo('#b-where [data-clinic-add]','#s-detail')}},
    {t:'«В корзине» убирает анализ из корзины',ev:'wrm',hl:'#b-where [data-clinic-add].inc',pre:()=>{fresh();addCart(ferr());LAB=wW(1);nav([A,{s:'detail',id:ferr()}]);scrollTo('#b-where [data-clinic-add].inc','#s-detail')}}]},
   {id:'map',t:'Выбор клиники на карте',d:'Карта без поиска, пины с ценой, филиал без части анализов',steps:[
    {t:'Корзина: «Выбрать клинику»',ev:'scr:map',hl:'#cart-body [data-act=tomap]',pre:()=>{fresh();demo4();nav([CART])}},
    {t:'Приблизить карту',ev:'zoom',hl:'#s-map [data-act=zin]',pre:()=>{fresh();demo4();nav([CART,{s:'map'}])}},
    {t:'Тап по пину лаборатории',ev:'pin',hl:'#m-layer [data-mk]',pre:()=>{fresh();demo4();nav([CART,{s:'map'}]);setTimeout(()=>centerOn(LABS[0].x,LABS[0].y,0.9),120)}},
    {t:'Пин, где есть не все анализы',ev:'pin-partial',hl:'#m-layer .mk.p[data-mk]',hint:'Светлые пины: «N из M анализов»',pre:()=>{fresh();demo4();nav([CART,{s:'map'}]);setTimeout(()=>{const L=LABS.find(x=>!labFor(x,mapIds()).full);if(L)centerOn(L.x,L.y,0.9)},120)}},
    {t:'«Выбрать» филиал и вернуться в корзину',ev:'labpick',hl:'[data-act=mpick]',pre:()=>{fresh();demo4();nav([CART,{s:'map'}]);setTimeout(()=>selectLab(LABS[0].id),120)}}]},
   {id:'checkout',t:'Оформление и оплата',d:'Данные пациента, 500 баллов, согласие на результаты, успех',steps:[
    {t:'«Перейти к оформлению» из корзины',ev:'scr:pat',hl:'#f-page [data-act=checkout]',pre:()=>{fresh();demo4();LAB=LABS[0];nav([CART])}},
    {t:'«Продолжить» к оплате',ev:'scr:co',hl:'#f-page [data-act=patnext]',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);nav([CART,{s:'pat'}])}},
    {t:'Списать 500 баллов и оплатить',ev:'scr:res',hl:'#f-page [data-act=pay]',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);nav([CART,{s:'pat'},{s:'co'}])}},
    {t:'Согласие на результаты: «Даю согласие» или «Пропустить»',ev:'scr:ok',hl:'#f-page [data-act=resok]',pre:()=>{fresh();demo4();LAB=LABS[0];pay0();nav([{s:'res'}])}}]},
   {id:'clbook',t:'Классическая клиника: «Позвонить»',d:'Корзина в Рэмси: записаться можно только по телефону, после звонка — «Удалось записаться?» (855:51315)',steps:[
    {t:'Корзина с Рэмси: «Позвонить»',ev:'call',hl:'#f-page [data-act=call]',pre:()=>{fresh();bkOvr('call');remCart();nav([CART])}},
    {t:'«Удалось записаться?» — «Да» («Нет» и «Не дозвонились» оставляют в корзине)',ev:'call-yes',hl:'#sheet [data-act=call-yes],#f-page [data-act=call-yes]',pre:()=>{fresh();bkOvr('call');remCart();nav([CART]);callClinic(LAB)}},
    {t:'«Очистить корзину?» — «Да, очистить» или «Нет, оставить анализы»',ev:'call-ans',hl:'#sheet [data-act=call-clear],#dlg [data-act=call-clear],#f-page [data-act=call-clear]',pre:()=>{fresh();bkOvr('call');remCart();nav([CART]);callYes()}}]},
   {id:'clcb',t:'Классическая клиника: обратный звонок',d:'Заявка на запись — клиника перезванивает сама (855:54624)',steps:[
    {t:'Корзина с Рэмси: «Перейти к оформлению»',ev:'bk-callback',hl:'#f-page [data-act=checkout]',pre:()=>{fresh();bkOvr('callback');remCart();nav([CART])}},
    {t:'«Записаться» — заявка уходит в клинику',ev:'bk-sent',hl:'#bk-body [data-act=bk-send]',pre:()=>{fresh();bkOvr('callback');remCart();nav([CART]);bkStart(LAB,cartTotals().ids)}}]},
   {id:'clrtz',t:'Классическая клиника: онлайн-запись',d:'В корзине один анализ — запись по расписанию с выбором даты и времени (923:60723)',steps:[
    {t:'Корзина с одним анализом: «Перейти к оформлению»',ev:'bk-rtz',hl:'#f-page [data-act=checkout]',pre:()=>{fresh();remCart(1);nav([CART])}},
    {t:'Выбрать день и время',ev:'bk-time',hl:'#slot-body .ct',pre:()=>{fresh();remCart(1);nav([CART]);bkStart(LAB,cartTotals().ids)}},
    {t:'«Записаться»',ev:'bk-booked',hl:'#bkf-body [data-act=bk-book]',pre:()=>{fresh();remCart(1);nav([CART]);bkStart(LAB,cartTotals().ids);BK.time=slotsFor(bkDate())[0];go({s:'bkf'})}}]},
   {id:'clone',t:'Деталька: запись на 1 анализ в клинику',d:'«Записаться на 1 анализ» у классической клиники ведёт в онлайн-запись (923:62736)',steps:[
    {t:'«Записаться на 1 анализ» у Рэмси в «Где сдать»',ev:'bk-rtz',hl:'#one-rem',pre:()=>{fresh();nav([A,{s:'detail',id:PRL}]);setTimeout(()=>{const b=[...document.querySelectorAll('#b-where [data-act=one1]')].find(x=>{const c=x.closest('.wcard');return c&&/Рэмси/.test(c.textContent)});if(b){b.scrollIntoView({block:'center'});b.id='one-rem'}},200)}}]},
   {id:'clinic',t:'Деталька клиники и лаборатории',d:'Из «Где сдать» в карточку клиники: цены, корзина, отзывы, запись на 1 анализ',steps:[
    {t:'Тап по названию клиники в «Где сдать»',ev:'clinic-ctx',hl:'#b-where [data-wcl]:not([data-wcl=free])',pre:()=>{fresh();nav([A,{s:'detail',id:PRL}]);scrollTo('#b-where [data-wcl]','#s-detail')}},
    {t:'«Добавить в корзину» в нижней панели',ev:'cl-add',hl:'#f-clinic [data-cla=add]',pre:()=>{fresh();nav([A,{s:'detail',id:PRL},clView('w'+REM(),PRL)])}},
    {t:'Вкладка «Отзывы»: сначала про этот анализ',ev:'cltab:reviews',hl:'#cl-tabs [data-cltab=reviews]',pre:()=>{fresh();nav([A,{s:'detail',id:PRL},clView('w'+REM(),PRL)])}},
    {t:'Лаборатория: «Записаться» на 1 анализ',ev:'scr:pat',hl:'#cl-list [data-cla=one]',pre:()=>{fresh();nav([A,{s:'detail',id:PRL},clView('kush',PRL,'prices')])}},
]},
   {id:'orders',t:'Мои записи: заказ анализов',d:'Вкладка таббара, карточка заказа, детали, поддержка, «Записаться еще раз»',steps:[
    {t:'Таб «Мои записи»',ev:'tab:orders',hl:'#tabbar [data-tab=orders]',pre:()=>{fresh();nav([{s:'home'}])}},
    {t:'Раскрыть список анализов «Ещё 2 анализа»',ev:'mo-more',hl:'#mo-body [data-momore]',pre:()=>{fresh();nav([{s:'orders'}])}},
    {t:'Открыть детали заказа',ev:'mo-detail',hl:'#mo-body .mo-chev',pre:()=>{fresh();nav([{s:'orders'}])}},
    {t:'Сменить статус над телефоном, например «Часть результатов готова»',ev:'mo-st',hint:'Список «Статус заказа» над телефоном',pre:()=>{fresh();nav([{s:'orders'},{s:'order',i:0}])}},
    {t:'«Обратиться в поддержку»',ev:'mo-support',hl:'#mo-dbody [data-act=mo-support]',pre:()=>{fresh();nav([{s:'orders'},{s:'order',i:0}]);scrollTo('#mo-dbody [data-act=mo-support]','#s-order')}},
    {t:'«Записаться еще раз»: набор заказа в корзине',ev:'mo-repeat',hl:'#mo-dbody [data-morepeat]',pre:()=>{fresh();nav([{s:'orders'},{s:'order',i:0}]);scrollTo('#mo-dbody [data-morepeat]','#s-order')}}]},
   {id:'cxl',t:'Мои записи: отмена заказа',d:'Шторка «Отменить заказ?» с баллами, «Заказ отменен», статус «Отменяем заказ» (5406:84577)',steps:[
    {t:'В деталях заказа «Отменить запись»',ev:'mo-cancel-sheet',hl:'#mo-dbody [data-act=mo-cancel]',pre:()=>{fresh();nav([{s:'orders'},{s:'order',i:0}]);scrollTo('#mo-dbody [data-act=mo-cancel]','#s-order')}},
    {t:'«Отменить заказ» и «Хорошо»: статус «Отменяем заказ»',ev:'mo-cancel',hl:'#sheet button[data-act=mo-cxl-yes],#sheet button[data-act=mo-cxl-ok]',hint:'Вариант баллов — список «Баллы в заказе» над телефоном',pre:()=>{fresh();nav([{s:'orders'},{s:'order',i:0}]);moCancelSheet(ORDERS[0])}}]},
   {id:'vit',t:'Главная витрины: состояния',d:'Список «Витрина» над телефоном: только популярные, выборки по городу, в городе нет анализов',steps:[
    {t:'Над телефоном в списке «Витрина» выбрать «В городе нет анализов»',ev:'vit:nocity',hint:'Список «Витрина» над телефоном',pre:()=>{fresh();nav([A])}},
    {t:'«Выбрать другой город»',ev:'scr:an',hl:'#an-body [data-act=nc-city]',pre:()=>{fresh();VIT='nocity';$('#vit').value='nocity';nav([A])}}]},
   {id:'inapp',t:'Инапп «Анализы рядом с домом»',d:'После записи к врачу на главной всплывает шторка, «Выбрать анализы» ведёт в витрину (5798:101829)',steps:[
    {t:'Шторка на главной',ev:'inapp',pre:()=>{fresh();nav([{s:'home'}]);openInapp()}},
    {t:'«Выбрать анализы»',ev:'inapp-go',hl:'#sheet [data-act=ia-go]',pre:()=>{fresh();nav([{s:'home'}]);openInapp()}}]},
   {id:'fail',t:'Платёж не прошёл',d:'Ошибка оплаты и повторная попытка, платёж в обработке',steps:[
    {t:'Над телефоном в списке «Оплата» выбрать «Платёж не прошёл»',ev:'paymode:fail',hint:'Список «Оплата» над телефоном',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);nav([CART,{s:'pat'},{s:'co'}])}},
    {t:'Оплатить',ev:'scr:fail',hl:'#f-page [data-act=pay]',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);CHG.pay='fail';$('#paychg').value='fail';nav([CART,{s:'pat'},{s:'co'}])}},
    {t:'«Попробовать ещё раз»',ev:'scr:co',hl:'#f-page [data-act=retry]',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);CHG.pay='fail';$('#paychg').value='fail';nav([CART,{s:'pat'},{s:'co'},{s:'fail'}])}},
    {t:'«Платёж в обработке»: выбрать в списке «Оплата» и оплатить',ev:'scr:wait',hl:'#f-page [data-act=pay]',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);CHG.pay='wait';$('#paychg').value='wait';nav([CART,{s:'pat'},{s:'co'}])}}]},
   {id:'chg',t:'Что изменилось',d:'Корзина: плашка при открытии и шторка по кнопке; оплата: новая цена без возврата в корзину',steps:[
    {t:'Открыть корзину: сверху плашка «В корзине произошли изменения»',ev:'scr:cart',hl:'#f-cart .gocart',pre:()=>{fresh();demo4();CHG.cart='city';$('#cchg').value='city';LAB=LABS[0];nav([A])}},
    {t:'«Перейти к оформлению»: шторка с изменениями',ev:'chg-sheet',hl:'#f-page [data-act=checkout]',pre:()=>{fresh();demo4();CHG.cart='city';$('#cchg').value='city';LAB=LABS[0];nav([CART])}},
    {t:'«Понятно»',ev:'chg-ok',hl:'#sheet [data-act=chg-ok]',pre:()=>{fresh();demo4();CHG.cart='city';$('#cchg').value='city';LAB=LABS[0];nav([CART]);chgCartSheet()}},
    {t:'Оплата: «Оплатить» — шторка «Детали вашей записи изменились»',ev:'chg-pay',hl:'#f-page [data-act=pay]',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);CHG.pay='price';$('#paychg').value='price';nav([CART,{s:'pat'},{s:'co'}])}},
    {t:'«Обновить»: экран оплаты перерисован с актуальными данными',ev:'chg-pay-ok',hl:'#sheet [data-act=chg-pay-ok]',pre:()=>{fresh();demo4();LAB=LABS[0];PATIENT=0;patFill(0);CHG.pay='price';$('#paychg').value='price';nav([CART,{s:'pat'},{s:'co'}]);chgPaySheet()}}]}
  ];
  let st={}; try{st=JSON.parse(LS('vitrina-sc')||'{}')||{}}catch(e){st={}}
  S.forEach(s=>{if(!Array.isArray(st[s.id])||st[s.id].length!==s.steps.length)st[s.id]=s.steps.map(()=>false)});
  let active=LS('vitrina-sc-active')||null; if(!S.some(s=>s.id===active))active=null;
  let mode=LS('vitrina-mode')==='sc'?'sc':'free';
  const save=()=>{LS('vitrina-sc',JSON.stringify(st));LS('vitrina-sc-active',active||'')};
  const P=$('#scp'), body=$('#scp-body');
  const nextIdx=s=>{const a=st[s.id];let k=a.lastIndexOf(true)+1;if(k>=a.length)k=a.indexOf(false);return k};
  const CK='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.2 2.9 2.9 6.1-6.3"/></svg>';
  const GO='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  function draw(){
    body.innerHTML=S.map((s,si)=>{const a=st[s.id],n=a.filter(Boolean).length,on=s.id===active,nx=on?nextIdx(s):-1;
      return `<section class="scc${on?' on':''}${n===a.length?' done':''}">
        <button class="sch" data-sc-open="${s.id}" aria-expanded="${on}"><span class="scn">${si+1}</span><span class="sct"><b>${s.t}</b><span>${s.d}</span></span><span class="scq">${n}/${a.length}</span></button>
        ${on?`<ol class="scs">${s.steps.map((p,k)=>`<li class="${a[k]?'ok':''}${k===nx?' nx':''}"><button class="scb" data-sc-ck="${k}" role="checkbox" aria-checked="${a[k]}" aria-label="Шаг ${k+1} пройден">${CK}</button><button class="scl" data-sc-go="${k}"><span>${p.t}${k===nx&&p.hint?`<i>${p.hint}</i>`:''}</span>${GO}</button></li>`).join('')}</ol>
        <div class="scf">${n===a.length?`<span class="scok">${CK}Сценарий пройден</span>`:''}<button data-sc-go="0" class="scbtn">${n?'Пройти заново':'Начать'}</button>${n===a.length&&S[si+1]?`<button class="scbtn pri" data-sc-open="${S[si+1].id}" data-sc-start="1">Следующий сценарий</button>`:''}</div>`:''}
      </section>`}).join('');
  }
  function hl(){
    $$('.sc-hl').forEach(e=>e.classList.remove('sc-hl'));
    if(mode!=='sc'||!active) return;
    const s=S.find(x=>x.id===active), k=nextIdx(s); if(k<0) return; const p=s.steps[k];
    if(!$('#dlg').hidden){const b=$('#dlg [data-dlg="0"]'); if(b) b.classList.add('sc-hl'); return}
    if(!p.hl) return;
    if(!$('#dim').hidden&&!$('#sheet').contains($(p.hl))) return;
    const R=$('#ph').getBoundingClientRect(), vis=x=>{const r=x.getBoundingClientRect();return r.width&&r.top>=R.top+90&&r.bottom<=R.bottom-60&&r.left>=R.left+4&&r.right<=R.right-4};
    const all=[...document.querySelectorAll(p.hl)].filter(x=>x.offsetParent&&$('#ph').contains(x)); const e=all.find(vis)||all[0]; if(e) e.classList.add('sc-hl');
  }
  function jump(k){
    const s=S.find(x=>x.id===active); if(!s) return;
    st[s.id]=st[s.id].map((v,i)=>i<k); save();
    muted=true; try{s.steps[k].pre()}finally{setTimeout(()=>{muted=false},250)} draw(); setTimeout(hl,150);
    if(matchMedia('(max-width:440px)').matches){P.classList.add('min');$('#scp-tg').setAttribute('aria-expanded','false')}
  }
  let muted=false;
  SC.ev=name=>{
    if(muted||mode!=='sc'||!active) return;
    const s=S.find(x=>x.id===active), a=st[s.id]; const from=Math.max(0,a.lastIndexOf(true)+1);
    let hit=-1; for(let k=from;k<a.length;k++) if(s.steps[k].ev===name){hit=k;break}
    if(hit<0){ const n=nextIdx(s); if(n>=0&&s.steps[n].ev===name) hit=n; }
    if(hit<0) return; a[hit]=true; save(); draw(); setTimeout(hl,60);
  };
  function setMode(m){
    mode=m; LS('vitrina-mode',m);
    $$('[data-mode-set]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modeSet===m)));
    P.hidden=m!=='sc'; document.body.classList.toggle('scmode',m==='sc'); draw(); hl();
  }
  $$('[data-mode-set]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.modeSet)));
  $('#scp-tg').addEventListener('click',()=>{const o=P.classList.toggle('min');$('#scp-tg').setAttribute('aria-expanded',String(!o))});
  $('#scp-reset').addEventListener('click',()=>{S.forEach(s=>st[s.id]=s.steps.map(()=>false));save();draw();hl()});
  body.addEventListener('click',e=>{
    const o=e.target.closest('[data-sc-open]'),c=e.target.closest('[data-sc-ck]'),g=e.target.closest('[data-sc-go]');
    if(o){const id=o.dataset.scOpen; if(o.dataset.scStart){active=id;save();jump(0);return} active=active===id?null:id; save(); draw(); hl(); return}
    if(c){const s=S.find(x=>x.id===active),k=+c.dataset.scCk; st[s.id][k]=!st[s.id][k]; save(); draw(); hl(); return}
    if(g){jump(+g.dataset.scGo); return}
  });
  $('#s-an').addEventListener('scroll',e=>{if(e.target.scrollTop>280)SC.ev('scroll-an')},{passive:true});
  document.addEventListener('click',()=>setTimeout(hl,80),true);
  setInterval(()=>{if(mode==='sc'&&active&&!document.querySelector('.sc-hl'))hl()},400);
  setMode(mode);
})();
})();


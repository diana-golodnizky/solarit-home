/* While the site is still being designed: a page left open, or kept by the browser, fetches the newest version by itself
   when someone comes back to it. It never reloads while a form has something in it, or a menu or photograph is open.
   The marks (?v=) are added when the site is published, so on a local copy this does nothing. Remove at launch. */
(()=>{
 'use strict';
 const mark=html=>(html.match(/unify\.css\?v=([0-9a-f]+)/)||[])[1],mine=mark(document.head.innerHTML);
 if(!mine)return;
 let last=Date.now();
 const busy=()=>document.querySelector('dialog[open]')||[...document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=hidden]),textarea')].some(field=>field.value);
 async function look(soon){
  if(document.visibilityState!=='visible'||(!soon&&Date.now()-last<20000))return;
  last=Date.now();
  try{
   const page=await fetch(location.pathname,{cache:'no-store'}),now=page.ok&&mark(await page.text());
   if(!now||now===mine||busy())return;
   if(sessionStorage.getItem('solarit-fresh')===now)return; // tried once already
   sessionStorage.setItem('solarit-fresh',now);location.reload();
  }catch{}
 }
 addEventListener('load',()=>setTimeout(look,1500,true));
 addEventListener('pageshow',event=>event.persisted&&look(true));
 addEventListener('focus',()=>look());document.addEventListener('visibilitychange',()=>look());
})();

/* Native modal semantics with Flexis-style reversible vertical reveal. */
(() => {
  const menu=document.querySelector('#site-menu');
  const trigger=document.querySelector('.site-header .menu-button');
  const closeButton=menu.querySelector('[data-close-menu]');
  const surface=menu.querySelector('.menu-surface');
  const header=document.querySelector('.site-header');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let closing=false, timer, destination=null, frame;
  function finishClose(){ clearTimeout(timer); if(menu.open)menu.close(); }
  function closeMenu(target=null){
    if(!menu.open||closing)return;
    destination=target;closing=true;cancelAnimationFrame(frame);
    menu.classList.remove('is-open');
    if(reduced.matches)finishClose();else timer=setTimeout(finishClose,650);
  }
  function openMenu(){
    const wasOpen=menu.open;
    clearTimeout(timer);cancelAnimationFrame(frame);closing=false;destination=null;
    if(!wasOpen){menu.showModal();surface.scrollTop=0;}
    document.documentElement.classList.add('menu-is-open');trigger.setAttribute('aria-expanded','true');
    closeButton.focus({preventScroll:true});
    // Commit the translated starting state before revealing the panel.
    surface.getBoundingClientRect();
    frame=requestAnimationFrame(()=>menu.classList.add('is-open'));
  }
  trigger.addEventListener('click',openMenu);
  // A second click can reverse an in-flight close without jumping to an endpoint.
  closeButton.addEventListener('click',()=>closing?openMenu():closeMenu());
  menu.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
  menu.addEventListener('click',e=>{if(e.target===menu)closeMenu();});
  surface.addEventListener('transitionend',e=>{if(closing&&e.target===surface&&e.propertyName==='transform')finishClose();});
  menu.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    const target=document.querySelector(link.getAttribute('href'));
    if(target){e.preventDefault();closeMenu(target);}
  }));
  menu.addEventListener('close',()=>{
    clearTimeout(timer);cancelAnimationFrame(frame);menu.classList.remove('is-open');
    document.documentElement.classList.remove('menu-is-open');trigger.setAttribute('aria-expanded','false');closing=false;
    const target=destination;destination=null;
    if(target){
      const hash='#'+target.id;
      if(location.hash!==hash)history.pushState(null,'',hash);
      const heading=target.querySelector('h1,h2')||target;heading.tabIndex=-1;heading.focus({preventScroll:true});
      if(target.id==='top')window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      else target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
    }else trigger.focus({preventScroll:true});
  });
  const updateHeader=()=>header.classList.toggle('is-scrolled',window.scrollY>24);
  addEventListener('scroll',updateHeader,{passive:true});updateHeader();
})();

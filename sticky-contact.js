(() => {
  const rail=document.querySelector('.sticky-contact');if(!rail)return;
  const whatsapp=rail.querySelector('[data-sticky-whatsapp]');
  const url=window.SOLARIT_SITE_CONFIG?.whatsappUrl;
  if(url&&/^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//.test(url)){
    whatsapp.href=url;whatsapp.target='_blank';whatsapp.rel='noopener noreferrer';
    whatsapp.removeAttribute('aria-disabled');whatsapp.removeAttribute('tabindex');
    whatsapp.setAttribute('aria-label','שליחת הודעה בוואטסאפ');
    whatsapp.querySelector('.sticky-contact-label').textContent='וואטסאפ';
  }
  // The form is already a contact destination. Free the mobile viewport while
  // it is visible, including before the keyboard opens.
  const visibleForms=new Set();
  const syncFormVisibility=()=>rail.classList.toggle('is-near-form',[...visibleForms].some(form=>{
    const opening=form.closest('.hero-bottom');
    return !opening||(!opening.inert&&Number(getComputedStyle(opening).opacity)>.5);
  }));
  if('IntersectionObserver'in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)entry.isIntersecting?visibleForms.add(entry.target):visibleForms.delete(entry.target);
      syncFormVisibility();
    });
    // Keep the lower links unobstructed even after the newsletter has scrolled out.
    document.querySelectorAll('.callback,.contact,.newsletter,.footer-clean').forEach(form=>observer.observe(form));
  }
  // Keep the mobile rail above both the scroll cue and experience figures.
  const figures=document.querySelector('.hero-bottom');
  const cue=document.querySelector('.hero-scroll-cue');
  let frame=0;
  function positionRail(){
    frame=0;
    syncFormVisibility();
    let bottom=12;
    if(innerWidth<=1100)for(const target of [figures,cue]){
      if(!target||getComputedStyle(target).visibility==='hidden'||+getComputedStyle(target).opacity<.1)continue;
      const rect=target.getBoundingClientRect();
      if(rect.top>innerHeight*.4&&rect.top<innerHeight&&rect.height>0)bottom=Math.max(bottom,innerHeight-rect.top+12);
    }
    rail.style.setProperty('--contact-bottom',`${bottom}px`);
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(positionRail);};
  // The hero eases past the last scroll event. Release the space reserved for
  // its form once it fades out, even after a single fast swipe to the caption.
  if(figures){
    let inactive=figures.inert;
    new MutationObserver(()=>{
      if(inactive===figures.inert)return;
      inactive=figures.inert;schedule();
    }).observe(figures,{attributeFilter:['inert']});
  }
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
  if('ResizeObserver'in window&&figures){
    const observer=new ResizeObserver(schedule);observer.observe(figures);
    const hero=figures.closest('.hero');if(hero)observer.observe(hero);
  }
  document.fonts?.ready.then(schedule);
  positionRail();
  rail.querySelector('[data-sticky-quick]').addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
    const target=document.querySelector('#quick-contact');if(!target)return;
    event.preventDefault();
    const journey=target.closest('.hero-journey');
    if(journey){
      // An inner sticky target can be faded out at the end of the scene.
      // Return to the opening, then focus after the hero has made it interactive.
      window.scrollTo({top:journey.getBoundingClientRect().top+scrollY,behavior:'instant'});
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const heading=target.querySelector('h2');heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
      }));
      return;
    }
    const heading=target.querySelector('h2');heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
    target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});
  });
})();

(() => {
  const section=document.querySelector('.services-convictions');if(!section)return;
  if(!('IntersectionObserver' in window))return;
  // The reference reveals each image at 65% visibility; hover takes precedence.
  const cards=new IntersectionObserver(entries=>{
    entries.forEach(e=>e.target.toggleAttribute('data-show',e.isIntersecting));
  },{threshold:.65});
  section.querySelectorAll('.conviction-card').forEach(card=>cards.observe(card));
  // Heading entrance is coordinated with the rest of the page by content-entrance.js.
})();

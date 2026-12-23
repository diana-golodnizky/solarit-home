/* Interactions for the December Figma homepage. No dependencies on retired layouts. */
(() => {
  'use strict';

  if('IntersectionObserver' in window){
    const lightObserver=new IntersectionObserver(entries=>{
      for(const entry of entries)entry.target.classList.toggle('in-view',entry.isIntersecting);
    });
    document.querySelectorAll('.contact-sunlight,.sun-watermark').forEach(el=>lightObserver.observe(el));
  }

  document.querySelectorAll('.faq-item').forEach(item=>item.addEventListener('toggle',()=>{if(item.open)document.querySelectorAll('.faq-item').forEach(other=>{if(other!==item)other.open=false;});}));

  const form=document.querySelector('.contact-form'),tabs=[...document.querySelectorAll('[data-contact-audience]')],panel=document.querySelector('#audience-panel');
  const extra=document.querySelector('#audience-extra');
  const profiles={
    private:{inquiry:'repair',fields:[['system_type','באיזו מערכת מדובר?','select',['דוד שמש','דוד חשמל','קולט שמש','לא בטוחים']]]},
    project:{inquiry:'project',fields:[['company','שם החברה או הפרויקט','text'],['project_stage','באיזה שלב הפרויקט?','select',['תכנון','בבנייה','לקראת התקנה','שיפוץ או שדרוג']]]},
    committee:{inquiry:'shared',fields:[['building_address','כתובת הבניין','text'],['apartment_count','מספר הדירות בבניין','number']]},
    professional:{inquiry:'wholesale',fields:[['trade_products','אילו מוצרים דרושים לכם?','select',['דודי שמש','דודי חשמל','קולטים','מערכות משולבות','כמה סוגי מוצרים']],['trade_quantity','כמות משוערת','number']]},
    business:{inquiry:'project',fields:[['company','שם העסק או המוסד','text'],['business_type','סוג המבנה','select',['עסק','מוסד ציבורי או חינוכי','מלון או מתחם אירוח','מבנה תעשייה','אחר']]]}
  };
  const inquirySummary=form.querySelector('.inquiry-summary');
  const service=form.elements.requested_service;
  function syncInquiry(){
    form.elements.inquiry.value=service.value;
    inquirySummary.textContent='סוג הפנייה שנבחר - '+service.selectedOptions[0].textContent;
  }
  const values=new Map();let activeAudience='private';
  function selectAudience(key,inquiry){if(!profiles[key])return;extra.querySelectorAll('input,select').forEach(el=>values.set(activeAudience+':'+el.name,el.value));activeAudience=key;tabs.forEach(t=>{const selected=t.dataset.contactAudience===key;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;});panel.setAttribute('aria-labelledby','tab-'+key);form.elements.customer.value=key;service.value=inquiry||profiles[key].inquiry;syncInquiry();extra.replaceChildren();
    for(const [name,label,type,options] of profiles[key].fields){const wrapper=document.createElement('label');wrapper.className='form-field';wrapper.append(document.createTextNode(label));const control=document.createElement(type==='select'?'select':'input');control.name=name;if(type==='select'){control.add(new Option('בחרו אפשרות',''));options.forEach(o=>control.add(new Option(o,o)));}else{control.type=type;if(type==='number'){control.min='1';control.max='10000';}else control.maxLength=200;}control.value=values.get(key+':'+name)||'';const error=document.createElement('span');
      error.className='field-error';error.setAttribute('aria-live','polite');
      wrapper.append(control,error);extra.append(wrapper);}
  }
  tabs.forEach((t,i)=>{t.addEventListener('click',()=>selectAudience(t.dataset.contactAudience));t.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?1:-1)+tabs.length)%tabs.length;selectAudience(tabs[n].dataset.contactAudience);tabs[n].focus();});});
  selectAudience('private');service.addEventListener('change',syncInquiry);
  document.querySelectorAll('a[data-audience]').forEach(a=>a.addEventListener('click',()=>selectAudience(a.dataset.audience,a.dataset.inquiry)));

  function checkField(el){
    if(el.disabled||el.type==='hidden')return '';
    if(el.required&&!el.value.trim()){
      return {name:'הזינו שם מלא.',phone:'הזינו מספר טלפון לחזרה.',city:'הזינו את שם היישוב.'}[el.name]||'מלאו את השדה.';
    }
    if(el.name==='phone'&&!/^(?:0\d{8,9}|\+972\d{8,9})$/.test(el.value.replace(/[\s().-]/g,'')))return 'בדקו את מספר הטלפון והוסיפו קידומת אם היא חסרה.';
    if(!el.validity.valid){
      if(el.type==='email')return 'בדקו שכתובת הדוא״ל מלאה, כולל הסימן @.';
      if(el.name==='apartment_count')return 'הזינו מספר שלם בין 1 ל-10,000.';
      return 'בדקו את הערך בשדה.';
    }
    return '';
  }
  function setError(el,message){el.toggleAttribute('aria-invalid',!!message);if(!message)el.removeAttribute('aria-invalid');else el.setAttribute('aria-invalid','true');const notice=(el.closest('.form-field')||el.parentElement).querySelector('.field-error');if(notice){notice.textContent=message;if(!notice.id)notice.id='error-'+el.form.dataset.leadForm+'-'+el.name;if(message)el.setAttribute('aria-describedby',notice.id);else el.removeAttribute('aria-describedby');}}
  document.querySelectorAll('[data-lead-form]').forEach(lead=>{
    const status=lead.querySelector('.form-status'),submit=lead.querySelector('[type=submit]');let sending=false;
    lead.addEventListener('input',e=>{if(e.target.matches('input,textarea,select')&&e.target.hasAttribute('aria-invalid'))setError(e.target,checkField(e.target));});
    lead.addEventListener('submit',async e=>{e.preventDefault();if(sending)return;let first;for(const el of lead.querySelectorAll('input,textarea,select')){const message=checkField(el);setError(el,message);if(message&&!first)first=el;}if(first){const details=first.closest('details');if(details)details.open=true;status.textContent=checkField(first);first.focus();return;}
      const config=window.SOLARIT_SITE_CONFIG||{};const endpoint=lead.dataset.endpoint||config[lead.dataset.leadForm+'Endpoint'];
      if(!endpoint){status.textContent='הטופס אינו זמין כרגע. הפנייה לא נשלחה. אפשר להתקשר למספר \u2066*2486\u2069.';return;}
      const payload=Object.fromEntries(new FormData(lead));const originalLabel=submit.querySelector('span').textContent;sending=true;submit.disabled=true;submit.setAttribute('aria-busy','true');submit.querySelector('span').textContent='שולחים את הפנייה…';status.textContent='שולחים את הפנייה…';
      try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,form:lead.dataset.leadForm}),signal:AbortSignal.timeout(15000)});if(!response.ok||(await response.json()).received!==true)throw Error();status.textContent='תודה, קיבלנו את הפנייה. נחזור אליכם בטלפון.';}catch{status.textContent='הפנייה לא נשלחה. נסו שוב או התקשרו אלינו למספר \u2066*2486\u2069.';}finally{sending=false;submit.disabled=false;submit.removeAttribute('aria-busy');submit.querySelector('span').textContent=originalLabel;}
    });
  });
  const newsletter=document.querySelector('[data-newsletter]');let subscribing=false;
  newsletter.addEventListener('submit',async e=>{e.preventDefault();if(subscribing)return;const status=newsletter.querySelector('.form-status');const email=newsletter.elements.email;
    if(!email.validity.valid){status.textContent=checkField(email);email.focus();return;}
    if(!newsletter.reportValidity())return;const endpoint=window.SOLARIT_SITE_CONFIG?.newsletterEndpoint;if(!endpoint){status.textContent='ההרשמה אינה זמינה כרגע. אפשר ליצור קשר עם סולרית לקבלת עדכונים.';return;}subscribing=true;const button=newsletter.querySelector('[type=submit]');button.disabled=true;status.textContent='שולחים את בקשת ההרשמה…';try{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:newsletter.elements.email.value,consent:true,form:'newsletter'}),signal:AbortSignal.timeout(15000)});if(!r.ok||(await r.json()).received!==true)throw Error();status.textContent='תודה, קיבלנו את בקשת ההרשמה.';}catch{status.textContent='ההרשמה לא נשלחה. נסו שוב.';}finally{subscribing=false;button.disabled=false;}});
  document.querySelectorAll('[data-legal]').forEach(el=>{const url=window.SOLARIT_SITE_CONFIG?.legal?.[el.dataset.legal];if(url&&/^https?:\/\//.test(url)){const a=document.createElement('a');a.href=url;const label=document.createElement('bdi');label.className='footer-hover-label';label.textContent=el.textContent;a.append(label);el.replaceWith(a);}});
})();

(() => {
  'use strict';
  const form = document.getElementById('whitelistForm');
  if (!form) return;
  const grid = form.querySelector('.form-grid');
  const check = form.querySelector('.form-check');
  const submit = form.querySelector('[type=submit]');
  const msg = document.getElementById('formMessage');
  const success = document.getElementById('whitelistSuccess');
  const names = ['Dane gracza', 'Tożsamość', 'Historia', 'RolePlay', 'Podsumowanie'];
  const groups = [
    [['minecraft','Nick Minecraft'],['discord','Discord']],
    [['profession','Profesja postaci'],['character','Imię postaci'],['origin','Pochodzenie postaci'],['personality','Osobowość postaci']],
    [['story','Historia postaci (w tym rasa)']],
    [['experience','Doświadczenie w RP'],['motivation','Próba charakteru'],['roleplay','Twój pomysł na RP'],['rpRules','Czym jest metagaming i jak go unikać?'],['violation','Co zrobisz, gdy ktoś łamie regulamin?'],['why','Dlaczego chcesz dołączyć na MauveSMP II?']]
  ];
  const fields = Object.fromEntries(groups.flat().map(([key]) => [key, form.elements.namedItem(key)]));
  if (Object.values(fields).some(field => !field)) return;
  const labelNodes = Object.fromEntries(Object.entries(fields).map(([key,field]) => [key,field.closest('label')]));
  if (Object.values(labelNodes).some(label => !label)) return;
  form.noValidate = true;
  const make = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value !== undefined) el.textContent = value;
    return el;
  };
  const button = (cls, label) => {const el = make('button',cls,label);el.type='button';return el;};
  const progress = make('div','wl-progress');
  names.forEach((name,i) => progress.append(make('span','', (i+1)+'. '+name)));
  grid.before(progress);
  const steps = names.map((name,i) => {
    const section = make('section','wl-step');
    const heading = make('h2','wl-step-title',name);
    section.append(heading);
    if (i < groups.length) {
      const container = make('div','form-grid');
      groups[i].forEach(([key]) => container.append(labelNodes[key]));
      section.append(container);
    }
    grid.before(section);
    return section;
  });
  grid.remove();
  const review = make('div','wl-review');
  steps[4].append(review,check);
  const controls = make('div','wl-controls');
  const back = button('','← Wstecz'), next = button('','Dalej →');
  controls.append(back,next);
  submit.before(controls);
  let current = 0;
  function renderReview() {
    review.replaceChildren();
    groups.forEach((group,i) => {
      const section = make('section','wl-review-group');
      const header = make('div','wl-review-header');
      const edit = button('wl-review-edit','Edytuj');
      edit.setAttribute('aria-label','Edytuj: '+names[i]);
      edit.onclick = () => {if (!submit.disabled) show(i);};
      header.append(make('h3','',names[i]),edit);
      const cards = make('div','wl-review-grid');
      group.forEach(([key,title]) => {
        const field=fields[key], full=field.tagName==='TEXTAREA';
        const card=make('div','wl-review-card'+(full?' wl-wide':''));
        const answer=make('p','wl-review-answer',field.value || '—');
        card.append(make('span','wl-review-label',title),answer);
        if (full && (field.value.length>650 || field.value.split('\n').length>10)) {
          answer.classList.add('wl-scroll');
          answer.tabIndex=0;
          answer.setAttribute('aria-label',title+' – przewijana odpowiedź');
          const expand=button('wl-review-expand','Rozwiń całość');
          expand.setAttribute('aria-expanded','false');
          expand.onclick=()=>{
            const collapsed=answer.classList.toggle('wl-scroll');
            expand.textContent=collapsed?'Rozwiń całość':'Zwiń odpowiedź';
            expand.setAttribute('aria-expanded',String(!collapsed));
            answer.tabIndex=collapsed?0:-1;
          };
          card.append(expand);
        }
        cards.append(card);
      });
      section.append(header,cards);
      review.append(section);
    });
  }
  function show(i,scroll=true) {
    current=i;
    steps.forEach((s,j)=>s.hidden=i!==j);
    [...progress.children].forEach((el,j)=>{
      el.classList.toggle('active',j<=i);
      if(j===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
    });
    back.hidden=i===0;next.hidden=i===4;submit.hidden=i!==4;
    msg.textContent='';
    if(i===4)renderReview();
    if(scroll)form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  }
  function issue(i) {
    for(const [key,title] of groups[i] || []) {
      const f=fields[key];
      if(!f.value.trim())return {field:f,message:key==='profession'?'Wybierz profesję.':title+': uzupełnij pole.'};
      if(!f.validity.valid)return {field:f,message:title+': '+f.validationMessage};
    }
    if(i===4&&!check.querySelector('input').checked)return {field:check.querySelector('input'),message:'Zaakceptuj Prawo Krainy.'};
    return null;
  }
  function displayIssue(problem) {
    msg.textContent='✦ '+problem.message;
    const target=problem.field.type==='hidden'?document.getElementById('professionSelect'):problem.field;
    target.classList.add('wl-invalid');
    (target===problem.field?target:target.querySelector('button'))?.focus({preventScroll:true});
    target.scrollIntoView({block:'center',behavior:'smooth'});
  }
  form.addEventListener('input',e=>{e.target.classList?.remove('wl-invalid');});
  document.getElementById('professionSelect')?.addEventListener('click',()=>document.getElementById('professionSelect').classList.remove('wl-invalid'));
  next.onclick=()=>{const p=issue(current);if(p)displayIssue(p);else show(current+1);};
  back.onclick=()=>{if(!submit.disabled)show(current-1);};
  form.addEventListener('submit',e=>{
    if(current!==4){e.preventDefault();e.stopImmediatePropagation();next.click();return;}
    if(submit.disabled){e.preventDefault();e.stopImmediatePropagation();return;}
    for(let i=0;i<steps.length;i++){
      const p=issue(i);
      if(p){e.preventDefault();e.stopImmediatePropagation();if(i!==current)show(i);displayIssue(p);return;}
    }
    // Existing script.js submits the complete FormData to Supabase.
  },true);
  new MutationObserver(()=>{
    if(!success.hidden){
      steps.forEach(s=>s.hidden=true);
      controls.hidden=true;progress.hidden=true;submit.hidden=true;
      success.scrollIntoView({behavior:'smooth',block:'center'});
    }
  }).observe(success,{attributes:true,attributeFilter:['hidden']});
  show(0,false);
})();

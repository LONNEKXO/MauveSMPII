const nav = document.querySelector('.nav-wrap'), menuBtn = document.getElementById('menuBtn'), navLinks = document.getElementById('navLinks'), toast = document.getElementById('toast');
window.addEventListener('scroll', () => nav?.classList.toggle('scrolled', scrollY > 30));
if (menuBtn && navLinks) menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => navLinks?.classList.remove('open')));

document.querySelectorAll('.copy-ip').forEach(btn => btn.addEventListener('click', async () => { const ip = btn.dataset.ip; try { await navigator.clipboard.writeText(ip) } catch { const t = document.createElement('textarea'); t.value = ip; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove() } if (toast) { toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200) } }));

document.querySelectorAll('.faq-item button').forEach(btn => btn.addEventListener('click', () => { const item = btn.parentElement; document.querySelectorAll('.faq-item').forEach(x => x !== item && x.classList.remove('active')); item.classList.toggle('active') }));

const observer = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible') }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

const statObserver = new IntersectionObserver(entries => entries.forEach(e => { if (!e.isIntersecting || e.target.dataset.done) return; e.target.dataset.done = '1'; const target = +e.target.dataset.count, start = performance.now(), duration = 1300; function tick(now) { const p = Math.min((now - start) / duration, 1), v = Math.floor(target * (1 - Math.pow(1 - p, 3))); e.target.textContent = v.toLocaleString('pl-PL'); if (p < 1) requestAnimationFrame(tick) } requestAnimationFrame(tick) }), { threshold: .5 });
document.querySelectorAll('[data-count]').forEach(el => statObserver.observe(el));

const particles = document.getElementById('particles'); if (particles) for (let i = 0; i < 35; i++) { const p = document.createElement('i'); p.className = 'particle'; p.style.left = Math.random() * 100 + '%'; p.style.top = (30 + Math.random() * 70) + '%'; p.style.animationDuration = (5 + Math.random() * 8) + 's'; p.style.animationDelay = (-Math.random() * 8) + 's'; particles.appendChild(p) }

const glow = document.getElementById('cursorGlow'); if (glow) window.addEventListener('mousemove', e => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px' });

// MauveSMP II cinematic intro
window.addEventListener('load', () => { const intro = document.getElementById('intro'); setTimeout(() => intro?.classList.add('hide'), 1900) });
// Subtle parallax for the magical sigil
const sigil = document.querySelector('.magic-circle'); window.addEventListener('mousemove', e => { if (!sigil || innerWidth < 900) return; const x = (e.clientX / innerWidth - .5) * 10, y = (e.clientY / innerHeight - .5) * 10; sigil.style.transform = `translate(${x}px,${y}px) rotateX(${-y / 3}deg) rotateY(${x / 3}deg)` });

// Whitelist Supabase — numer i jednorazowy kod dostępu.
const WHITELIST_ENDPOINT = 'https://mhfxmsdfbxlwzdrruhsx.supabase.co/functions/v1/whitelist-service';
const WHITELIST_KEY = 'sb_publishable_Qwp-roJHN7XOu3gZFEHXMg_iNxm5rqr';
async function whitelistRequest(payload) {
  const res = await fetch(WHITELIST_ENDPOINT, {method:'POST',headers:{'Content-Type':'application/json',apikey:WHITELIST_KEY},body:JSON.stringify(payload)});
  const data = await res.json().catch(()=>({}));
  if (!res.ok || !data.success) throw new Error(data.error || 'Błąd połączenia z serwerem.');
  return data;
}
function whitelistPayload(form) {
  const d = Object.fromEntries(new FormData(form).entries());
  return {minecraft_nick:d.minecraft.trim(),discord_name:d.discord.trim(),rp_experience:d.experience,motivation:`Dlaczego MauveSMP II: ${d.why}\nPomysł na RP: ${d.roleplay}\nPróba charakteru: ${d.motivation}`,rp_rules_answer:d.rpRules,rule_violation_answer:d.violation,rules_accepted:!!form.querySelector('input[type="checkbox"]:checked'),character_name:d.character,profession:d.profession,origin:d.origin,backstory:d.story,personality:d.personality};
}
const whitelistForm = document.getElementById('whitelistForm');
let wlGateOpen = null, wlSubmitted = false, wlSending = false;
async function refreshPublicWhitelist() {
 const label = document.getElementById('wlPublicStatus');
 if (!label && !whitelistForm) return;
 try {
  const response = await fetch(WHITELIST_ENDPOINT.split('/functions/')[0]+'/rest/v1/rpc/get_whitelist_open', {method:'POST',headers:{apikey:WHITELIST_KEY,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('status');
  const open = await response.json(); if(typeof open !== 'boolean') throw new Error('status');
  wlGateOpen = open;
 } catch { wlGateOpen = null; }
 const color = wlGateOpen===true?'#6cff9a':wlGateOpen===false?'#ff646e':'#c6a86a';
 if(label){label.textContent=wlGateOpen===true?'Whitelist otwarta':wlGateOpen===false?'Whitelist zamknięta':'Status niedostępny';label.style.color=color;const dot=label.closest('.whitelist-line').querySelector('.status-dot');dot.style.background=color;dot.style.boxShadow='0 0 12px '+color;}
 if(whitelistForm && !wlSubmitted && !wlSending){
  const notice=document.getElementById('wlGateNotice');const open=wlGateOpen===true;
  whitelistForm.hidden=!open;whitelistForm.style.display=open?'':'none';notice.hidden=open;notice.style.display=open?'none':'';
  document.getElementById('wlGateTitle').textContent=wlGateOpen===false?'Bramy krainy zamknięte':'Status rekrutacji niedostępny';
  document.getElementById('wlGateTitle').style.color=color;
  document.getElementById('wlGateText').textContent=wlGateOpen===false?'Whitelist jest obecnie zamknięta. Oczekuj na ponowne otwarcie bram Drugiej Ery.':'Nie udało się sprawdzić statusu. Spróbuj ponownie za chwilę.';
 }
}
if(document.getElementById('wlPublicStatus') || whitelistForm){refreshPublicWhitelist();setInterval(refreshPublicWhitelist,15000);window.addEventListener('focus',refreshPublicWhitelist);}

const story = document.querySelector('textarea[name="story"]');
const storyCount = document.getElementById('storyCount');
if (story && storyCount) story.addEventListener('input',()=>storyCount.textContent=story.value.length);
function validateWhitelistForm(form) {
 const msg=document.getElementById('formMessage');
 form.querySelectorAll('.wl-invalid').forEach(el=>el.classList.remove('wl-invalid'));
 const profession=document.getElementById('professionInput');
 if (!profession.value) {
  msg.textContent='✦ Wybierz profesję postaci.';
  const target=document.getElementById('professionSelect');target.classList.add('wl-invalid');target.scrollIntoView({behavior:'smooth',block:'center'});target.querySelector('button')?.focus({preventScroll:true});return false;
 }
 for(const field of form.querySelectorAll('input:not([type="hidden"]),textarea,select')) {
  const value=field.type==='checkbox'?'':field.value.trim();
  let problem='';
  if(field.type==='checkbox'&&!field.checked)problem='Zaakceptuj Prawo Krainy.';
  else if(field.type!=='checkbox'&&field.required&&!value)problem='To pole jest wymagane.';
  else if(field.minLength>0&&value.length<field.minLength)problem=`Wpisz minimum ${field.minLength} znaków (obecnie ${value.length}).`;
  else if(field.maxLength>0&&value.length>field.maxLength)problem=`Maksymalnie ${field.maxLength} znaków.`;
  else if(!field.validity.valid)problem=field.validationMessage||'Nieprawidłowa wartość.';
  if(problem){
   const label=field.closest('label');const name=label?.querySelector('span')?.textContent?.replace('*','').trim()||field.name||'Pole';
   msg.textContent=`✦ ${name}: ${problem}`;
   field.classList.add('wl-invalid');field.scrollIntoView({behavior:'smooth',block:'center'});field.focus({preventScroll:true});return false;
  }
 }
 msg.textContent='';return true;
}
if (whitelistForm) {
 whitelistForm.noValidate=true;
 whitelistForm.addEventListener('input',e=>e.target.classList?.remove('wl-invalid'));
 whitelistForm.addEventListener('submit',async e=>{
 e.preventDefault();const msg=document.getElementById('formMessage');
 if (wlSending || wlSubmitted || wlGateOpen !== true) return;
 if (!validateWhitelistForm(whitelistForm)) return;
 wlSending=true;
 const button=whitelistForm.querySelector('[type="submit"]');button.disabled=true;msg.textContent='Wysyłanie podania do Wysokiej Rady…';
 try {const result=await whitelistRequest({action:'create',...whitelistPayload(whitelistForm)});
  wlSubmitted=true;
  const number=result.application.application_number;
  document.getElementById('wlCreatedNumber').textContent='#'+number;
  document.getElementById('wlCreatedCode').textContent=result.access_code;
  sessionStorage.setItem('mauve_whitelist_'+number,result.access_code);
  whitelistForm.querySelectorAll('input,textarea,button').forEach(el=>{if(el.id!=='wlCopyCode')el.disabled=true;});
  document.getElementById('wlCopyCode').onclick=()=>navigator.clipboard.writeText(result.access_code);
  document.getElementById('whitelistSuccess').hidden=false;msg.textContent='';
 }catch(error){msg.textContent='✦ '+error.message; if(error.message.includes('Whitelist zamknięta')) wlGateOpen=false;}finally{wlSending=false;button.disabled=wlSubmitted; if(!wlSubmitted) refreshPublicWhitelist();}
});
}

// Custom fantasy profession selector
const professionSelect = document.getElementById('professionSelect');
if (professionSelect) {
    const trigger = professionSelect.querySelector('.fantasy-select-trigger');
    const hidden = document.getElementById('professionInput');
    const selectedLabel = professionSelect.querySelector('.profession-selected b');
    const selectedIcon = professionSelect.querySelector('.profession-selected i');
    const options = professionSelect.querySelectorAll('.fantasy-options button');
    trigger.addEventListener('click', () => { const open = professionSelect.classList.toggle('open'); trigger.setAttribute('aria-expanded', open) });
    options.forEach(option => option.addEventListener('click', () => {
        hidden.value = option.dataset.value;
        selectedLabel.textContent = option.querySelector('b').textContent;
        selectedIcon.textContent = option.querySelector('i').textContent;
        options.forEach(x => x.classList.remove('selected')); option.classList.add('selected');
        professionSelect.classList.remove('open'); trigger.setAttribute('aria-expanded', 'false');
    }));
    document.addEventListener('click', e => { if (!professionSelect.contains(e.target)) { professionSelect.classList.remove('open'); trigger.setAttribute('aria-expanded', 'false') } });
}


// System ticketów Supabase — bez konta gracza.
const TICKET_ENDPOINT = 'https://mhfxmsdfbxlwzdrruhsx.supabase.co/functions/v1/tickets-service';
const TICKET_PUBLIC_KEY = 'sb_publishable_Qwp-roJHN7XOu3gZFEHXMg_iNxm5rqr';
async function ticketRequest(payload) {
    const res = await fetch(TICKET_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: TICKET_PUBLIC_KEY }, body: JSON.stringify(payload) });
    const result = await res.json().catch(() => ({}));
    if (!res.ok || !result.success) throw new Error(result.error || `Błąd serwera ${res.status}`);
    return result;
}
const ticketCategorySelect = document.getElementById('ticketCategorySelect');
if (ticketCategorySelect) {
    const trigger = ticketCategorySelect.querySelector('.fantasy-select-trigger'), hidden = document.getElementById('ticketCategoryInput'), label = ticketCategorySelect.querySelector('.profession-selected b'), icon = ticketCategorySelect.querySelector('.profession-selected i'), opts = ticketCategorySelect.querySelectorAll('.fantasy-options button');
    trigger.addEventListener('click', () => { const o = ticketCategorySelect.classList.toggle('open'); trigger.setAttribute('aria-expanded', String(o)) });
    opts.forEach(o => o.addEventListener('click', () => { hidden.value = o.dataset.value; label.textContent = o.querySelector('b').textContent; icon.textContent = o.querySelector('i').textContent; opts.forEach(x => x.classList.remove('selected')); o.classList.add('selected'); ticketCategorySelect.classList.remove('open'); trigger.setAttribute('aria-expanded', 'false') }));
    document.addEventListener('click', e => { if (!ticketCategorySelect.contains(e.target)) ticketCategorySelect.classList.remove('open') });
}
const ticketMessage = document.getElementById('ticketMessage'), ticketMessageCount = document.getElementById('ticketMessageCount');
if (ticketMessage && ticketMessageCount) ticketMessage.addEventListener('input', () => ticketMessageCount.textContent = ticketMessage.value.length);
const ticketForm = document.getElementById('ticketForm');
if (ticketForm) ticketForm.addEventListener('submit', async e => {
    e.preventDefault(); const msg = document.getElementById('ticketFormMessage'), cat = document.getElementById('ticketCategoryInput');
    if (!cat.value) { msg.textContent = '✦ Wybierz kategorię zgłoszenia.'; ticketCategorySelect.classList.add('open'); return }
    if (!ticketForm.reportValidity()) return;
    const button = ticketForm.querySelector('[type="submit"]'); button.disabled = true; msg.textContent = 'Wysyłanie zgłoszenia…';
    try {
        const d = Object.fromEntries(new FormData(ticketForm).entries()); const result = await ticketRequest({ action: 'create', ...d });
        const number = result.ticket.ticket_number, code = result.access_code;
        // Kod tylko w sessionStorage, nie w URL ani w localStorage.
        sessionStorage.setItem('mauve_ticket_' + number, code);
        ticketForm.hidden = true;
        const panel = document.getElementById('ticketCreated'); panel.hidden = false;
        document.getElementById('createdTicketNumber').textContent = '#' + number;
        document.getElementById('createdTicketCode').textContent = code;
        document.getElementById('createdTicketOpen').href = 'ticket-view.html?number=' + encodeURIComponent(number);
    } catch (err) { msg.textContent = err.message || 'Nie udało się wysłać zgłoszenia.' } finally { button.disabled = false }
});
const ticketConversation = document.getElementById('ticketConversation');
if (ticketConversation) {
    const params = new URLSearchParams(location.search);
    const numberField = document.getElementById('ticketLookupNumber'), codeField = document.getElementById('ticketLookupCode');
    numberField.value = params.get('number') || '';
    if (numberField.value) codeField.value = sessionStorage.getItem('mauve_ticket_' + numberField.value) || '';
    const form = document.getElementById('ticketLookupForm'), info = document.getElementById('ticketLookupInfo'), content = document.getElementById('ticketViewContent');
    let current = null;
    let lastMessagesSignature = "";
    let initialChatRender = true;
    let polling = false;
    const render = (ticket, messages) => {
        current = ticket; content.hidden = false;
        document.getElementById('ticketViewId').textContent = '#' + ticket.ticket_number;
        document.getElementById('ticketViewSubject').textContent = ticket.subject;
        document.getElementById('ticketViewCategory').textContent = ticket.category;
        document.getElementById('ticketViewPlayer').textContent = ticket.minecraft_nick;
        document.getElementById('ticketViewStatus').textContent = ({ open: 'OTWARTE', in_progress: 'W TRAKCIE', closed: 'ZAMKNIĘTE' })[ticket.status] || ticket.status;
        document.getElementById('ticketReplyForm').hidden = ticket.status === 'closed';
        document.getElementById('ticketClosedInfo').hidden = ticket.status !== 'closed';
        const list = document.getElementById('ticketMessages'); const signature = JSON.stringify([ticket.status, (messages || []).map(m => [m.id, m.content, m.created_at])]); if (signature === lastMessagesSignature) return; lastMessagesSignature = signature; const stickToBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 90; list.replaceChildren();
        for (const m of messages || []) {
            const row = document.createElement('div'); row.className = 'chat-message ' + (m.sender_type === 'admin' ? 'admin-message' : '');
            const avatar = document.createElement('div'); avatar.className = 'chat-avatar ' + (m.sender_type === 'admin' ? 'mauve' : ''); avatar.textContent = m.sender_type === 'admin' ? '♛' : ticket.minecraft_nick.slice(0, 1).toUpperCase();
            const wrap = document.createElement('div'), meta = document.createElement('div'); meta.className = 'chat-meta'; const name = document.createElement('b'); name.textContent = m.sender_name || 'Wysoka Rada'; const date = document.createElement('small'); date.textContent = new Date(m.created_at).toLocaleString('pl-PL'); meta.append(name, date);
            const para = document.createElement('p'); para.textContent = m.content; wrap.append(meta, para); row.append(avatar, wrap); list.append(row);
        } if (stickToBottom || initialChatRender) list.scrollTop = list.scrollHeight; initialChatRender = false;
    };
    async function load(silent = false) {
        const ticket_number = Number(numberField.value), access_code = codeField.value.trim(); if (!silent) info.textContent = 'Pobieranie zgłoszenia…';
        try { const r = await ticketRequest({ action: 'lookup', ticket_number, access_code }); sessionStorage.setItem('mauve_ticket_' + ticket_number, access_code); render(r.ticket, r.messages); if (!silent) info.textContent = 'Zgłoszenie zostało odnalezione. Czat aktualizuje się automatycznie (około 1 sekundy).'; history.replaceState(null, '', 'ticket-view.html?number=' + encodeURIComponent(ticket_number)) }
        catch (err) { if (!silent) { content.hidden = true; info.textContent = err.message } }
    }
    form.addEventListener('submit', e => { e.preventDefault(); load() });
    const reply = document.getElementById('ticketReply'), count = document.getElementById('ticketReplyCount'); reply.addEventListener('input', () => count.textContent = reply.value.length);
    document.getElementById('ticketReplyForm').addEventListener('submit', async e => {
        e.preventDefault(); if (!current) return; const btn = e.currentTarget.querySelector('[type="submit"]'); btn.disabled = true;
        try { const r = await ticketRequest({ action: 'reply', ticket_number: current.ticket_number, access_code: codeField.value.trim(), message: reply.value.trim() }); reply.value = ''; count.textContent = '0'; render(r.ticket, r.messages); info.textContent = 'Wiadomość wysłana.' } catch (err) { info.textContent = err.message } finally { btn.disabled = false }
    });
    if (numberField.value && codeField.value) load();
    setInterval(async () => { if (document.hidden || !current || polling) return; polling = true; try { await load(true) } finally { polling = false } }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && current && !polling) load(true); });
    window.addEventListener('focus', () => { if (current && !polling) load(true); });
}

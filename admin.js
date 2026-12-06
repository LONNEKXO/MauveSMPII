'use strict';
const PROJECT_URL = 'https://mhfxmsdfbxlwzdrruhsx.supabase.co';
const APPLICATIONS_FUNCTION = 'clever-service';
const PUBLISHABLE_KEY = 'sb_publishable_Qwp-roJHN7XOu3gZFEHXMg_iNxm5rqr';
const db = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
});
const $ = id => document.getElementById(id);
const labels = { founder: 'Założyciel', owner: 'Właściciel', head_admin: 'Head Administrator', admin: 'Administrator' };
let currentUser = null;
let currentRank = null;
let generation = 0;
function showLogin(message = '') {
  $('dashboardView').hidden = true;
  $('loginView').hidden = false;
  $('loginError').textContent = message;
  $('candidateArea').hidden = true;
  currentUser = null;
  currentRank = null;
  $('createAdminSection').hidden = true;
  setView('overview');
}
async function loadAccount(user) {
  const request = ++generation;
  if (!user) { showLogin(); return; }
  const { data, error } = await db.from('admin_profiles').select('username,rank,active').eq('id', user.id).maybeSingle();
  if (request !== generation) return;
  if (error || !data || !data.active || !labels[data.rank]) {
    if (error) { showLogin('Nie udało się sprawdzić dostępu. Spróbuj ponownie.'); return; }
    showLogin();
    $('loginForm').hidden = true;
    $('registerArea').hidden = true;
    $('showRegister').hidden = true;
    $('candidateArea').hidden = false;
    $('candidateNick').value = String(user.user_metadata?.minecraft_nick || '').slice(0, 16);
    $('candidateMessage').textContent = user.email_confirmed_at ? '' : 'Potwierdź adres e-mail przed wysłaniem podania.';
    return;
  }
  $('loginForm').hidden = false;
  $('showRegister').hidden = false;
  $('registerArea').hidden = true;
  $('candidateArea').hidden = true;
  currentUser = user;
  currentRank = data.rank;
  configureAdminCreation(data.rank);
  $('adminNick').textContent = data.username;
  $('adminRank').textContent = labels[data.rank];
  $('sidebarNick').textContent = data.username;
  $('sidebarRank').textContent = labels[data.rank];
  $('statAdmins').textContent = '—';
  $('navAccounts').hidden = false;
  $('navApplications').hidden = data.rank !== 'founder';
  $('navWhitelist').hidden = !['founder', 'owner', 'head_admin'].includes(data.rank);
  $('statWhitelistCard').hidden = !['founder', 'owner', 'head_admin'].includes(data.rank);
  $('loginView').hidden = true;
  $('dashboardView').hidden = false;
  $('accountsInfo').textContent = 'Lista kont administracyjnych i ich uprawnień.';
  $('accountsList').hidden = true;
  $('accountsList').replaceChildren();
  const deep = new URLSearchParams(location.search);
  const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const ticketLink = deep.get('ticket');
  const wlLink = deep.get('whitelist');
  if (validId.test(ticketLink || '')) { location.replace('admin-ticket.html?id=' + encodeURIComponent(ticketLink)); return; }
  if (validId.test(wlLink || '') && ['founder', 'owner', 'head_admin'].includes(data.rank)) { setView('whitelist'); await openWhitelist(wlLink); }
  await loadCouncil(request);
}
$('loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('loginButton'); button.disabled = true; $('loginError').textContent = '';
  try {
    const { data, error } = await db.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
    $('password').value = '';
    if (error) throw error;
    await loadAccount(data.user);
  } catch (_) { showLogin('Nie udało się zalogować. Sprawdź dane konta i spróbuj ponownie.'); }
  finally { button.disabled = false; }
});
$('logoutButton').addEventListener('click', async () => { ++generation; await db.auth.signOut(); showLogin(); });
(async () => {
  try {
    const { data, error } = await db.auth.getUser();
    if (error) throw error;
    await loadAccount(data.user);
  } catch (_) { showLogin('Nie udało się sprawdzić sesji. Spróbuj ponownie.'); }
})();

// Konta Wysokiej Rady: formularz dostępny tylko dla uprawnionych rang.
function configureAdminCreation(rank) {
  const allowed = rank === 'founder' ? ['owner', 'head_admin', 'admin'] : rank === 'owner' ? ['head_admin', 'admin'] : [];
  $('createAdminSection').hidden = true;
  $('openCreate').hidden = allowed.length === 0;
  const select = $('newAdminRank');
  select.replaceChildren();
  for (const value of allowed) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = labels[value];
    select.append(option);
  }
}

$('createAdminForm').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('createAdminButton');
  const message = $('createAdminMessage');
  message.classList.remove('success-message');
  message.textContent = '';
  if (!currentUser || !['founder', 'owner'].includes(currentRank)) {
    message.textContent = 'Brak uprawnień.';
    return;
  }
  button.disabled = true;
  try {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError || !sessionData.session?.access_token) throw new Error('Sesja wygasła. Zaloguj się ponownie.');
    const response = await fetch(`${PROJECT_URL}/functions/v1/rapid-service`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sessionData.session.access_token}`,
        'apikey': PUBLISHABLE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: $('newAdminNick').value.trim(),
        email: $('newAdminEmail').value.trim(),
        password: $('newAdminPassword').value,
        rank: $('newAdminRank').value
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.error || `Błąd serwera (${response.status}).`);
    message.textContent = `Utworzono konto ${result.administrator.username}.`;
    message.classList.add('success-message');
    $('createAdminForm').reset();
    await loadCouncil(generation);
  } catch (error) {
    message.textContent = error.message || 'Nie udało się utworzyć konta.';
  } finally {
    $('newAdminPassword').value = '';
    button.disabled = false;
  }
});

// Nawigacja bez przeładowywania strony.
function setView(view) {
  if (view === 'accounts' && !currentRank) view = 'overview';
  if (view === 'applications' && currentRank !== 'founder') view = 'overview';
  if (view === 'whitelist' && !['founder', 'owner', 'head_admin'].includes(currentRank)) view = 'overview';
  document.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = panel.dataset.panel !== view; });
  document.querySelectorAll('[data-view]').forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });
  const titles = { overview: 'Pulpit', accounts: 'Administracja', applications: 'Rekrutacja Rady', tickets: 'Tickety', whitelist: 'Whitelist', ranks: 'Hierarchia' };
  $('viewTitle').textContent = titles[view] || 'Pulpit';
  $('sidebar').classList.remove('mobile-open');
  if (view === 'applications') loadApplications();
  if (view === 'tickets') loadTickets();
  if (view === 'whitelist') { loadWhitelist(); loadWhitelistGate(); }
}
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
$('openAccounts').addEventListener('click', () => setView('accounts'));
$('openCreate').addEventListener('click', () => { $('createAdminSection').hidden = false; $('createAdminSection').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$('cancelCreate').addEventListener('click', () => { $('createAdminSection').hidden = true; });
$('mobileMenu').addEventListener('click', () => $('sidebar').classList.toggle('mobile-open'));


// Rekrutacja Wysokiej Rady: autoryzacja decyzji odbywa się po stronie Edge Function.
let applicationsRequest = 0;
let applicationFilter = 'all';
let rejectTarget = null;
let rejectBusy = false;
const rejectModal = $('rejectModal');
function closeRejectModal() {
  if (rejectBusy) return;
  rejectModal.hidden = true;
  rejectTarget = null;
  $('rejectReason').value = '';
  $('rejectError').textContent = '';
}
function openRejectModal(application) {
  rejectTarget = application;
  $('rejectDescription').textContent = `Podanie gracza ${application.username || 'Nieznany'} zostanie odrzucone. Podaj powód decyzji.`;
  $('rejectError').textContent = '';
  $('rejectReason').value = '';
  rejectModal.hidden = false;
  $('rejectReason').focus();
}
$('cancelReject').addEventListener('click', closeRejectModal);
rejectModal.addEventListener('click', e => { if (e.target === rejectModal) closeRejectModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !rejectModal.hidden) closeRejectModal(); });
$('rejectForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!rejectTarget || rejectBusy) return;
  const reason = $('rejectReason').value.trim();
  if (reason.length < 5 || reason.length > 1000) { $('rejectError').textContent = 'Powód musi mieć od 5 do 1000 znaków.'; return; }
  rejectBusy = true;
  $('confirmReject').disabled = true;
  $('cancelReject').disabled = true;
  $('rejectError').textContent = '';
  const username = rejectTarget.username;
  try {
    await callApplications('reject', { applicant_id: rejectTarget.id, reason });
    rejectBusy = false;
    rejectModal.hidden = true;
    rejectTarget = null;
    $('rejectReason').value = '';
    await loadApplications();
    $('applicationsInfo').textContent = `Odrzucono podanie: ${username}.`;
    $('applicationsInfo').classList.add('success-message');
  } catch (error) {
    $('rejectError').textContent = error.message || 'Nie udało się odrzucić podania.';
  } finally {
    rejectBusy = false;
    $('confirmReject').disabled = false;
    $('cancelReject').disabled = false;
  }
});
document.querySelectorAll('[data-app-filter]').forEach(button => button.addEventListener('click', () => {
  applicationFilter = button.dataset.appFilter;
  document.querySelectorAll('[data-app-filter]').forEach(b => b.classList.toggle('selected', b === button));
  loadApplications();
}));
async function callApplications(action, extra = {}) {
  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  if (sessionError || !sessionData.session?.access_token) throw new Error('Sesja wygasła. Zaloguj się ponownie.');
  const response = await fetch(`${PROJECT_URL}/functions/v1/${APPLICATIONS_FUNCTION}`, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${sessionData.session.access_token}`,
      apikey: PUBLISHABLE_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action, ...extra })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) throw new Error(result.error || `Błąd serwera (${response.status}).`);
  return result;
}
async function loadApplications() {
  if (currentRank !== 'founder' || !currentUser) return;
  const request = ++applicationsRequest;
  const info = $('applicationsInfo');
  const list = $('applicationsList');
  info.classList.remove('success-message');
  info.textContent = 'Pobieranie zgłoszeń…';
  list.replaceChildren();
  try {
    const result = await callApplications('list');
    if (request !== applicationsRequest || currentRank !== 'founder') return;
    const allApplications = Array.isArray(result.applications) ? result.applications : [];
    const applications = applicationFilter === 'all' ? allApplications : allApplications.filter(a => a.status === applicationFilter);
    info.textContent = applications.length ? `Liczba zgłoszeń: ${applications.length}` : 'Brak zgłoszeń.';
    for (const application of applications) {
      const row = document.createElement('article');
      row.className = 'application-row';
      const details = document.createElement('div');
      const nick = document.createElement('strong');
      nick.textContent = application.username || 'Brak nicku';
      const status = document.createElement('small');
      status.textContent = `Status: ${{ pending: 'Oczekujące', approved: 'Zatwierdzone', rejected: 'Odrzucone' }[application.status] || application.status || 'nieznany'} · ${application.created_at ? new Date(application.created_at).toLocaleString('pl-PL') : 'Brak daty'}`;
      details.append(nick, status);
      if (application.status === 'rejected' && application.rejection_reason) {
        const reasonText = document.createElement('small');
        reasonText.textContent = `Powód odrzucenia: ${application.rejection_reason}`;
        details.append(reasonText);
      }
      row.append(details);
      if (application.status === 'pending') {
        const actions = document.createElement('div');
        actions.className = 'application-actions';
        const select = document.createElement('select');
        select.setAttribute('aria-label', `Ranga dla ${application.username}`);
        for (const rank of ['admin', 'head_admin', 'owner']) {
          const option = document.createElement('option');
          option.value = rank;
          option.textContent = labels[rank];
          select.append(option);
        }
        const approve = document.createElement('button');
        approve.className = 'primary';
        approve.type = 'button';
        approve.textContent = 'Zatwierdź';
        approve.addEventListener('click', async () => {
          if (!confirm(`Nadać rangę ${labels[select.value]} użytkownikowi ${application.username}?`)) return;
          approve.disabled = true;
          try {
            await callApplications('approve', { applicant_id: application.id, rank: select.value });
            await loadApplications();
            $('applicationsInfo').textContent = `Zatwierdzono: ${application.username}.`;
            $('applicationsInfo').classList.add('success-message');
          } catch (error) {
            info.textContent = error.message || 'Nie udało się zatwierdzić zgłoszenia.';
            approve.disabled = false;
          }
        });
        const reject = document.createElement('button');
        reject.className = 'reject-application';
        reject.type = 'button';
        reject.textContent = 'Odrzuć';
        reject.addEventListener('click', () => openRejectModal(application));
        actions.append(select, approve, reject);
        row.append(actions);
      }
      list.append(row);
    }
  } catch (error) {
    if (request === applicationsRequest) info.textContent = error.message || 'Nie udało się pobrać zgłoszeń.';
  }
}
$('refreshApplications').addEventListener('click', loadApplications);

// Rejestracja kandydata i złożenie podania (bez przyznawania uprawnień).
$('showRegister').addEventListener('click', () => {
  $('loginForm').hidden = true;
  $('showRegister').hidden = true;
  $('registerArea').hidden = false;
  $('registerMessage').textContent = '';
});
$('backToLogin').addEventListener('click', () => {
  $('registerArea').hidden = true;
  $('loginForm').hidden = false;
  $('showRegister').hidden = false;
});
$('registerForm').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('registerButton');
  const message = $('registerMessage');
  message.textContent = '';
  button.disabled = true;
  try {
    const nick = $('registerNick').value.trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) throw new Error('Nick Minecraft musi mieć od 3 do 16 znaków.');
    const { error } = await db.auth.signUp({
      email: $('registerEmail').value.trim(),
      password: $('registerPassword').value,
      options: { data: { minecraft_nick: nick }, emailRedirectTo: new URL('admin.html', location.href).href }
    });
    if (error) throw error;
    $('registerPassword').value = '';
    message.textContent = 'Sprawdź skrzynkę e-mail i potwierdź konto. Następnie wróć do logowania i wyślij podanie.';
    message.classList.add('success-message');
  } catch (error) { message.classList.remove('success-message'); message.textContent = error.message || 'Nie udało się zarejestrować.'; }
  finally { button.disabled = false; }
});
$('candidateForm').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('candidateButton');
  const message = $('candidateMessage');
  message.textContent = '';
  button.disabled = true;
  try {
    const nick = $('candidateNick').value.trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) throw new Error('Nieprawidłowy nick Minecraft.');
    const result = await callApplications('apply', { username: nick });
    message.textContent = result.message || 'Podanie wysłane.';
    message.classList.add('success-message');
  } catch (error) { message.classList.remove('success-message'); message.textContent = error.message || 'Nie udało się wysłać podania.'; }
  finally { button.disabled = false; }
});
$('candidateLogout').addEventListener('click', async () => {
  ++generation;
  await db.auth.signOut();
  showLogin();
  $('loginForm').hidden = false;
  $('showRegister').hidden = false;
});

// Zarządzanie ticketami — autoryzacja w Edge Function.
let selectedTicketId = null;
let ticketsCache = [];
async function adminTicketCall(action, extra = {}) {
  const { data, error } = await db.auth.getSession(); if (error || !data.session?.access_token) throw new Error('Sesja wygasła. Zaloguj się ponownie.');
  const response = await fetch(`${PROJECT_URL}/functions/v1/tickets-service`, { method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}`, apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...extra }) });
  const result = await response.json().catch(() => ({})); if (!response.ok || !result.success) throw new Error(result.error || `Błąd ${response.status}`); return result;
}
const ticketStatusLabels = { open: 'Otwarte', in_progress: 'W trakcie', closed: 'Zamknięte' };
async function loadTickets() {
  const info = $('adminTicketsInfo'), list = $('adminTicketsList'); info.textContent = 'Pobieranie zgłoszeń…'; list.replaceChildren();
  try { const result = await adminTicketCall('admin_list'); ticketsCache = result.tickets || []; $('statTickets').textContent = String(ticketsCache.length); renderTicketList(); }
  catch (err) { info.textContent = err.message; }
}
function renderTicketList() {
  const list = $('adminTicketsList'), filter = $('adminTicketFilter').value; list.replaceChildren(); const items = ticketsCache.filter(t => filter === 'all' || t.status === filter);
  $('adminTicketsInfo').textContent = `Zgłoszenia: ${items.length} (pobrano maksymalnie 200 ostatnio aktualizowanych)`;
  for (const t of items) {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'admin-ticket-row';
    const left = document.createElement('span'), name = document.createElement('strong'), meta = document.createElement('small'); name.textContent = `#${t.ticket_number} · ${t.subject}`; meta.textContent = `${t.minecraft_nick} · ${t.category} · ${new Date(t.updated_at).toLocaleString('pl-PL')}`; left.append(name, meta);
    const right = document.createElement('span'); right.textContent = `${ticketStatusLabels[t.status] || t.status} · ${t.priority} · ${t.assigned_admin ? 'Przypisane' : 'Bez opiekuna'}`; row.append(left, right); row.addEventListener('click', () => { window.location.href = 'admin-ticket.html?id=' + encodeURIComponent(t.id) }); list.append(row);
  }
}
async function openAdminTicket(id) {
  const info = $('adminTicketDetailInfo'); selectedTicketId = id; $('adminTicketDetail').hidden = false; info.textContent = 'Pobieranie rozmowy…';
  try { const result = await adminTicketCall('admin_get', { ticket_id: id }); if (selectedTicketId !== id) return; renderAdminTicket(result.ticket, result.messages); info.textContent = ''; }
  catch (err) { info.textContent = err.message; }
}
function renderAdminTicket(t, messages) {
  $('adminTicketNumber').textContent = 'TICKET #' + t.ticket_number; $('adminTicketSubject').textContent = t.subject;
  $('adminTicketMeta').textContent = `${t.minecraft_nick} · Discord: ${t.discord_name} · ${t.category} · ${new Date(t.created_at).toLocaleString('pl-PL')}`;
  $('adminTicketStatus').value = t.status; $('adminTicketPriority').value = t.priority;
  $('adminTicketReplyForm').hidden = t.status === 'closed';
  const list = $('adminTicketMessages'); list.replaceChildren();
  for (const m of messages || []) { const item = document.createElement('article'); item.className = 'admin-ticket-message ' + (m.sender_type === 'admin' ? 'is-admin' : ''); const head = document.createElement('strong'); head.textContent = (m.sender_name || 'Nieznany') + ' · ' + new Date(m.created_at).toLocaleString('pl-PL'); const body = document.createElement('p'); body.textContent = m.content; item.append(head, body); list.append(item) }
}
$('refreshTickets').addEventListener('click', loadTickets);
$('adminTicketFilter').addEventListener('change', renderTicketList);
$('adminTicketBack').addEventListener('click', () => { $('adminTicketDetail').hidden = true; selectedTicketId = null });
async function ticketAdminMutation(action, payload = {}) { if (!selectedTicketId) return; const info = $('adminTicketDetailInfo'); info.textContent = 'Zapisywanie…'; try { const r = await adminTicketCall(action, { ticket_id: selectedTicketId, ...payload }); renderAdminTicket(r.ticket, r.messages); info.textContent = 'Zapisano.'; await loadTickets(); } catch (err) { info.textContent = err.message } }
$('adminTicketSave').addEventListener('click', () => ticketAdminMutation('admin_update', { status: $('adminTicketStatus').value, priority: $('adminTicketPriority').value }));
$('adminTicketAssign').addEventListener('click', () => ticketAdminMutation('admin_update', { assign_to_me: true }));
$('adminTicketUnassign').addEventListener('click', () => ticketAdminMutation('admin_update', { unassign: true }));
$('adminTicketReplyForm').addEventListener('submit', async e => { e.preventDefault(); const message = $('adminTicketReply').value.trim(); if (!message) return; const button = e.currentTarget.querySelector('[type="submit"]'); button.disabled = true; try { await ticketAdminMutation('admin_reply', { message, anonymous_admin: $('adminTicketAnonymous').checked }); if ($('adminTicketDetailInfo').textContent === 'Zapisano.') $('adminTicketReply').value = ''; } finally { button.disabled = false } });

// System whitelisty — panel Wysokiej Rady.
let wlSelectedId=null,wlItems=[];
const wlStatusNames={pending:'Oczekujące',in_review:'W ocenie',changes_requested:'Do poprawy',approved:'Zaakceptowane',rejected:'Odrzucone'};
async function wlAdminApi(action,extra={}){
 const {data,error}=await db.auth.getSession();if(error||!data.session?.access_token)throw Error('Sesja wygasła.');
 const res=await fetch(`${PROJECT_URL}/functions/v1/whitelist-service`,{method:'POST',headers:{'Content-Type':'application/json',apikey:PUBLISHABLE_KEY,Authorization:`Bearer ${data.session.access_token}`},body:JSON.stringify({action,...extra})});
 const j=await res.json().catch(()=>({}));if(!res.ok||!j.success)throw Error(j.error||'Błąd serwera');return j;
}
function wlLine(parent,label,value){const p=document.createElement('p');const strong=document.createElement('strong');strong.textContent=label+': ';const span=document.createElement('span');span.textContent=String(value??'—');p.append(strong,span);parent.append(p);}
async function loadWhitelist(){const info=$('wlAdminInfo');info.textContent='Pobieranie podań…';try{const j=await wlAdminApi('admin_list');wlItems=j.applications||[];$('statWhitelist').textContent=String(wlItems.length);info.textContent=`Znaleziono ${wlItems.length} podań.`;renderWhitelistList();}catch(e){info.textContent=e.message;}}
function renderWhitelistList(){const root=$('wlAdminList');root.replaceChildren();const filter=$('wlAdminFilter').value;const items=wlItems.filter(x=>!filter||x.status===filter);if(!items.length){root.textContent='Brak podań w tym widoku.';return;}for(const a of items){const b=document.createElement('button');b.type='button';b.className='wl-list-button';b.textContent=`#${a.application_number} · ${a.minecraft_nick} · ${wlStatusNames[a.status]||a.status} · ${new Date(a.created_at).toLocaleDateString('pl-PL')}`;b.onclick=()=>openWhitelist(a.id);root.append(b);}}
async function openWhitelist(id){wlSelectedId=id;const detail=$('wlAdminDetail'),info=$('wlAdminDecisionInfo');detail.hidden=false;$('wlDetailBody').hidden=false;$('wlCollapse').textContent='− Zwiń podanie';$('wlCollapse').setAttribute('aria-expanded','true');info.textContent='Ładowanie…';try{const j=await wlAdminApi('admin_get',{application_id:id});const a=j.application,c=j.character||{};$('wlAdminHeading').textContent=`Podanie #${a.application_number} — ${a.minecraft_nick}`;const root=$('wlAdminFields');root.replaceChildren();for(const [label,val] of [['Status',wlStatusNames[a.status]],['Minecraft',a.minecraft_nick],['Discord',a.discord_name],['Wiek',a.applicant_age],['Doświadczenie RP',a.rp_experience],['Dlaczego MauveSMP II?',a.motivation],['Zasady RP',a.rp_rules_answer],['Reakcja na naruszenie zasad',a.rule_violation_answer],['Imię postaci',c.character_name],['Profesja',c.profession],['Pochodzenie',c.origin],['Osobowość',c.personality],['Historia (w tym rasa)',c.backstory],['Powód ostatniej decyzji',a.decision_reason]])wlLine(root,label,val);const hist=$('wlAdminHistory');hist.replaceChildren();for(const h of j.history||[])wlLine(hist,new Date(h.created_at).toLocaleString('pl-PL'),`${wlStatusNames[h.new_status]||h.new_status} — ${h.reason||'Bez uzasadnienia'} · ${h.reviewer_name||'Nieznany'}${h.reviewer_rank?' ('+(labels[h.reviewer_rank]||h.reviewer_rank)+')':''}`);$('wlAdminReason').value='';info.textContent='';for(const b of document.querySelectorAll('[data-wl-decision]'))b.disabled=['approved','rejected'].includes(a.status)||(a.status==='changes_requested'&&b.dataset.wlDecision!=='in_review');detail.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){info.textContent=e.message;}}
$('wlRefresh').addEventListener('click',loadWhitelist);$('wlAdminFilter').addEventListener('change',renderWhitelistList);
document.querySelectorAll('[data-wl-decision]').forEach(b=>b.addEventListener('click',async()=>{const status=b.dataset.wlDecision,reason=$('wlAdminReason').value.trim();if(['rejected','changes_requested'].includes(status)&&reason.length<5){$('wlAdminDecisionInfo').textContent='Wpisz powód (minimum 5 znaków).';return;}if(!confirm('Potwierdzasz decyzję: '+wlStatusNames[status]+'?'))return;for(const x of document.querySelectorAll('[data-wl-decision]'))x.disabled=true;try{await wlAdminApi('admin_decide',{application_id:wlSelectedId,status,reason});await loadWhitelist();await openWhitelist(wlSelectedId);$('wlAdminDecisionInfo').textContent='Decyzja została zapisana.';}catch(e){$('wlAdminDecisionInfo').textContent=e.message;await openWhitelist(wlSelectedId);}}));

// Zwijanie szczegółów podania bez utraty aktualnie wybranego zgłoszenia.
$('wlCollapse').addEventListener('click', () => {
  const body = $('wlDetailBody');
  body.hidden = !body.hidden;
  $('wlCollapse').textContent = body.hidden ? '+ Rozwiń podanie' : '− Zwiń podanie';
  $('wlCollapse').setAttribute('aria-expanded', String(!body.hidden));
});
// Lista ticketów odświeża się automatycznie, gdy panel jest otwarty.
let ticketsListRefreshing = false;
setInterval(async () => {
  const panel = document.querySelector('[data-panel="tickets"]');
  if (document.hidden || !panel || panel.hidden || ticketsListRefreshing || selectedTicketId) return;
  ticketsListRefreshing = true;
  try { const r = await adminTicketCall('admin_list'); ticketsCache = r.tickets || []; $('statTickets').textContent = String(ticketsCache.length); renderTicketList(); } catch (_) {}
  finally { ticketsListRefreshing = false; }
}, 3000);

async function loadCouncil(request = generation) {
  const {data, error} = await db.from('admin_profiles').select('id,username,rank,active');
  if (request !== generation || !currentUser) return;
  if (error) { $('accountsInfo').textContent = 'Nie udało się pobrać listy kont.'; return; }
  const root = $('accountsList'); root.replaceChildren();
  const order = ['founder','owner','head_admin','admin'];
  const accounts = (data || []).sort((a,b)=>order.indexOf(a.rank)-order.indexOf(b.rank)||a.username.localeCompare(b.username,'pl'));
  for (const account of accounts) {
    const row = document.createElement('div'); row.className='account-row';
    const nick = document.createElement('strong'); nick.textContent=account.username;
    const rank = document.createElement('small'); rank.textContent=`${labels[account.rank]} · ${account.active?'Aktywne':'Nieaktywne'}`;
    const right=document.createElement('div'); right.className='council-actions'; right.append(rank); row.append(nick,right);
    if(currentRank==='founder' && account.rank!=='founder' && account.id!==currentUser.id){
      const edit=document.createElement('button'); edit.type='button'; edit.textContent='Edytuj'; edit.onclick=()=>editCouncil(account);
      const remove=document.createElement('button'); remove.type='button'; remove.textContent='Usuń'; remove.className='council-danger'; remove.onclick=async()=>{if(confirm(`Odebrać dostęp administracyjny użytkownikowi ${account.username}? Konto logowania pozostanie.`)) await saveCouncil({target_id:account.id,operation:'remove'});}; right.append(edit,remove);
    } root.append(row);
  }
  root.hidden=false; $('statAdmins').textContent=String(accounts.length);
}
async function saveCouncil(args){
  const {error}=await db.rpc('manage_council_profile',args);
  if(error){alert(error.message);return false;} await loadCouncil();return true;
}
function editCouncil(account){
 const dialog=$('councilEdit'); $('councilNick').value=account.username; $('councilRank').value=account.rank; $('councilActive').checked=account.active;
 $('councilForm').onsubmit=async e=>{e.preventDefault();const button=$('councilSave');button.disabled=true;try{if(await saveCouncil({target_id:account.id,operation:'edit',new_username:$('councilNick').value.trim(),new_rank:$('councilRank').value,new_active:$('councilActive').checked}))dialog.close();}finally{button.disabled=false;}}; dialog.showModal();
}

// Centralny status rekrutacji — uprawnienia sprawdza również baza.
let gateAdminOpen = null;
async function loadWhitelistGate(){
 const b=$('wlGateToggle'), label=$('wlGateAdminStatus');
 b.hidden=!['founder','owner'].includes(currentRank);b.disabled=true;
 try{const {data,error}=await db.rpc('get_whitelist_open');if(error||typeof data!=='boolean')throw error||new Error('Nieprawidłowy status');gateAdminOpen=data;label.textContent=data?'● Whitelist otwarta':'● Whitelist zamknięta';label.style.color=data?'#87dcb5':'#ff646e';b.textContent=data?'Zamknij whitelistę':'Otwórz whitelistę';b.disabled=false;}catch(e){gateAdminOpen=null;label.textContent='Status niedostępny';$('wlGateAdminMessage').textContent=e.message;}
}
$('wlGateToggle').addEventListener('click',async()=>{
 if(!['founder','owner'].includes(currentRank)||gateAdminOpen===null)return;
 const next=!gateAdminOpen;if(!confirm(next?'Otworzyć whitelistę?':'Zamknąć whitelistę?'))return;
 const b=$('wlGateToggle');b.disabled=true;
 try{const {error}=await db.rpc('set_whitelist_open',{p_open:next});if(error)throw error;$('wlGateAdminMessage').textContent='Status zapisany.';}catch(e){$('wlGateAdminMessage').textContent=e.message;}finally{await loadWhitelistGate();}
});

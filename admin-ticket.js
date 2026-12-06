"use strict";
const PROJECT_URL = 'https://mhfxmsdfbxlwzdrruhsx.supabase.co';
const KEY = 'sb_publishable_Qwp-roJHN7XOu3gZFEHXMg_iNxm5rqr';
const db = window.supabase.createClient(PROJECT_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
const el = id => document.getElementById(id);
const id = new URLSearchParams(location.search).get('id');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let ticket = null, signature = '', busy = false, fetching = false;
let currentAdminId = null;
const rankNames = { founder: 'Założyciel', owner: 'Właściciel', head_admin: 'Head Administrator', admin: 'Administrator' };
function renderAssignment(t) {
    const name = el('assignmentName'), details = el('assignmentDetails');
    if (!t.assigned_admin) { name.textContent = 'Nieprzypisane'; details.textContent = 'Ticket oczekuje na przejęcie'; }
    else {
        name.textContent = t.assigned_admin_name || (t.assigned_admin === currentAdminId ? 'Ty (aktualny administrator)' : 'Administrator');
        const rank = t.assigned_admin_rank ? (rankNames[t.assigned_admin_rank] || t.assigned_admin_rank) : '';
        const when = t.assigned_at ? 'Przejęto: ' + fmt(t.assigned_at) : 'Data przejęcia niedostępna';
        details.textContent = [rank, when].filter(Boolean).join(' · ');
    }
    el('assign').hidden = !!t.assigned_admin && t.assigned_admin === currentAdminId;
    el('unassign').hidden = !t.assigned_admin;
}

const fmt = d => new Date(d).toLocaleString('pl-PL');
function message(s) { el('feedback').textContent = s }
async function api(action, extra = {}) {
    const { data, error } = await db.auth.getSession(); if (error || !data.session?.access_token) throw Error('Sesja wygasła. Zaloguj się ponownie.');
    const res = await fetch(`${PROJECT_URL}/functions/v1/tickets-service`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${data.session.access_token}` }, body: JSON.stringify({ action, ticket_id: id, ...extra }) });
    const json = await res.json(); if (!res.ok || !json.success) throw Error(json.error || 'Błąd serwera.'); return json;
}
function render(t, msgs, force = false) {
    const previous = ticket; ticket = t;
    el('number').textContent = 'TICKET #' + t.ticket_number;
    el('subject').textContent = t.subject;
    el('meta').textContent = `${t.minecraft_nick} · Discord: ${t.discord_name} · ${t.category} · Utworzono ${fmt(t.created_at)}`;
    if (!previous || force) { el('status').value = t.status; el('priority').value = t.priority }
    renderAssignment(t);
    el('replyForm').hidden = t.status === 'closed'; el('closedNotice').hidden = t.status !== 'closed';
    const sig = JSON.stringify((msgs || []).map(m => [m.id, m.content, m.created_at])); if (sig === signature) return; signature = sig;
    const container = el('messages'), atBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 110; container.replaceChildren();
    for (const m of msgs || []) { const article = document.createElement('article'); article.className = 'bubble' + (m.sender_type === 'admin' ? ' admin' : ''); const head = document.createElement('div'); head.className = 'bubble-head'; const name = document.createElement('strong'); name.textContent = m.sender_name || 'Wysoka Rada'; const date = document.createElement('time'); date.textContent = fmt(m.created_at); const body = document.createElement('p'); body.textContent = m.content; head.append(name, date); article.append(head, body); container.append(article) }
    el('messageCount').textContent = `${(msgs || []).length} wiadomości`; if (atBottom) container.scrollTop = container.scrollHeight;
}
async function refresh(silent = false) { if (fetching || busy) return; fetching = true; try { const r = await api('admin_get'); render(r.ticket, r.messages); if (!silent) message('Zaktualizowano.') } catch (e) { if (!silent) message(e.message) } finally { fetching = false } }
async function mutate(action, data = {}) { if (busy) return false; busy = true; for (const b of document.querySelectorAll('button')) b.disabled = true; try { const r = await api(action, data); render(r.ticket, r.messages, true); message('Zapisano.'); return true } catch (e) { message(e.message); return false } finally { busy = false; for (const b of document.querySelectorAll('button')) b.disabled = false } }
async function init() {
    if (!uuid.test(id || '')) { el('gate').textContent = 'Nieprawidłowy identyfikator zgłoszenia.'; return }
    try { const { data } = await db.auth.getUser(); currentAdminId = data.user?.id || null; if (!data.user) throw Error('Zaloguj się w panelu Wysokiej Rady.'); const r = await api('admin_get'); el('gate').hidden = true; el('app').hidden = false; render(r.ticket, r.messages, true) } catch (e) { el('gate').textContent = e.message + ' Wróć do panelu i zaloguj się.'; return }
    el('save').addEventListener('click', () => mutate('admin_update', { status: el('status').value, priority: el('priority').value }));
    el('assign').addEventListener('click', () => mutate('admin_update', { assign_to_me: true }));
    el('unassign').addEventListener('click', () => mutate('admin_update', { unassign: true }));
    el('refresh').addEventListener('click', () => refresh());
    el('replyForm').addEventListener('submit', async e => { e.preventDefault(); const content = el('reply').value.trim(); if (!content) return; const ok = await mutate('admin_reply', { message: content, anonymous_admin: el('anonymous').checked }); if (ok) el('reply').value = '' });
    setInterval(() => { if (!document.hidden) refresh(true) }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(true); });
    window.addEventListener('focus', () => refresh(true));
}
init();

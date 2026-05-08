 const API = "http://127.0.0.1:8000";

function go(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  scrollTo(0, 0);

  const submitResult = document.getElementById('submit-result');
  if (submitResult) submitResult.style.display = 'none';
  const trackInline = document.getElementById('track-inline');
  if (trackInline) trackInline.style.display = 'none';
  const inlineStatus = document.getElementById('inline-status');
  if (inlineStatus) inlineStatus.style.display = 'none';
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

async function submitTicket() {
  const title   = document.getElementById('s-title').value.trim();
  const problem = document.getElementById('s-problem').value.trim();
  const loc     = document.getElementById('s-loc').value.trim() || 'NA';
  const name    = document.getElementById('s-name').value.trim() || 'user';

  if (!title || !problem) { toast('Please fill Title and Problem!'); return; }

  const btn = document.getElementById('submit-btn');
  btn.textContent = 'Submitting...';
  btn.disabled = true;

  try {
    const res  = await fetch(`${API}/tickets?title=${encodeURIComponent(title)}&problem=${encodeURIComponent(problem)}&location=${encodeURIComponent(loc)}&name=${encodeURIComponent(name)}`, { method: 'POST' });
    const data = await res.json();
    const box  = document.getElementById('submit-result');

    box.style.display = 'block';

    if (data.category === 'private') {
      box.className = 'result-box result-red';
      document.getElementById('r-tid').textContent  = '❌ Ticket Rejected';
      document.getElementById('r-note').textContent = 'Your issue is not related to a public or government service.';
      document.getElementById('track-inline').style.display = 'none';
    } else {
      box.className = 'result-box result-green';
      document.getElementById('r-tid').textContent  = '🎫 ' + data.ticket_id;
      document.getElementById('r-note').textContent = 'Ticket submitted! Track status below or save your ID.';
      document.getElementById('inline-tid').value   = data.ticket_id;
      document.getElementById('track-inline').style.display = 'block';
      ['s-title', 's-problem', 's-loc', 's-name'].forEach(i => document.getElementById(i).value = '');
    }
  } catch(e) { toast('Cannot connect to server!'); }
  finally { btn.textContent = 'Submit Grievance'; btn.disabled = false; }
}

async function trackInline() {
  const id = document.getElementById('inline-tid').value.trim();
  document.getElementById('inline-status').style.display = 'block';
  await fillStatus(id, 'is-id', 'is-badge', 'is-title', 'is-prob');
}

async function checkTicket() {
  const id = document.getElementById('c-tid').value.trim();
  if (!id) { toast('Please enter a Ticket ID!'); return; }
  document.getElementById('s-card').style.display = 'block';
  await fillStatus(id, 's-id', 's-badge', 's-title-text', 's-prob');
}

async function fillStatus(id, elId, elBadge, elTitle, elProb) {
  try {
    const res = await fetch(`${API}/ticket/${id}`);

    if (res.status === 404) {
      document.getElementById(elId).textContent    = id;
      document.getElementById(elBadge).textContent = 'Not Found';
      document.getElementById(elBadge).className   = 'badge b-private';
      document.getElementById(elTitle).textContent = '';
      document.getElementById(elProb).textContent  = 'No ticket found with this ID.';
      return;
    }

    const d = await res.json();
    document.getElementById(elId).textContent    = d.id;
    document.getElementById(elTitle).textContent = d.title;
    document.getElementById(elProb).textContent  = d.problem;

    const badge = document.getElementById(elBadge);
    const statusMap = {
      'closed':      ['✓ Completed',  'badge b-done'],
      'in_progress': ['In Progress',  'badge b-progress'],
      'private':     ['Rejected',     'badge b-private'],
    };
    const [text, cls] = statusMap[d.status] || ['Under Review', 'badge b-review'];
    badge.textContent = text;
    badge.className   = cls;

  } catch(e) { toast('Cannot connect to server!'); }
}

function showAdminLogin() {
  document.getElementById('adminScreen').classList.add('active');
  document.getElementById('a-err').style.display = 'none';
  document.getElementById('a-user').value = '';
  document.getElementById('a-pass').value = '';
}

function hideAdmin() {
  document.getElementById('adminScreen').classList.remove('active');
}

async function adminLogin() {
  const u = document.getElementById('a-user').value;
  const p = document.getElementById('a-pass').value;
  try {
    const res  = await fetch(`${API}/admin/login?username=${encodeURIComponent(u)}&password=${encodeURIComponent(p)}`, { method: 'POST' });
    const data = await res.json();
    if (data.status === 'success') { hideAdmin(); go('page-admin'); loadTickets(); }
    else document.getElementById('a-err').style.display = 'block';
  } catch(e) { toast('Server not reachable!'); }
}

async function loadTickets() {
  try {
    const data = await (await fetch(`${API}/admin/tickets`)).json();
    render('t-high', data.filter(t => t.priority === 'high'   && t.category === 'public'));
    render('t-med',  data.filter(t => t.priority === 'medium' && t.category === 'public'));
    render('t-low',  data.filter(t => t.priority === 'low'    && t.category === 'public'));
    render('t-priv', data.filter(t => t.category === 'private'), true);
  } catch(e) { toast('Could not load tickets!'); }
}

function render(id, tickets, isPrivate = false) {
  const el = document.getElementById(id);
  if (!tickets.length) { el.innerHTML = '<div class="empty">No tickets</div>'; return; }

  el.innerHTML = tickets.map(t => `
    <div class="a-ticket ${t.status === 'closed' ? 'done' : ''}">
      <div class="a-info">
        <div class="a-id">${t.id} · <span style="font-weight:400;color:#888">${t.name || 'user'}</span> · <span style="color:#c0392b;font-weight:600">📍 ${t.location || 'NA'}</span></div>
        <div class="a-title">${t.title}</div>
        <div class="a-prob">${t.problem}</div>
      </div>
      <div class="a-actions">
        ${isPrivate
          ? '<div style="font-size:0.75rem;color:#aaa">Rejected</div>'
          : t.status === 'closed'
            ? '<div class="done-tag">✓ Done</div>'
            : `
              ${t.status === 'staging'     ? `<button class="btn btn-sm" style="background:#e2e3f3;color:#4a4a9a" onclick="move('${t.id}','in_progress')">Start</button>` : ''}
              ${t.status === 'in_progress' ? `<button class="btn btn-sm" style="background:#eaf4ef;color:#1e6f4e" onclick="move('${t.id}','closed')">Done</button>` : ''}
              ${t.priority !== 'high' ? `<button class="btn btn-sm" style="background:#fdecea;color:#c0392b" onclick="movePriority('${t.id}','high')">↑ High</button>` : ''}
              ${t.priority !== 'medium' ? `<button class="btn btn-sm" style="background:#fef5e7;color:#e67e22" onclick="movePriority('${t.id}','medium')">→ Med</button>` : ''}
              ${t.priority !== 'low'  ? `<button class="btn btn-sm" style="background:#f5f5f5;color:#555"    onclick="movePriority('${t.id}','low')">↓ Low</button>`  : ''}
            `
        }
      </div>
    </div>`).join('');
}

async function move(id, status) {
  try { await fetch(`${API}/admin/tickets/${id}?status=${status}`, { method: 'PATCH' }); toast('✓ Status updated'); loadTickets(); }
  catch(e) { toast('Update failed!'); }
}

async function movePriority(id, priority) {
  try { await fetch(`${API}/admin/tickets/${id}?priority=${priority}`, { method: 'PATCH' }); toast('✓ Priority changed'); loadTickets(); }
  catch(e) { toast('Update failed!'); }
}

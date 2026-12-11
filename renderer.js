(function () {
  var tasks = [], filter = 'all', DAY = 864e5;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dueAt(t) { return t.d ? new Date(t.d + 'T' + (t.h || '09:00')).getTime() : null; }
  function fdate(t) {
    var p = t.d.split('-');
    var s = new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return t.h ? s + ', ' + t.h : s;
  }
  function fnext(ms) { return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
  function save() { localStorage.setItem('tasks-app-data', JSON.stringify(tasks)); }
  function msg(s) { $('msg').textContent = s; setTimeout(function () { if ($('msg').textContent === s) $('msg').textContent = ''; }, 5000); }
  $('today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  function render() {
    var open = tasks.filter(function (t) { return !t.x; }).length;
    $('count').textContent = open + ' open, ' + (tasks.length - open) + ' done';
    $('clear').hidden = tasks.length === open;
    var v = tasks.filter(function (t) { return filter === 'all' || (filter === 'open' ? !t.x : t.x); });
    v.sort(function (a, b) { return (a.x - b.x) || (b.u - a.u) || ((dueAt(a) || 9e15) - (dueAt(b) || 9e15)); });
    if (!v.length) {
      $('list').innerHTML = '<li class="empty">' + (filter === 'done' ? 'Nothing completed yet.' : 'Nothing here yet. Type your first task above.') + '</li>';
      return;
    }
    var now = Date.now();
    $('list').innerHTML = v.map(function (t) {
      var bits = [], da = dueAt(t);
      if (t.d) bits.push((da < now && !t.x ? '<span class="late">Overdue</span> · ' : 'Due ') + fdate(t));
      if (t.rep && !t.x && t.next) bits.push('Reminder every 2 days, next ' + fnext(t.next));
      return '<li data-id="' + Number(t.id) + '" class="' + (t.x ? 'done' : '') + '">' +
        '<button class="ck" role="checkbox" aria-checked="' + !!t.x + '" aria-label="Mark done"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2.5 7.5l3 3 6-7"/></svg></button>' +
        '<div class="body"><span class="t' + (t.u && !t.x ? ' u' : '') + '">' + esc(t.t) + '</span>' + (bits.length ? '<div class="meta">' + bits.join(' · ') + '</div>' : '') + '</div>' +
        '<button class="del" aria-label="Delete task">Delete</button></li>';
    }).join('');
  }

  function tog(id) { $(id).onclick = function () { this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') !== 'true'); }; }
  tog('rep'); tog('urg');

  $('form').onsubmit = function (e) {
    e.preventDefault();
    var v = $('txt').value.trim(); if (!v) return;
    var t = { id: Date.now(), t: v, d: $('due').value, h: $('tm').value, u: $('urg').getAttribute('aria-pressed') === 'true', x: false, rep: $('rep').getAttribute('aria-pressed') === 'true', next: 0, duen: false };
    if (t.rep) t.next = Date.now() + 2 * DAY;
    var da = dueAt(t); if (da && da <= Date.now()) t.duen = true;
    tasks.push(t); $('txt').value = ''; $('due').value = ''; $('tm').value = '';
    save(); render(); $('txt').focus();
  };
  $('nav').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filter = b.dataset.f;
    [].forEach.call($('nav').children, function (x) { x.setAttribute('aria-current', x === b); });
    render();
  };
  $('clear').onclick = function () { tasks = tasks.filter(function (t) { return !t.x; }); save(); render(); };
  $('list').onclick = function (e) {
    var li = e.target.closest('li[data-id]'); if (!li) return;
    var id = Number(li.dataset.id), t = tasks.filter(function (k) { return Number(k.id) === id; })[0]; if (!t) return;
    if (e.target.closest('.ck')) {
      t.x = !t.x; if (!t.x && t.rep) t.next = Date.now() + 2 * DAY;
      li.classList.toggle('done', t.x); li.querySelector('.ck').setAttribute('aria-checked', t.x);
      save(); setTimeout(render, 450);
    } else if (e.target.closest('.del')) {
      tasks = tasks.filter(function (k) { return Number(k.id) !== id; }); save(); render();
    }
  };
  $('list').ondblclick = function (e) {
    var s = e.target.closest('.t'); if (!s) return;
    var id = Number(s.closest('li').dataset.id), t = tasks.filter(function (k) { return Number(k.id) === id; })[0]; if (!t) return;
    var i = document.createElement('input'); i.className = 'edit'; i.value = t.t; i.maxLength = 140; i.setAttribute('aria-label', 'Edit task');
    s.replaceWith(i); i.focus(); i.select(); var done = false;
    function fin(ok) { if (done) return; done = true; if (ok && i.value.trim()) t.t = i.value.trim(); save(); render(); }
    i.onkeydown = function (k) { if (k.key === 'Enter') fin(true); if (k.key === 'Escape') fin(false); };
    i.onblur = function () { fin(true); };
  };

  function testNotification() {
    if (!('Notification' in window)) return msg('This browser does not support notifications.');
    if (Notification.permission === 'granted') new Notification('Test reminder', { body: 'Notifications are working.' });
    else Notification.requestPermission().then(function (p) {
      if (p === 'granted') new Notification('Test reminder', { body: 'Notifications are working.' });
      else msg('Notifications were not enabled.');
      updateNotificationLabel();
    });
  }
  function updateNotificationLabel() {
    $('login').textContent = 'Notifications: ' + (('Notification' in window && Notification.permission === 'granted') ? 'on' : 'off');
  }
  $('test').onclick = testNotification;
  $('login').onclick = function () {
    if (!('Notification' in window)) return msg('This browser does not support notifications.');
    Notification.requestPermission().then(updateNotificationLabel);
  };
  $('exp').onclick = function () {
    var blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'tasks-backup.json'; a.click(); URL.revokeObjectURL(url); msg('Backup downloaded.');
  };
  $('imp').onclick = function () { $('backupFile').click(); };
  $('backupFile').onchange = function () {
    var file = this.files && this.files[0]; if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var d = JSON.parse(reader.result);
        if (!Array.isArray(d) || d.some(function (t) { return !t || typeof t.t !== 'string'; })) throw new Error('invalid');
        tasks = d; save(); render(); msg(tasks.length + ' tasks imported.');
      } catch (_) { msg('That file is not a valid tasks backup.'); }
      $('backupFile').value = '';
    };
    reader.readAsText(file);
  };

  try { var stored = JSON.parse(localStorage.getItem('tasks-app-data') || 'null'); tasks = Array.isArray(stored) ? stored : null; } catch (_) { tasks = null; }
  if (!tasks) {
    var n = Date.now();
    tasks = [
      { id: 1, t: 'Add project write-ups to the portfolio site', d: '', h: '', u: true, x: false, rep: true, next: n + 2 * DAY, duen: false },
      { id: 2, t: 'Update CV', d: '', h: '', u: false, x: false, rep: true, next: n + 2 * DAY, duen: false }
    ];
    save();
  }
  updateNotificationLabel(); render();

  // Browser reminders run while this page is open; browsers may suspend background tabs.
  function checkReminders() {
    var now = Date.now(), dirty = false;
    tasks.forEach(function (t) {
      if (t.x || !t.d) return;
      var due = dueAt(t);
      if (due && !t.duen && now >= due) {
        if ('Notification' in window && Notification.permission === 'granted') new Notification('Due now', { body: t.t });
        t.duen = true; dirty = true;
      }
      if (t.rep && t.next && now >= t.next) {
        if ('Notification' in window && Notification.permission === 'granted') new Notification('Still open', { body: t.t });
        t.next = now + 2 * DAY; dirty = true;
      }
    });
    if (dirty) { save(); render(); }
  }
  checkReminders(); setInterval(checkReminders, 30000);
})();

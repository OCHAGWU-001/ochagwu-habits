/* OCHAGWU Habits — UI. Logic lives in habits-core.js (unit-tested).
   Storage: localStorage only, fully offline. Built by Isaac Ochagwu Ijachi. */
(function () {
  'use strict';
  var C = window.HabitsCore;
  var LS_KEY = 'ochagwu-habits-v1';
  var $ = function (id) { return document.getElementById(id); };

  var state = load();
  var viewKey = C.dateKey();       // day being viewed (today or a past day)
  var filter = 'All';
  var editingId = null;
  var formDays = [0, 1, 2, 3, 4, 5, 6];
  var notified = {};               // habitId+date already notified this session

  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var parsed = C.parseImport(raw);
        if (parsed.ok) return parsed.state;
      }
    } catch (e) { /* storage unavailable: run in-memory */ }
    return { habits: [] };
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(C.exportData(state))); }
    catch (e) { $('dataMsg').textContent = 'Could not save on this device (storage full or blocked). Export a backup to be safe.'; }
  }
  function todayKey() { return C.dateKey(); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDay(key) {
    var d = C.parseKey(key);
    return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* ---------------- render ---------------- */
  function render() {
    var tk = todayKey();
    if (C.diffDays(tk, viewKey) > 0) viewKey = tk; // never view the future
    var stats = C.overallStats(state, tk);
    $('todayPct').textContent = stats.todayPct + '%';
    $('ringFg').style.strokeDashoffset = String(326.7 * (1 - stats.todayPct / 100));
    $('statToday').textContent = stats.todayDone + '/' + stats.todayDue;
    $('statStreak').textContent = stats.bestCurrentStreak + ' 🔥';
    $('statWeek').textContent = stats.weekPct + '%';
    $('statChecks').textContent = String(stats.totalChecks);

    var isToday = viewKey === tk;
    $('dayTitle').textContent = isToday ? 'Today'
      : viewKey === C.addDays(tk, -1) ? 'Yesterday' : fmtDay(viewKey).split(',')[0];
    $('daySub').textContent = fmtDay(viewKey);
    $('nextDay').disabled = isToday;
    $('todayBtn').hidden = isToday;
    $('fixHint').hidden = isToday;

    renderFilters();
    renderHabits(tk);
    renderChart(tk);
    renderHeatmap(tk);
    renderCategories(tk);
    renderArchived();
    renderReminders();
  }

  function renderFilters() {
    var cats = ['All'].concat(C.CATEGORIES.filter(function (c) {
      return C.activeHabits(state).some(function (h) { return h.category === c; });
    }));
    if (cats.indexOf(filter) === -1) filter = 'All';
    $('filters').innerHTML = cats.map(function (c) {
      return '<button class="chip' + (c === filter ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
    Array.prototype.forEach.call($('filters').children, function (b) {
      b.onclick = function () { filter = b.dataset.cat; render(); };
    });
  }

  function weekDots(h, tk) {
    var letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    var out = '<div class="week" aria-label="Last 7 days">';
    for (var i = 6; i >= 0; i--) {
      var key = C.addDays(tk, -i);
      var cls = (C.isDone(h, key) ? 'hit' : '') +
        (key === tk ? ' today' : '') +
        (!C.isScheduled(h, key) ? ' off' : '');
      out += '<button class="' + cls + '" data-week="' + h.id + '|' + key +
        '" title="' + fmtDay(key) + ' — tap to ' + (C.isDone(h, key) ? 'untick' : 'tick') +
        '" aria-label="' + fmtDay(key) + '">' + letters[C.weekday(key)] + '</button>';
    }
    return out + '</div>';
  }

  function renderHabits(tk) {
    var list = C.activeHabits(state).filter(function (h) {
      return filter === 'All' || h.category === filter;
    });
    $('emptyState').hidden = state.habits.length !== 0;
    if (!list.length && state.habits.length) {
      $('habitList').innerHTML = '<p class="hint">No active habits in this category.</p>';
      return;
    }
    $('habitList').innerHTML = list.map(function (h) {
      var done = C.isDone(h, viewKey);
      var scheduled = C.isScheduled(h, viewKey);
      var streak = C.currentStreak(h, tk);
      var best = C.longestStreak(h, tk);
      var rate = C.completionRate(h, tk, 30);
      var meta = esc(h.category) +
        (scheduled ? '' : ' · not scheduled this day') +
        ' · 🔥 ' + streak + ' day' + (streak === 1 ? '' : 's') +
        ' · best ' + best + ' · ' + rate.rate + '% (30d)' +
        (h.reminder ? ' · ⏰ ' + esc(h.reminder) : '') +
        (h.note ? '<br>' + esc(h.note) : '');
      return '<div class="habit' + (done ? ' done' : '') + '" style="border-left:5px solid ' + esc(h.color) + '">' +
        '<div class="icon" aria-hidden="true">' + esc(h.icon) + '</div>' +
        '<div class="info"><div class="name">' + esc(h.name) + '</div>' +
        '<div class="meta">' + meta + '</div>' + weekDots(h, tk) + '</div>' +
        '<button class="edit-btn" data-edit="' + h.id + '" aria-label="Edit ' + esc(h.name) + '">✎</button>' +
        '<button class="check' + (done ? ' on' : '') + '" data-check="' + h.id +
        '" aria-label="' + (done ? 'Untick ' : 'Tick ') + esc(h.name) + ' for ' + fmtDay(viewKey) + '">✓</button>' +
        '</div>';
    }).join('');
    bindHabitButtons();
  }

  function bindHabitButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-check]'), function (b) {
      b.onclick = function () { toggle(b.dataset.check, viewKey); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-week]'), function (b) {
      b.onclick = function () {
        var p = b.dataset.week.split('|');
        toggle(p[0], p[1]);
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-edit]'), function (b) {
      b.onclick = function () { openModal(b.dataset.edit); };
    });
  }

  function toggle(id, key) {
    var h = state.habits.find(function (x) { return x.id === id; });
    if (!h) return;
    var r = C.toggleCheck(h, key, todayKey());
    if (!r.ok) return; // future day: silently ignore, UI never offers it
    save(); render();
  }

  function renderChart(tk) {
    var days = C.lastNDays(state, tk, 14);
    var letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    $('chart').innerHTML = days.map(function (d) {
      var hgt = d.due ? Math.max(4, d.pct) : 4;
      return '<div class="bar-col" title="' + fmtDay(d.key) + ': ' + d.done + '/' + d.due + '">' +
        '<div class="bar' + (d.done ? '' : ' zero') + '" style="height:' + hgt + '%"></div>' +
        '<span>' + letters[C.weekday(d.key)] + '</span></div>';
    }).join('');
  }

  function renderHeatmap(tk) {
    // 10 weeks ending this week, column = week, row = weekday (Sun top).
    var endSunday = C.addDays(tk, -C.weekday(tk));
    var start = C.addDays(endSunday, -63);
    var cells = '';
    for (var i = 0; i < 70; i++) {
      var key = C.addDays(start, i);
      if (C.diffDays(tk, key) > 0) { cells += '<i style="visibility:hidden"></i>'; continue; }
      var s = C.daySummary(state, key);
      var lvl = !s.done ? '' : s.pct >= 100 ? 'l3' : s.pct >= 50 ? 'l2' : 'l1';
      cells += '<i class="' + lvl + '" title="' + fmtDay(key) + ': ' + s.done + '/' + s.due + '"></i>';
    }
    $('heatmap').innerHTML = cells;
  }

  function renderCategories(tk) {
    var cats = C.categoryStats(state, tk);
    $('catStats').innerHTML = cats.length ? cats.map(function (c) {
      return '<div class="cat-row"><span class="cat-name">' + esc(c.category) + '</span>' +
        '<span class="track"><span class="fill" style="display:block;width:' + c.avgRate30 + '%"></span></span>' +
        '<span class="cat-val">' + c.avgRate30 + '% · ' + c.habits + ' habit' + (c.habits === 1 ? '' : 's') + '</span></div>';
    }).join('') : '<p class="hint">Add a habit to see category stats.</p>';
  }

  function renderArchived() {
    var arch = state.habits.filter(function (h) { return h.archived; });
    $('archivedCard').hidden = !arch.length;
    $('archivedList').innerHTML = arch.map(function (h) {
      return '<div class="archived-row"><span aria-hidden="true">' + esc(h.icon) + '</span>' +
        '<span class="grow">' + esc(h.name) + ' <span class="hint">(' + C.totalDone(h) + ' check-ins kept)</span></span>' +
        '<button class="btn small" data-restore="' + h.id + '">Restore</button></div>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('[data-restore]'), function (b) {
      b.onclick = function () {
        var h = state.habits.find(function (x) { return x.id === b.dataset.restore; });
        if (h) { h.archived = false; save(); render(); }
      };
    });
  }

  /* ---------------- reminders ---------------- */
  function renderReminders() {
    var due = C.dueReminders(state, new Date());
    var bar = $('reminderBar');
    if (!due.length) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML = '⏰ <strong>Reminder:</strong> ' +
      due.map(function (h) { return esc(h.icon) + ' ' + esc(h.name); }).join(' · ') +
      ' — still to do today.';
    due.forEach(function (h) {
      var tag = h.id + '|' + todayKey();
      if (!notified[tag] && 'Notification' in window && Notification.permission === 'granted') {
        notified[tag] = true;
        try { new Notification('OCHAGWU Habits', { body: h.icon + ' ' + h.name + ' — time for your habit!' }); }
        catch (e) { /* platform refused; in-app bar already shows it */ }
      }
    });
  }
  function notifyStatus() {
    if (!('Notification' in window)) {
      $('notifyStatus').textContent = 'System notifications are not available on this platform; in-app reminders still work.';
      $('notifyBtn').disabled = true;
    } else {
      $('notifyStatus').textContent = 'Notifications: ' + Notification.permission + '.';
    }
  }
  $('notifyBtn').onclick = function () {
    if (!('Notification' in window)) return;
    Notification.requestPermission().then(function () { notifyStatus(); renderReminders(); });
  };

  /* ---------------- add / edit ---------------- */
  function renderFormDays() {
    var letters = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    $('fDays').innerHTML = letters.map(function (l, i) {
      return '<button type="button" data-day="' + i + '" class="' +
        (formDays.indexOf(i) !== -1 ? 'on' : '') + '" aria-pressed="' +
        (formDays.indexOf(i) !== -1) + '">' + l + '</button>';
    }).join('');
    Array.prototype.forEach.call($('fDays').children, function (b) {
      b.onclick = function () {
        var d = Number(b.dataset.day);
        var i = formDays.indexOf(d);
        if (i === -1) formDays.push(d); else formDays.splice(i, 1);
        renderFormDays();
      };
    });
  }
  function openModal(id) {
    editingId = id || null;
    var h = id ? state.habits.find(function (x) { return x.id === id; }) : null;
    $('modalTitle').textContent = h ? 'Edit habit' : 'New habit';
    $('fName').value = h ? h.name : '';
    $('fIcon').value = h ? h.icon : '✅';
    if ($('fIcon').value !== (h ? h.icon : '✅')) $('fIcon').value = '✅';
    $('fCategory').value = h ? h.category : 'Health';
    $('fColor').value = h ? h.color : '#22c55e';
    $('fReminder').value = h ? h.reminder : '';
    $('fNote').value = h ? h.note : '';
    formDays = h && h.days.length ? h.days.slice() : [0, 1, 2, 3, 4, 5, 6];
    $('deleteBtn').hidden = !h;
    $('archiveBtn').hidden = !h;
    $('archiveBtn').textContent = h && h.archived ? 'Restore' : 'Archive';
    $('formMsg').textContent = '';
    renderFormDays();
    $('modal').hidden = false;
    $('fName').focus();
  }
  function closeModal() { $('modal').hidden = true; editingId = null; }

  $('addBtn').onclick = function () { openModal(null); };
  $('cancelBtn').onclick = closeModal;
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('modal').hidden) closeModal();
  });

  $('saveBtn').onclick = function () {
    var name = $('fName').value.trim();
    if (!name) { $('formMsg').textContent = 'Give your habit a name first.'; return; }
    if (!formDays.length) { $('formMsg').textContent = 'Pick at least one day to repeat on.'; return; }
    var fields = {
      name: name, icon: $('fIcon').value, category: $('fCategory').value,
      color: $('fColor').value, days: formDays.slice().sort(),
      reminder: $('fReminder').value, note: $('fNote').value.trim()
    };
    if (editingId) {
      var h = state.habits.find(function (x) { return x.id === editingId; });
      if (h) Object.assign(h, fields);
    } else {
      state.habits.push(C.sanitizeHabit(Object.assign({
        id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        createdKey: todayKey(), checks: {}, archived: false
      }, fields)));
    }
    save(); closeModal(); render();
  };
  $('archiveBtn').onclick = function () {
    var h = state.habits.find(function (x) { return x.id === editingId; });
    if (h) { h.archived = !h.archived; save(); closeModal(); render(); }
  };
  $('deleteBtn').onclick = function () {
    var h = state.habits.find(function (x) { return x.id === editingId; });
    if (h && confirm('Delete "' + h.name + '" and its whole history? This cannot be undone. ' +
        'Archive instead if you might want it back.')) {
      state.habits = state.habits.filter(function (x) { return x.id !== editingId; });
      save(); closeModal(); render();
    }
  };

  /* ---------------- day navigation ---------------- */
  $('prevDay').onclick = function () { viewKey = C.addDays(viewKey, -1); render(); };
  $('nextDay').onclick = function () {
    var n = C.addDays(viewKey, 1);
    if (C.diffDays(todayKey(), n) <= 0) { viewKey = n; render(); }
  };
  $('todayBtn').onclick = function () { viewKey = todayKey(); render(); };

  /* ---------------- sample habits ---------------- */
  $('sampleBtn').onclick = function () {
    var tk = todayKey();
    [['📚', 'Read 10 pages', 'Learning', '#38bdf8', '20:00'],
     ['🏃', 'Walk 20 minutes', 'Fitness', '#22c55e', '07:00'],
     ['💧', 'Drink 2L of water', 'Health', '#2dd4bf', '']].forEach(function (s, i) {
      state.habits.push(C.sanitizeHabit({
        id: 'sample' + Date.now().toString(36) + i, icon: s[0], name: s[1],
        category: s[2], color: s[3], reminder: s[4], days: [],
        createdKey: tk, checks: {}, archived: false, note: ''
      }));
    });
    save(); render();
  };

  /* ---------------- export / import ---------------- */
  $('exportBtn').onclick = function () {
    var text = JSON.stringify(C.exportData(state), null, 2);
    if (window.AndroidBridge && AndroidBridge.saveFile) {
      // Android WebView can't download blobs: native side saves to Downloads.
      var okSave = AndroidBridge.saveFile('ochagwu-habits-backup-' + todayKey() + '.json', text);
      $('dataMsg').textContent = okSave
        ? 'Backup saved to your Downloads folder: ' + state.habits.length + ' habit(s).'
        : 'Could not save the backup on this device.';
      return;
    }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = 'ochagwu-habits-backup-' + todayKey() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    $('dataMsg').textContent = 'Backup exported: ' + state.habits.length + ' habit(s). Keep it somewhere safe.';
  };
  $('importFile').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var r = C.parseImport(text);
      if (!r.ok) {
        $('dataMsg').textContent = 'Import failed (' + r.reason + '). Your current habits were not changed.';
        return;
      }
      if (!confirm('Import ' + r.state.habits.length + ' habit(s)? This replaces your current habits. ' +
          'Export a backup first if unsure.')) return;
      state = r.state; viewKey = todayKey();
      save(); render();
      $('dataMsg').textContent = 'Imported ' + state.habits.length + ' habit(s) successfully.';
    }).catch(function () {
      $('dataMsg').textContent = 'Could not read that file. Your current habits were not changed.';
    });
    e.target.value = '';
  });

  /* ---------------- init ---------------- */
  $('fCategory').innerHTML = C.CATEGORIES.map(function (c) {
    return '<option>' + esc(c) + '</option>';
  }).join('');
  try {
    if (!localStorage.getItem(LS_KEY + '-welcomed')) $('welcome').hidden = false;
  } catch (e) { $('welcome').hidden = false; }
  $('welcomeClose').onclick = function () {
    $('welcome').hidden = true;
    try { localStorage.setItem(LS_KEY + '-welcomed', '1'); } catch (e) {}
  };
  notifyStatus();
  render();
  // Re-check reminders + day rollover while open (midnight, reminder times).
  var lastDay = todayKey();
  setInterval(function () {
    if (todayKey() !== lastDay) { lastDay = todayKey(); viewKey = lastDay; }
    renderReminders();
  }, 30000);
})();

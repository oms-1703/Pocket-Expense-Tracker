(function () {
  var VALID_SCREENS = [
    'welcome',
    'verify',
    'personal',
    'add-update',
    'money-received',
    'money-spent',
    'fixed-expense',
    'track-expenses'
  ];

  var ENTRIES_STORAGE_KEY = 'pocket_personal_entries';
  var FIXED_RULES_STORAGE_KEY = 'pocket_personal_fixed_rules';

  function readStorageList(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeStorageList(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (e) {}
  }

  function readEntries() {
    return readStorageList(ENTRIES_STORAGE_KEY);
  }

  function writeEntries(list) {
    writeStorageList(ENTRIES_STORAGE_KEY, list);
  }

  function readFixedRules() {
    return readStorageList(FIXED_RULES_STORAGE_KEY);
  }

  function writeFixedRules(list) {
    writeStorageList(FIXED_RULES_STORAGE_KEY, list);
  }

  // Browser-persisted entries & rules (starts empty; no hard-coded amounts).
  var state = {
    demoPhone: '(555) 014-8920',
    selectedDate: '',
    entries: readEntries(),
    fixedRules: readFixedRules(),
    selectedCategory: '',
    selectedFreq: ''
  };

  function toISODate(d) {
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function getTodayISO() {
    return toISODate(new Date());
  }

  function formatINR(value) {
    var num = Number(value) || 0;
    return (
      '₹' +
      num.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    );
  }

  state.selectedDate = getTodayISO();

  try {
    var storedPhone = sessionStorage.getItem('pocket_demo_phone');
    if (storedPhone) state.demoPhone = storedPhone;
    var storedDate = sessionStorage.getItem('pocket_personal_date');
    if (storedDate) state.selectedDate = storedDate;
  } catch (e) {}

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------
  var screenViews = document.querySelectorAll('.screen-view');

  function formatDateBadge(dateStr) {
    var today = getTodayISO();
    return dateStr === today ? 'Today (' + dateStr + ')' : dateStr;
  }

  function syncScreenData(screenName) {
    if (screenName === 'verify') {
      var phoneSummary = document.getElementById('phone-summary');
      if (phoneSummary) {
        phoneSummary.textContent =
          'Prototype preview for ' + state.demoPhone + '. No real message was sent.';
      }
    }

    if (screenName === 'add-update') {
      updateDatePickerHint();
    }

    if (screenName === 'money-received') {
      var recBadge = document.getElementById('received-date-badge');
      if (recBadge) recBadge.textContent = formatDateBadge(state.selectedDate);
      var recBanner = document.getElementById('received-saved-banner');
      if (recBanner) recBanner.classList.add('hidden');
      var recSourceErr = document.getElementById('received-source-error');
      if (recSourceErr) recSourceErr.classList.add('hidden');
      var recErr = document.getElementById('received-amount-error');
      if (recErr) recErr.classList.add('hidden');
    }

    if (screenName === 'money-spent') {
      var spentBadge = document.getElementById('spent-date-badge');
      if (spentBadge) spentBadge.textContent = formatDateBadge(state.selectedDate);
      var spentBanner = document.getElementById('spent-saved-banner');
      if (spentBanner) spentBanner.classList.add('hidden');
      var spentErr = document.getElementById('spent-amount-error');
      if (spentErr) spentErr.classList.add('hidden');
      var catErr = document.getElementById('cat-error');
      if (catErr) catErr.classList.add('hidden');
    }

    if (screenName === 'fixed-expense') {
      var fixedBanner = document.getElementById('fixed-saved-banner');
      if (fixedBanner) fixedBanner.classList.add('hidden');
      var fixedErr = document.getElementById('fixed-form-error');
      if (fixedErr) fixedErr.classList.add('hidden');
      renderFixedRules();
    }

    if (screenName === 'track-expenses') {
      renderTrackExpenses();
    }
  }

  function showScreen(screenName, updateHash) {
    if (VALID_SCREENS.indexOf(screenName) === -1) {
      screenName = 'welcome';
    }

    for (var i = 0; i < screenViews.length; i++) {
      var el = screenViews[i];
      if (el.getAttribute('data-screen') === screenName) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }

    syncScreenData(screenName);

    if (updateHash !== false) {
      var targetHash = '#' + screenName;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  document.addEventListener('click', function (e) {
    var navTarget = e.target.closest('[data-nav]');
    if (!navTarget) return;

    var dest = navTarget.getAttribute('data-nav');
    if (navTarget.id === 'send-demo-code-btn') {
      saveDemoPhone();
    }
    if (
      dest === 'money-received' ||
      dest === 'money-spent' ||
      dest === 'fixed-expense'
    ) {
      saveSelectedDate();
    }
    showScreen(dest, true);
  });

  window.addEventListener('hashchange', function () {
    var hashName = (window.location.hash || '').replace(/^#/, '');
    showScreen(hashName || 'welcome', false);
  });

  // ---------------------------------------------------------------------------
  // Screen 1 & 2: Demo Sign-in Flow
  // ---------------------------------------------------------------------------
  var phoneInput = document.getElementById('phone-input');
  var fillDemoBtn = document.getElementById('fill-demo-btn');
  var codeInput = document.getElementById('code-input');
  var fillCodeBtn = document.getElementById('fill-code-btn');

  function saveDemoPhone() {
    var val = (phoneInput && phoneInput.value ? phoneInput.value : '').trim() || '(555) 014-8920';
    state.demoPhone = val;
    try {
      sessionStorage.setItem('pocket_demo_phone', val);
    } catch (e) {}
  }

  if (fillDemoBtn && phoneInput) {
    fillDemoBtn.addEventListener('click', function () {
      phoneInput.value = '(555) 014-8920';
      phoneInput.focus();
    });
  }

  if (fillCodeBtn && codeInput) {
    fillCodeBtn.addEventListener('click', function () {
      codeInput.value = '123456';
      codeInput.focus();
    });
  }

  // ---------------------------------------------------------------------------
  // Screen 4: Add Update Date & Type
  // ---------------------------------------------------------------------------
  var updateDateInput = document.getElementById('update-date-input');
  var dateHint = document.getElementById('date-hint');

  function saveSelectedDate() {
    var today = getTodayISO();
    var val = (updateDateInput && updateDateInput.value) || state.selectedDate || today;
    state.selectedDate = val;
    try {
      sessionStorage.setItem('pocket_personal_date', val);
    } catch (e) {}
  }

  function updateDatePickerHint() {
    if (!updateDateInput || !dateHint) return;
    var today = getTodayISO();
    if (!updateDateInput.value) {
      updateDateInput.value = state.selectedDate || today;
    }
    var val = updateDateInput.value || today;
    state.selectedDate = val;
    try {
      sessionStorage.setItem('pocket_personal_date', val);
    } catch (e) {}
    dateHint.textContent =
      val === today ? 'Selected: Today (' + val + ')' : 'Selected: ' + val;
  }

  if (updateDateInput) {
    updateDateInput.value = state.selectedDate || getTodayISO();
    updateDateInput.addEventListener('change', updateDatePickerHint);
    updateDatePickerHint();
  }

  // ---------------------------------------------------------------------------
  // Screen 5: Money Received
  // ---------------------------------------------------------------------------
  var receivedForm = document.getElementById('received-form');
  var receivedSourceInput = document.getElementById('received-source-input');
  var receivedSourceError = document.getElementById('received-source-error');
  var receivedAmountInput = document.getElementById('received-amount-input');
  var receivedCommentInput = document.getElementById('received-comment-input');
  var receivedAmountError = document.getElementById('received-amount-error');
  var receivedSavedBanner = document.getElementById('received-saved-banner');
  var receivedSavedSummary = document.getElementById('received-saved-summary');

  if (receivedForm) {
    receivedForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var source = (receivedSourceInput.value || '').trim();
      if (!source) {
        if (receivedSourceError) receivedSourceError.classList.remove('hidden');
        receivedSourceInput.focus();
        return;
      }
      if (receivedSourceError) receivedSourceError.classList.add('hidden');

      var amt = parseFloat(receivedAmountInput.value);
      if (isNaN(amt) || amt <= 0) {
        receivedAmountError.classList.remove('hidden');
        receivedAmountInput.focus();
        return;
      }
      receivedAmountError.classList.add('hidden');

      var comment = (receivedCommentInput.value || '').trim();
      var entries = readEntries();
      entries.push({
        id: 'rec_' + Date.now(),
        createdAt: Date.now(),
        type: 'received',
        date: state.selectedDate,
        title: source,
        amount: amt,
        comment: comment
      });
      state.entries = entries;
      writeEntries(entries);

      var dateTotal = 0;
      for (var i = 0; i < entries.length; i++) {
        if (
          entries[i].type === 'received' &&
          entries[i].date === state.selectedDate
        ) {
          dateTotal += Number(entries[i].amount) || 0;
        }
      }

      receivedSavedSummary.textContent =
        'Received total for ' + state.selectedDate + ': ' + formatINR(dateTotal);
      receivedSavedBanner.classList.remove('hidden');
      receivedSourceInput.value = '';
      receivedAmountInput.value = '';
      receivedCommentInput.value = '';
    });
  }

  // ---------------------------------------------------------------------------
  // Screen 6: Money Spent
  // ---------------------------------------------------------------------------
  var catButtons = document.querySelectorAll('.cat-btn');
  var spentForm = document.getElementById('spent-form');
  var chosenCatLabel = document.getElementById('chosen-cat-label');
  var catError = document.getElementById('cat-error');
  var spentAmountInput = document.getElementById('spent-amount-input');
  var spentCommentInput = document.getElementById('spent-comment-input');
  var spentAmountError = document.getElementById('spent-amount-error');
  var spentSavedBanner = document.getElementById('spent-saved-banner');
  var spentSavedSummary = document.getElementById('spent-saved-summary');

  for (var c = 0; c < catButtons.length; c++) {
    catButtons[c].addEventListener('click', function () {
      state.selectedCategory = this.getAttribute('data-category');
      if (catError) catError.classList.add('hidden');

      for (var j = 0; j < catButtons.length; j++) {
        catButtons[j].classList.remove('bg-brown-badge', 'border-brown-primary');
        catButtons[j].classList.add('bg-cream-card', 'border-cream-border');
      }
      this.classList.remove('bg-cream-card', 'border-cream-border');
      this.classList.add('bg-brown-badge', 'border-brown-primary');

      chosenCatLabel.textContent = state.selectedCategory;
      spentForm.classList.remove('hidden');
      spentAmountInput.focus();
    });
  }

  if (spentForm) {
    spentForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!state.selectedCategory) {
        catError.classList.remove('hidden');
        return;
      }

      var amt = parseFloat(spentAmountInput.value);
      if (isNaN(amt) || amt <= 0) {
        spentAmountError.classList.remove('hidden');
        spentAmountInput.focus();
        return;
      }
      spentAmountError.classList.add('hidden');

      var comment = (spentCommentInput.value || '').trim();
      var entries = readEntries();
      entries.push({
        id: 'spt_' + Date.now(),
        createdAt: Date.now(),
        type: 'spent',
        date: state.selectedDate,
        title: state.selectedCategory,
        amount: amt,
        comment: comment
      });
      state.entries = entries;
      writeEntries(entries);

      var dateTotal = 0;
      for (var i = 0; i < entries.length; i++) {
        if (
          entries[i].type === 'spent' &&
          entries[i].date === state.selectedDate
        ) {
          dateTotal += Number(entries[i].amount) || 0;
        }
      }

      spentSavedSummary.textContent =
        'Spent total for ' + state.selectedDate + ': ' + formatINR(dateTotal);
      spentSavedBanner.classList.remove('hidden');
      spentAmountInput.value = '';
      spentCommentInput.value = '';
    });
  }

  // ---------------------------------------------------------------------------
  // Screen 7: Fixed Expense Rules
  // ---------------------------------------------------------------------------
  var freqBtns = document.querySelectorAll('.freq-btn');
  var dayWrap = document.getElementById('day-of-month-wrap');
  var fixedForm = document.getElementById('fixed-form');
  var ruleNameInput = document.getElementById('rule-name');
  var ruleAmountInput = document.getElementById('rule-amount');
  var ruleCategorySelect = document.getElementById('rule-category');
  var ruleDayInput = document.getElementById('rule-day');
  var ruleStartInput = document.getElementById('rule-start');
  var ruleEndInput = document.getElementById('rule-end');
  var fixedFormError = document.getElementById('fixed-form-error');
  var fixedSavedBanner = document.getElementById('fixed-saved-banner');
  var rulesList = document.getElementById('rules-list');

  function resetFreqUI() {
    state.selectedFreq = '';
    for (var j = 0; j < freqBtns.length; j++) {
      freqBtns[j].classList.remove('bg-brown-badge', 'border-brown-primary', 'text-on-brown-badge');
      freqBtns[j].classList.add('bg-cream-input', 'border-cream-border', 'text-on-cream-card');
    }
    if (dayWrap) {
      dayWrap.classList.add('hidden');
      dayWrap.classList.remove('flex');
    }
  }

  for (var f = 0; f < freqBtns.length; f++) {
    freqBtns[f].addEventListener('click', function () {
      state.selectedFreq = this.getAttribute('data-freq');
      for (var j = 0; j < freqBtns.length; j++) {
        freqBtns[j].classList.remove('bg-brown-badge', 'border-brown-primary', 'text-on-brown-badge');
        freqBtns[j].classList.add('bg-cream-input', 'border-cream-border', 'text-on-cream-card');
      }
      this.classList.remove('bg-cream-input', 'border-cream-border', 'text-on-cream-card');
      this.classList.add('bg-brown-badge', 'border-brown-primary', 'text-on-brown-badge');

      if (state.selectedFreq === 'monthly') {
        dayWrap.classList.remove('hidden');
        dayWrap.classList.add('flex');
      } else {
        dayWrap.classList.add('hidden');
        dayWrap.classList.remove('flex');
      }
    });
  }

  function renderFixedRules() {
    if (!rulesList) return;
    state.fixedRules = readFixedRules();
    rulesList.innerHTML = '';

    if (state.fixedRules.length === 0) {
      var emptyMsg = document.createElement('p');
      emptyMsg.className = 'font-body text-body-md text-dark-on-surface-variant';
      emptyMsg.textContent = 'No fixed expense rules added yet.';
      rulesList.appendChild(emptyMsg);
      return;
    }

    for (var i = 0; i < state.fixedRules.length; i++) {
      var r = state.fixedRules[i];
      var card = document.createElement('div');
      card.className =
        'rounded-lg bg-cream-card text-on-cream-card p-4 flex items-center justify-between gap-3 border border-cream-border';

      var info = document.createElement('div');
      info.className = 'flex-1 min-w-0';

      var title = document.createElement('p');
      title.className = 'font-headline text-title-md text-on-cream-card';
      title.textContent = r.name;

      var cat = document.createElement('p');
      cat.className = 'font-body text-body-md text-on-cream-muted';
      cat.textContent = r.category;

      var schedText = r.frequency === 'daily' ? 'Every day' : 'Monthly on day ' + r.dayOfMonth;
      var endText = r.endDate ? ' to ' + r.endDate : '';
      var meta = document.createElement('p');
      meta.className = 'font-label text-label-sm text-on-cream-muted';
      meta.textContent = schedText + ' · From ' + r.startDate + endText;

      info.appendChild(title);
      info.appendChild(cat);
      info.appendChild(meta);

      var amt = document.createElement('span');
      amt.className = 'font-mono text-title-md text-on-cream-card tabular-nums shrink-0';
      amt.textContent = formatINR(r.amount);

      card.appendChild(info);
      card.appendChild(amt);
      rulesList.appendChild(card);
    }
  }

  if (fixedForm) {
    fixedForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (ruleNameInput.value || '').trim();
      var amt = parseFloat(ruleAmountInput.value);
      var cat = ruleCategorySelect.value;
      var start = ruleStartInput.value;
      var end = ruleEndInput.value || '';
      var dayRaw = (ruleDayInput.value || '').trim();
      var dayVal = /^\d+$/.test(dayRaw) ? parseInt(dayRaw, 10) : NaN;

      var missingMonthlyDay =
        state.selectedFreq === 'monthly' && (isNaN(dayVal) || dayVal < 1 || dayVal > 31);

      if (!name || isNaN(amt) || amt <= 0 || !cat || !state.selectedFreq || !start || missingMonthlyDay) {
        fixedFormError.textContent =
          'Please fill in expense name, amount, category, frequency, start date' +
          (state.selectedFreq === 'monthly' ? ', and day of the month (1–31).' : '.');
        fixedFormError.classList.remove('hidden');
        return;
      }

      if (end && end < start) {
        fixedFormError.textContent = 'End date cannot be earlier than start date.';
        fixedFormError.classList.remove('hidden');
        return;
      }

      fixedFormError.classList.add('hidden');
      var rules = readFixedRules();
      rules.push({
        id: 'rule_' + Date.now() + '_' + rules.length,
        createdAt: Date.now(),
        name: name,
        amount: amt,
        category: cat,
        frequency: state.selectedFreq,
        dayOfMonth: state.selectedFreq === 'monthly' ? dayVal : null,
        startDate: start,
        endDate: end
      });
      state.fixedRules = rules;
      writeFixedRules(rules);

      renderFixedRules();
      fixedSavedBanner.classList.remove('hidden');
      fixedForm.reset();
      resetFreqUI();
    });
  }

  // ---------------------------------------------------------------------------
  // Screen 8: Track Expenses
  // ---------------------------------------------------------------------------
  var fromInput = document.getElementById('range-from');
  var toInput = document.getElementById('range-to');
  var rangeHint = document.getElementById('range-hint');
  var totalReceivedEl = document.getElementById('total-received');
  var totalSpentEl = document.getElementById('total-spent');
  var entriesListEl = document.getElementById('entries-list');

  function getDateBounds() {
    var now = new Date();
    var todayStr = toISODate(now);
    var firstOfMonth = toISODate(new Date(now.getFullYear(), now.getMonth(), 1));
    var sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    return {
      todayStr: todayStr,
      firstOfMonth: firstOfMonth,
      minDateStr: toISODate(sixMonthsAgo)
    };
  }

  function initTrackRange() {
    if (!fromInput || !toInput) return;
    var bounds = getDateBounds();
    fromInput.min = bounds.minDateStr;
    fromInput.max = bounds.todayStr;
    toInput.min = bounds.minDateStr;
    toInput.max = bounds.todayStr;
    if (!fromInput.value) fromInput.value = bounds.firstOfMonth;
    if (!toInput.value) toInput.value = bounds.todayStr;
  }

  function expandFixedRules(rules, fromStr, toStr, todayStr) {
    var records = [];
    var effectiveTo = toStr < todayStr ? toStr : todayStr;
    if (!fromStr || !effectiveTo || fromStr > effectiveTo || !rules || rules.length === 0) {
      return records;
    }

    var seenIds = {};
    var startParts = fromStr.split('-').map(Number);
    var endParts = effectiveTo.split('-').map(Number);
    var cur = new Date(startParts[0], startParts[1] - 1, startParts[2]);
    var end = new Date(endParts[0], endParts[1] - 1, endParts[2]);

    while (cur <= end) {
      var curStr = toISODate(cur);
      var curDay = cur.getDate();

      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (!r || !r.startDate || curStr < r.startDate) continue;
        if (r.endDate && curStr > r.endDate) continue;

        var matches =
          r.frequency === 'daily' ||
          (r.frequency === 'monthly' && curDay === Number(r.dayOfMonth));

        if (matches) {
          var recId = r.id + '_' + curStr;
          if (!seenIds[recId]) {
            seenIds[recId] = true;
            records.push({
              id: recId,
              createdAt: Number(r.createdAt) || 0,
              type: 'spent',
              date: curStr,
              title: r.name,
              amount: Number(r.amount) || 0,
              comment: 'Fixed expense · ' + r.category
            });
          }
        }
      }
      cur.setDate(cur.getDate() + 1);
    }

    return records;
  }

  function renderTrackExpenses(changedInput) {
    if (!fromInput || !toInput || !entriesListEl) return;
    initTrackRange();

    var bounds = getDateBounds();
    var fromStr = fromInput.value || bounds.firstOfMonth;
    var toStr = toInput.value || bounds.todayStr;
    if (fromStr < bounds.minDateStr) fromStr = bounds.minDateStr;
    if (fromStr > bounds.todayStr) fromStr = bounds.todayStr;
    if (toStr < bounds.minDateStr) toStr = bounds.minDateStr;
    if (toStr > bounds.todayStr) toStr = bounds.todayStr;

    if (fromStr > toStr) {
      if (changedInput === 'from') {
        toStr = fromStr;
      } else {
        fromStr = toStr;
      }
    }

    fromInput.value = fromStr;
    toInput.value = toStr;
    rangeHint.textContent = 'Showing ' + fromStr + ' to ' + toStr;

    state.entries = readEntries();
    state.fixedRules = readFixedRules();
    var fixedRecords = expandFixedRules(state.fixedRules, fromStr, toStr, bounds.todayStr);
    var allEntries = state.entries.concat(fixedRecords);

    var filtered = [];
    var recTotal = 0;
    var spentTotal = 0;

    for (var i = 0; i < allEntries.length; i++) {
      var item = allEntries[i];
      if (item.date >= fromStr && item.date <= toStr) {
        filtered.push(item);
        if (item.type === 'received') {
          recTotal += Number(item.amount) || 0;
        } else {
          spentTotal += Number(item.amount) || 0;
        }
      }
    }

    filtered.sort(function (a, b) {
      if (a.date !== b.date) {
        return a.date < b.date ? 1 : -1;
      }
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });

    totalReceivedEl.textContent = formatINR(recTotal);
    totalSpentEl.textContent = formatINR(spentTotal);

    entriesListEl.innerHTML = '';
    if (filtered.length === 0) {
      var empty = document.createElement('p');
      empty.className =
        'font-body text-body-md text-on-cream-muted rounded-lg bg-cream-card p-4 border border-cream-border';
      empty.textContent = 'No entries in this date range yet.';
      entriesListEl.appendChild(empty);
      return;
    }

    for (var j = 0; j < filtered.length; j++) {
      var entry = filtered[j];
      var isRec = entry.type === 'received';

      var row = document.createElement('article');
      row.className =
        'rounded-lg bg-cream-card text-on-cream-card p-4 flex items-start justify-between gap-3 border border-cream-border';

      var left = document.createElement('div');
      left.className = 'flex-1 min-w-0 flex flex-col gap-1';

      var dateEl = document.createElement('span');
      dateEl.className = 'font-label text-label-sm text-on-cream-muted';
      dateEl.textContent = entry.date;

      var titleEl = document.createElement('p');
      titleEl.className = 'font-headline text-title-md text-on-cream-card';
      titleEl.textContent = entry.title;

      left.appendChild(dateEl);
      left.appendChild(titleEl);

      if (entry.comment) {
        var commentEl = document.createElement('p');
        commentEl.className = 'font-body text-body-md text-on-cream-muted text-pretty';
        commentEl.textContent = entry.comment;
        left.appendChild(commentEl);
      }

      var amtEl = document.createElement('span');
      amtEl.className =
        'font-mono text-title-md tabular-nums shrink-0 ' +
        (isRec ? 'text-brown-primary' : 'text-on-cream-card');
      amtEl.textContent = (isRec ? '+' : '-') + formatINR(entry.amount);

      row.appendChild(left);
      row.appendChild(amtEl);
      entriesListEl.appendChild(row);
    }
  }

  if (fromInput && toInput) {
    initTrackRange();
    fromInput.addEventListener('change', function () {
      renderTrackExpenses('from');
    });
    toInput.addEventListener('change', function () {
      renderTrackExpenses('to');
    });
  }

  // Initial screen route
  var initialHash = (window.location.hash || '').replace(/^#/, '');
  showScreen(initialHash || 'welcome', false);
})();

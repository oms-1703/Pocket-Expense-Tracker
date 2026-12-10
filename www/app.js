(function () {
  var VALID_SCREENS = [
    'welcome',
    'pin-lock',
    'personal',
    'add-update',
    'money-received',
    'money-spent',
    'fixed-expense',
    'delete-expense',
    'track-expenses'
  ];

  var AUTH_PROFILE_STORAGE_KEY = 'pocket_auth_profile';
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

  function readAuthProfile() {
    try {
      var raw = localStorage.getItem(AUTH_PROFILE_STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed.mobile !== 'string' ||
        !/^[6-9]\d{9}$/.test(parsed.mobile) ||
        typeof parsed.pinSalt !== 'string' ||
        !parsed.pinSalt ||
        typeof parsed.pinHash !== 'string' ||
        !parsed.pinHash
      ) {
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function writeAuthProfile(profile) {
    try {
      localStorage.setItem(AUTH_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch (e) {}
  }

  function clearAuthProfile() {
    try {
      localStorage.removeItem(AUTH_PROFILE_STORAGE_KEY);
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

  // Browser/device-persisted entries & rules (starts empty; no hard-coded amounts).
  var state = {
    isUnlocked: false,
    currentScreen: 'welcome',
    selectedDate: '',
    entries: readEntries(),
    fixedRules: readFixedRules(),
    selectedCategory: '',
    selectedFreq: '',
    selectedDeleteExpenseId: null
  };

  function maskIndianMobile(mobile) {
    var clean = String(mobile || '').replace(/\D/g, '');
    if (clean.length !== 10) return '+91 ••••••••••';
    return '+91 ••••••' + clean.slice(6);
  }

  // ---------------------------------------------------------------------------
  // Local PIN Hashing (PBKDF2-SHA256 via WebCrypto, with pure-JS SHA-256 fallback)
  // ---------------------------------------------------------------------------
  function bytesToHex(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i++) {
      out += bytes[i].toString(16).padStart(2, '0');
    }
    return out;
  }

  function hexToBytes(hex) {
    var arr = new Uint8Array(hex.length / 2);
    for (var i = 0; i < arr.length; i++) {
      arr[i] = parseInt(hex.substr(i * 2, 2), 16) || 0;
    }
    return arr;
  }

  function generateSaltHex() {
    var bytes = new Uint8Array(16);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    return bytesToHex(bytes);
  }

  function sha256AsciiHex(str) {
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    var msg = unescape(encodeURIComponent(str));
    var msgLen = msg.length;
    var words = [];
    for (var i = 0; i < msgLen; i++) {
      words[i >> 2] |= (msg.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
    }
    words[msgLen >> 2] |= 0x80 << (24 - (msgLen % 4) * 8);
    var bitLen = msgLen * 8;
    var totalWords = (((msgLen + 8) >> 6) + 1) * 16;
    while (words.length < totalWords) words.push(0);
    words[totalWords - 2] = Math.floor(bitLen / 0x100000000);
    words[totalWords - 1] = bitLen >>> 0;

    function rotr(x, n) {
      return (x >>> n) | (x << (32 - n));
    }

    var W = new Array(64);
    for (var offset = 0; offset < words.length; offset += 16) {
      for (var t = 0; t < 16; t++) W[t] = words[offset + t] | 0;
      for (t = 16; t < 64; t++) {
        var s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
        var s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3];
      var e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0;
      H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0;
      H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var hex = '';
    for (var j = 0; j < 8; j++) {
      hex += (H[j] >>> 0).toString(16).padStart(8, '0');
    }
    return hex;
  }

  function fallbackStretchHex(pin, saltHex) {
    var digest = sha256AsciiHex(saltHex + ':' + pin);
    for (var i = 0; i < 4096; i++) {
      digest = sha256AsciiHex(digest + ':' + saltHex + ':' + pin);
    }
    return digest;
  }

  function hashPin(pin, saltHex, algo) {
    var useFallback = algo === 'SHA256-ITER-4096' ||
      !window.crypto ||
      !window.crypto.subtle ||
      typeof TextEncoder === 'undefined';

    if (useFallback) {
      return Promise.resolve({
        algo: 'SHA256-ITER-4096',
        hash: fallbackStretchHex(pin, saltHex)
      });
    }

    var enc = new TextEncoder();
    var saltBytes = hexToBytes(saltHex);
    return window.crypto.subtle
      .importKey('raw', enc.encode(pin), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (key) {
        return window.crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: saltBytes,
            iterations: 100000,
            hash: 'SHA-256'
          },
          key,
          256
        );
      })
      .then(function (bits) {
        return {
          algo: 'PBKDF2-SHA256-100000',
          hash: bytesToHex(new Uint8Array(bits))
        };
      });
  }

  function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
      return false;
    }
    var diff = 0;
    for (var i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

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
    var storedDate = sessionStorage.getItem('pocket_personal_date');
    if (storedDate) state.selectedDate = storedDate;
  } catch (e) {}

  // ---------------------------------------------------------------------------
  // Navigation & Auth Gate
  // ---------------------------------------------------------------------------
  var screenViews = document.querySelectorAll('.screen-view');

  function formatDateBadge(dateStr) {
    var today = getTodayISO();
    return dateStr === today ? 'Today (' + dateStr + ')' : dateStr;
  }

  function resetPinVisibility(inputId) {
    var inputEl = document.getElementById(inputId);
    if (inputEl) inputEl.type = 'password';
    var btn = document.querySelector('[data-toggle-pin="' + inputId + '"]');
    if (btn) {
      var icon = btn.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = 'visibility';
      btn.setAttribute('aria-label', 'Show PIN');
    }
  }

  function syncScreenData(screenName) {
    var profile = readAuthProfile();

    if (screenName === 'welcome') {
      resetPinVisibility('onboarding-pin-input');
      resetPinVisibility('onboarding-confirm-pin-input');
      var oPhoneErr = document.getElementById('onboarding-phone-error');
      var oPinErr = document.getElementById('onboarding-pin-error');
      var oConfirmErr = document.getElementById('onboarding-confirm-pin-error');
      if (oPhoneErr) oPhoneErr.classList.add('hidden');
      if (oPinErr) oPinErr.classList.add('hidden');
      if (oConfirmErr) oConfirmErr.classList.add('hidden');
    }

    if (screenName === 'pin-lock') {
      resetPinVisibility('lock-pin-input');
      var lockSummary = document.getElementById('lock-phone-summary');
      if (lockSummary && profile) {
        lockSummary.textContent =
          'Unlock Pocket for ' + maskIndianMobile(profile.mobile) + '.';
      }
      var lockInput = document.getElementById('lock-pin-input');
      if (lockInput) lockInput.value = '';
      var lockErr = document.getElementById('lock-pin-error');
      if (lockErr) lockErr.classList.add('hidden');
      var lockLogoutConfirm = document.getElementById('lock-logout-confirm');
      if (lockLogoutConfirm) lockLogoutConfirm.classList.add('hidden');
    }

    if (screenName === 'personal') {
      var hubPhoneBadge = document.getElementById('hub-phone-badge');
      if (hubPhoneBadge && profile) {
        hubPhoneBadge.textContent = maskIndianMobile(profile.mobile);
      }
      var hubLogoutConfirm = document.getElementById('hub-logout-confirm');
      if (hubLogoutConfirm) hubLogoutConfirm.classList.add('hidden');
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

    if (screenName === 'delete-expense') {
      state.selectedDeleteExpenseId = null;
      var delSuccess = document.getElementById('delete-success-banner');
      if (delSuccess) delSuccess.classList.add('hidden');
      var delError = document.getElementById('delete-error-banner');
      if (delError) delError.classList.add('hidden');
      var delDialog = document.getElementById('delete-confirm-dialog');
      if (delDialog) delDialog.classList.add('hidden');
      if (deleteDateInput) {
        deleteDateInput.value = state.selectedDate || getTodayISO();
      }
      renderDeleteExpenses();
    }

    if (screenName === 'track-expenses') {
      renderTrackExpenses();
    }
  }

  function resolveAuthorizedScreen(requestedScreen) {
    var profile = readAuthProfile();
    if (!profile) {
      state.isUnlocked = false;
      return 'welcome';
    }
    if (!state.isUnlocked) {
      return 'pin-lock';
    }
    if (
      VALID_SCREENS.indexOf(requestedScreen) === -1 ||
      requestedScreen === 'welcome' ||
      requestedScreen === 'pin-lock'
    ) {
      return 'personal';
    }
    return requestedScreen;
  }

  function showScreen(screenName, updateHash) {
    var requestedScreen = screenName;
    screenName = resolveAuthorizedScreen(requestedScreen);
    state.currentScreen = screenName;

    for (var i = 0; i < screenViews.length; i++) {
      var el = screenViews[i];
      if (el.getAttribute('data-screen') === screenName) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }

    syncScreenData(screenName);

    if (updateHash !== false || screenName !== requestedScreen) {
      var targetHash = '#' + screenName;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  document.addEventListener('click', function (e) {
    var toggleBtn = e.target.closest('[data-toggle-pin]');
    if (toggleBtn) {
      var targetId = toggleBtn.getAttribute('data-toggle-pin');
      var targetInput = document.getElementById(targetId);
      if (targetInput) {
        var showing = targetInput.type === 'text';
        targetInput.type = showing ? 'password' : 'text';
        var icon = toggleBtn.querySelector('.material-symbols-outlined');
        if (icon) icon.textContent = showing ? 'visibility' : 'visibility_off';
        toggleBtn.setAttribute('aria-label', showing ? 'Show PIN' : 'Hide PIN');
      }
      return;
    }

    var navTarget = e.target.closest('[data-nav]');
    if (!navTarget) return;

    var dest = navTarget.getAttribute('data-nav');
    if (
      dest === 'money-received' ||
      dest === 'money-spent' ||
      dest === 'fixed-expense' ||
      dest === 'delete-expense'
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
  // Screen 1 & 2: First-Time Onboarding, PIN Lock & Logout/Lock
  // ---------------------------------------------------------------------------
  var onboardingForm = document.getElementById('onboarding-form');
  var onboardingPhoneInput = document.getElementById('onboarding-phone-input');
  var onboardingPhoneError = document.getElementById('onboarding-phone-error');
  var onboardingPinInput = document.getElementById('onboarding-pin-input');
  var onboardingPinError = document.getElementById('onboarding-pin-error');
  var onboardingConfirmPinInput = document.getElementById('onboarding-confirm-pin-input');
  var onboardingConfirmPinError = document.getElementById('onboarding-confirm-pin-error');
  var onboardingSubmitBtn = document.getElementById('onboarding-submit-btn');

  var pinLockForm = document.getElementById('pin-lock-form');
  var lockPinInput = document.getElementById('lock-pin-input');
  var lockPinError = document.getElementById('lock-pin-error');
  var lockSubmitBtn = document.getElementById('lock-submit-btn');

  var hubLockBtn = document.getElementById('hub-lock-btn');
  var footerLockBtn = document.getElementById('footer-lock-btn');
  var hubLogoutBtn = document.getElementById('hub-logout-btn');
  var hubLogoutConfirm = document.getElementById('hub-logout-confirm');
  var hubLogoutCancel = document.getElementById('hub-logout-cancel');
  var hubLogoutProceed = document.getElementById('hub-logout-proceed');

  var lockLogoutBtn = document.getElementById('lock-logout-btn');
  var lockLogoutConfirm = document.getElementById('lock-logout-confirm');
  var lockLogoutCancel = document.getElementById('lock-logout-cancel');
  var lockLogoutProceed = document.getElementById('lock-logout-proceed');

  function bindDigitsOnly(inputEl, maxLen) {
    if (!inputEl) return;
    inputEl.addEventListener('input', function () {
      var cleaned = (this.value || '').replace(/\D/g, '').slice(0, maxLen);
      if (this.value !== cleaned) this.value = cleaned;
    });
  }

  bindDigitsOnly(onboardingPhoneInput, 10);
  bindDigitsOnly(onboardingPinInput, 4);
  bindDigitsOnly(onboardingConfirmPinInput, 4);
  bindDigitsOnly(lockPinInput, 4);

  if (onboardingForm) {
    onboardingForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var mobile = (onboardingPhoneInput.value || '').replace(/\D/g, '');
      var pin = (onboardingPinInput.value || '').replace(/\D/g, '');
      var confirmPin = (onboardingConfirmPinInput.value || '').replace(/\D/g, '');

      var valid = true;

      if (!/^[6-9]\d{9}$/.test(mobile)) {
        onboardingPhoneError.textContent =
          'Please enter a valid 10-digit Indian mobile number starting with 6–9.';
        onboardingPhoneError.classList.remove('hidden');
        if (valid) onboardingPhoneInput.focus();
        valid = false;
      } else {
        onboardingPhoneError.classList.add('hidden');
      }

      if (!/^\d{4}$/.test(pin)) {
        onboardingPinError.textContent = 'Please enter a 4-digit numeric PIN.';
        onboardingPinError.classList.remove('hidden');
        if (valid) onboardingPinInput.focus();
        valid = false;
      } else {
        onboardingPinError.classList.add('hidden');
      }

      if (!/^\d{4}$/.test(confirmPin) || pin !== confirmPin) {
        onboardingConfirmPinError.textContent =
          'PINs do not match. Please enter the same 4-digit PIN.';
        onboardingConfirmPinError.classList.remove('hidden');
        if (valid) onboardingConfirmPinInput.focus();
        valid = false;
      } else {
        onboardingConfirmPinError.classList.add('hidden');
      }

      if (!valid) return;

      if (onboardingSubmitBtn) onboardingSubmitBtn.disabled = true;
      var saltHex = generateSaltHex();
      hashPin(pin, saltHex)
        .then(function (result) {
          writeAuthProfile({
            mobile: mobile,
            countryCode: '+91',
            pinSalt: saltHex,
            pinHash: result.hash,
            hashAlgo: result.algo,
            createdAt: Date.now()
          });
          onboardingPhoneInput.value = '';
          onboardingPinInput.value = '';
          onboardingConfirmPinInput.value = '';
          state.isUnlocked = true;
          showScreen('personal', true);
        })
        .catch(function () {
          onboardingConfirmPinError.textContent =
            'Could not save your PIN locally. Please try again.';
          onboardingConfirmPinError.classList.remove('hidden');
        })
        .finally(function () {
          if (onboardingSubmitBtn) onboardingSubmitBtn.disabled = false;
        });
    });
  }

  if (pinLockForm) {
    pinLockForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var profile = readAuthProfile();
      if (!profile) {
        state.isUnlocked = false;
        showScreen('welcome', true);
        return;
      }

      var enteredPin = (lockPinInput.value || '').replace(/\D/g, '');
      if (!/^\d{4}$/.test(enteredPin)) {
        lockPinError.textContent = 'Please enter your 4-digit PIN.';
        lockPinError.classList.remove('hidden');
        lockPinInput.focus();
        return;
      }

      if (lockSubmitBtn) lockSubmitBtn.disabled = true;
      hashPin(enteredPin, profile.pinSalt, profile.hashAlgo)
        .then(function (result) {
          if (constantTimeEqual(result.hash, profile.pinHash)) {
            lockPinError.classList.add('hidden');
            lockPinInput.value = '';
            state.isUnlocked = true;
            showScreen('personal', true);
          } else {
            lockPinError.textContent = 'Incorrect PIN. Please try again.';
            lockPinError.classList.remove('hidden');
            lockPinInput.value = '';
            lockPinInput.focus();
          }
        })
        .catch(function () {
          lockPinError.textContent = 'Unable to verify PIN. Please try again.';
          lockPinError.classList.remove('hidden');
        })
        .finally(function () {
          if (lockSubmitBtn) lockSubmitBtn.disabled = false;
        });
    });
  }

  function lockApp() {
    state.isUnlocked = false;
    if (lockPinInput) lockPinInput.value = '';
    showScreen('pin-lock', true);
  }

  function logoutAccount() {
    clearAuthProfile();
    state.isUnlocked = false;
    if (lockPinInput) lockPinInput.value = '';
    if (onboardingPhoneInput) onboardingPhoneInput.value = '';
    if (onboardingPinInput) onboardingPinInput.value = '';
    if (onboardingConfirmPinInput) onboardingConfirmPinInput.value = '';
    showScreen('welcome', true);
  }

  if (hubLockBtn) hubLockBtn.addEventListener('click', lockApp);
  if (footerLockBtn) footerLockBtn.addEventListener('click', lockApp);

  if (hubLogoutBtn && hubLogoutConfirm) {
    hubLogoutBtn.addEventListener('click', function () {
      hubLogoutConfirm.classList.toggle('hidden');
    });
  }
  if (hubLogoutCancel && hubLogoutConfirm) {
    hubLogoutCancel.addEventListener('click', function () {
      hubLogoutConfirm.classList.add('hidden');
    });
  }
  if (hubLogoutProceed) {
    hubLogoutProceed.addEventListener('click', logoutAccount);
  }

  if (lockLogoutBtn && lockLogoutConfirm) {
    lockLogoutBtn.addEventListener('click', function () {
      lockLogoutConfirm.classList.toggle('hidden');
    });
  }
  if (lockLogoutCancel && lockLogoutConfirm) {
    lockLogoutCancel.addEventListener('click', function () {
      lockLogoutConfirm.classList.add('hidden');
    });
  }
  if (lockLogoutProceed) {
    lockLogoutProceed.addEventListener('click', logoutAccount);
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

  // ---------------------------------------------------------------------------
  // Screen 9: Delete Expense
  // ---------------------------------------------------------------------------
  var deleteDateInput = document.getElementById('delete-date-input');
  var deleteDateHint = document.getElementById('delete-date-hint');
  var deleteExpensesListEl = document.getElementById('delete-expenses-list');
  var deleteSuccessBanner = document.getElementById('delete-success-banner');
  var deleteSuccessSummary = document.getElementById('delete-success-summary');
  var deleteErrorBanner = document.getElementById('delete-error-banner');
  var deleteErrorSummary = document.getElementById('delete-error-summary');
  var deleteConfirmDialog = document.getElementById('delete-confirm-dialog');
  var deleteDialogCat = document.getElementById('delete-dialog-cat');
  var deleteDialogAmt = document.getElementById('delete-dialog-amt');
  var cancelDeleteBtn = document.getElementById('cancel-delete-btn');
  var confirmDeleteBtn = document.getElementById('confirm-delete-btn');

  var CATEGORY_ICONS = {
    'Food, drinks, and cafés': 'local_cafe',
    'Transport and vehicle expenses, including petrol': 'directions_car',
    'Groceries': 'shopping_basket',
    'Medicine': 'medication',
    'Fees and rent': 'receipt',
    'Clothes shopping': 'checkroom',
    'Study materials': 'menu_book',
    'Other': 'more_horiz'
  };

  function openDeleteDialog(entry) {
    if (!deleteConfirmDialog || !entry) return;
    state.selectedDeleteExpenseId = entry.id;
    if (deleteDialogCat) deleteDialogCat.textContent = entry.title;
    if (deleteDialogAmt) deleteDialogAmt.textContent = formatINR(entry.amount);
    deleteConfirmDialog.classList.remove('hidden');
  }

  function closeDeleteDialog() {
    if (deleteConfirmDialog) deleteConfirmDialog.classList.add('hidden');
    state.selectedDeleteExpenseId = null;
    renderDeleteExpenses();
  }

  function renderDeleteExpenses() {
    if (!deleteDateInput || !deleteExpensesListEl) return;
    var todayStr = getTodayISO();
    var targetDate = deleteDateInput.value || state.selectedDate || todayStr;
    deleteDateInput.value = targetDate;

    if (deleteDateHint) {
      deleteDateHint.textContent =
        targetDate === todayStr
          ? 'Showing expenses for today (' + targetDate + ')'
          : 'Showing expenses for ' + targetDate;
    }

    var all = readEntries();
    state.entries = all;
    var matches = [];
    for (var i = 0; i < all.length; i++) {
      var item = all[i];
      if (item && item.type === 'spent' && item.date === targetDate) {
        matches.push(item);
      }
    }

    deleteExpensesListEl.innerHTML = '';
    if (matches.length === 0) {
      var emptyCard = document.createElement('div');
      emptyCard.className =
        'rounded-lg bg-cream-card text-on-cream-card p-6 flex flex-col items-center text-center gap-2 border border-cream-border';

      var emptyIcon = document.createElement('span');
      emptyIcon.className = 'material-symbols-outlined text-[28px] text-on-cream-muted';
      emptyIcon.setAttribute('aria-hidden', 'true');
      emptyIcon.textContent = 'receipt_long';

      var emptyText = document.createElement('p');
      emptyText.className = 'font-body text-body-md text-on-cream-muted';
      emptyText.textContent = 'No expenses found for this date.';

      emptyCard.appendChild(emptyIcon);
      emptyCard.appendChild(emptyText);
      deleteExpensesListEl.appendChild(emptyCard);
      return;
    }

    for (var j = 0; j < matches.length; j++) {
      (function (entry) {
        var isSelected = entry.id === state.selectedDeleteExpenseId;
        var iconName = CATEGORY_ICONS[entry.title] || 'receipt';

        var card = document.createElement('button');
        card.type = 'button';
        card.setAttribute('role', 'radio');
        card.setAttribute('aria-checked', isSelected ? 'true' : 'false');
        card.setAttribute('data-expense-id', String(entry.id || ''));
        card.className =
          'delete-expense-card w-full rounded-lg p-4 flex items-center gap-3 border text-left transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent ' +
          (isSelected
            ? 'bg-brown-badge border-brown-primary text-on-cream-card'
            : 'bg-cream-card border-cream-border text-on-cream-card hover:bg-cream-hover');

        var iconWrap = document.createElement('div');
        iconWrap.className =
          'w-11 h-11 rounded-md bg-brown-badge text-on-brown-badge flex items-center justify-center shrink-0';
        var iconSpan = document.createElement('span');
        iconSpan.className = 'material-symbols-outlined text-[22px]';
        iconSpan.setAttribute('aria-hidden', 'true');
        iconSpan.textContent = iconName;
        iconWrap.appendChild(iconSpan);

        var info = document.createElement('div');
        info.className = 'flex-1 min-w-0 flex flex-col gap-0.5';

        var titleEl = document.createElement('p');
        titleEl.className = 'font-headline text-title-md text-on-cream-card truncate';
        titleEl.textContent = entry.title;

        var metaEl = document.createElement('span');
        metaEl.className = 'font-label text-label-sm text-on-cream-muted truncate';
        metaEl.textContent = entry.comment ? entry.date + ' · ' + entry.comment : entry.date;

        info.appendChild(titleEl);
        info.appendChild(metaEl);

        var right = document.createElement('div');
        right.className = 'flex items-center gap-3 shrink-0';

        var amtEl = document.createElement('span');
        amtEl.className = 'font-mono text-title-md text-on-cream-card tabular-nums';
        amtEl.textContent = formatINR(entry.amount);

        var radioEl = document.createElement('span');
        radioEl.className =
          'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ' +
          (isSelected
            ? 'border-brown-primary bg-brown-primary text-on-brown-primary'
            : 'border-on-cream-muted bg-cream-input');
        if (isSelected) {
          var checkSpan = document.createElement('span');
          checkSpan.className = 'material-symbols-outlined text-[14px]';
          checkSpan.setAttribute('aria-hidden', 'true');
          checkSpan.textContent = 'check';
          radioEl.appendChild(checkSpan);
        }

        right.appendChild(amtEl);
        right.appendChild(radioEl);

        card.appendChild(iconWrap);
        card.appendChild(info);
        card.appendChild(right);

        card.addEventListener('click', function () {
          if (deleteSuccessBanner) deleteSuccessBanner.classList.add('hidden');
          if (deleteErrorBanner) deleteErrorBanner.classList.add('hidden');
          openDeleteDialog(entry);
          renderDeleteExpenses();
        });

        deleteExpensesListEl.appendChild(card);
      })(matches[j]);
    }
  }

  if (deleteDateInput) {
    deleteDateInput.value = state.selectedDate || getTodayISO();
    deleteDateInput.addEventListener('change', function () {
      var val = deleteDateInput.value || getTodayISO();
      state.selectedDate = val;
      try {
        sessionStorage.setItem('pocket_personal_date', val);
      } catch (e) {}
      state.selectedDeleteExpenseId = null;
      if (deleteSuccessBanner) deleteSuccessBanner.classList.add('hidden');
      if (deleteErrorBanner) deleteErrorBanner.classList.add('hidden');
      if (deleteConfirmDialog) deleteConfirmDialog.classList.add('hidden');
      renderDeleteExpenses();
    });
  }

  if (cancelDeleteBtn) {
    cancelDeleteBtn.addEventListener('click', closeDeleteDialog);
  }

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', function () {
      var targetId = state.selectedDeleteExpenseId;
      if (!targetId) {
        if (deleteConfirmDialog) deleteConfirmDialog.classList.add('hidden');
        if (deleteErrorSummary) {
          deleteErrorSummary.textContent = 'No expense was selected for deletion.';
        }
        if (deleteErrorBanner) deleteErrorBanner.classList.remove('hidden');
        return;
      }

      var all = readEntries();
      var targetIndex = -1;
      for (var i = 0; i < all.length; i++) {
        if (all[i] && all[i].id === targetId && all[i].type === 'spent') {
          targetIndex = i;
          break;
        }
      }

      if (targetIndex === -1) {
        if (deleteConfirmDialog) deleteConfirmDialog.classList.add('hidden');
        state.selectedDeleteExpenseId = null;
        if (deleteSuccessBanner) deleteSuccessBanner.classList.add('hidden');
        if (deleteErrorSummary) {
          deleteErrorSummary.textContent =
            'Could not delete: the selected expense no longer exists.';
        }
        if (deleteErrorBanner) deleteErrorBanner.classList.remove('hidden');
        renderDeleteExpenses();
        return;
      }

      var deletedEntry = all[targetIndex];
      var next = [];
      for (var k = 0; k < all.length; k++) {
        if (k !== targetIndex) {
          next.push(all[k]);
        }
      }

      writeEntries(next);
      state.entries = next;
      state.selectedDeleteExpenseId = null;
      if (deleteConfirmDialog) deleteConfirmDialog.classList.add('hidden');
      if (deleteErrorBanner) deleteErrorBanner.classList.add('hidden');
      if (deleteSuccessSummary) {
        deleteSuccessSummary.textContent =
          'Deleted "' + deletedEntry.title + '" (' + formatINR(deletedEntry.amount) + ') from your tracker.';
      }
      if (deleteSuccessBanner) deleteSuccessBanner.classList.remove('hidden');

      renderTrackExpenses();
      renderDeleteExpenses();
    });
  }

  // Initial screen route (enforces onboarding on first launch, PIN lock on subsequent launches)
  var initialHash = (window.location.hash || '').replace(/^#/, '');
  var initialScreen = resolveAuthorizedScreen(initialHash || 'personal');
  showScreen(initialScreen, true);

  // Native Android hardware back-button support (no-op in standard browsers)
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener('backButton', function () {
      if (
        state.currentScreen === 'delete-expense' &&
        deleteConfirmDialog &&
        !deleteConfirmDialog.classList.contains('hidden')
      ) {
        closeDeleteDialog();
        return;
      }
      if (
        state.currentScreen === 'money-received' ||
        state.currentScreen === 'money-spent' ||
        state.currentScreen === 'fixed-expense' ||
        state.currentScreen === 'delete-expense'
      ) {
        showScreen('add-update', true);
      } else if (
        state.currentScreen === 'add-update' ||
        state.currentScreen === 'track-expenses'
      ) {
        showScreen('personal', true);
      } else {
        window.Capacitor.Plugins.App.exitApp();
      }
    });
  }
})();

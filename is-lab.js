/* ============================================================
   KPRIET Lab Usage Tracker — app.js
   State management, navigation, validation, submission
   ============================================================ */

// ── Google Apps Script Web App URL ───────────────────────────
// After deploying your Apps Script, paste the URL here:
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwq6qgFchXKME9uVIOEoLo19oqxD_daFtbhR37kkLTZsrekI0dbbHCMxvowjKy68wLSlQ/exec';
// ─────────────────────────────────────────────────────────────

// ── Global State ─────────────────────────────────────────────
const state = {
  currentPage: 1,
  // Page 1
  studentName: '',
  rollNumber: '',
  phoneNumber: '',
  dateOfUsage: '',
  selectedResource: '',
  manualResourceText: '',
  // Page 2
  purposeOfUsage: '',
  startTime: '',
  usageDuration: '',
  revenueGenerated: '',
  // Page 3
  technicianName: '',
  studentsCount: '',
};

// ── Manual text map: resource id → input id ──────────────────
const MANUAL_MAP = {
  'res-auto': 'manual-auto-input',
  'res-plc': 'manual-plc-input',
  'res-drive': 'manual-drive-input',
  'res-tools': 'manual-tools-input',
  'res-panel': 'manual-panel-input',
};
const MANUAL_WRAP_MAP = {
  'res-auto': 'manual-auto',
  'res-plc': 'manual-plc',
  'res-drive': 'manual-drive',
  'res-tools': 'manual-tools',
  'res-panel': 'manual-panel',
};

// ── Helpers ───────────────────────────────────────────────────
function $(id) { return document.getElementById(id); }

function formatDate(d) {
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-IN', { month: 'long' });
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function formatTime(d) {
  let h = d.getHours(), m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

function formatTimeForInput(d) {
  // time input needs HH:MM (24-hour)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function showError(id, msg) {
  const el = $(id);
  if (el) el.textContent = msg;
}

function clearErrors(...ids) {
  ids.forEach(id => { const el = $(id); if (el) el.textContent = ''; });
}

function markError(inputId, errId, msg) {
  const inp = $(inputId);
  if (inp) inp.classList.add('error');
  showError(errId, msg);
}

function clearFieldError(inputId, errId) {
  const inp = $(inputId);
  if (inp) inp.classList.remove('error');
  showError(errId, '');
}

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Auto-fill date
  const now = new Date();
  const dateStr = formatDate(now);
  state.dateOfUsage = dateStr;
  $('dateOfUsage').value = dateStr;

  // Set default start time (used on page 2)
  state.startTime = formatTimeForInput(now);

  // Bind resource card clicks
  document.querySelectorAll('.resource-card').forEach(card => {
    card.addEventListener('click', () => selectResource(card));
  });

  // Real-time validation on page 1 inputs
  ['studentName', 'rollNumber', 'phoneNumber'].forEach(id => {
    $(id).addEventListener('input', () => {
      state[id] = $(id).value;
      clearFieldError(id, 'err-' + id);
    });
  });

  // Page 2 inputs
  ['purposeOfUsage', 'startTime', 'usageDuration', 'revenueGenerated'].forEach(id => {
    const el = $(id);
    if (el) {
      el.addEventListener('input', () => {
        state[id] = el.value;
        if (id === 'purposeOfUsage') clearFieldError(id, 'err-' + id);
        if (id === 'usageDuration') clearFieldError(id, 'err-' + id);
      });
    }
  });

  // Page 3 inputs
  ['technicianName', 'studentsCount'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('input', () => { state[id] = el.value; });
  });

  updateProgressBar();
});

// ── Resource Selection ────────────────────────────────────────
function selectResource(card) {
  // Deselect all
  document.querySelectorAll('.resource-card').forEach(c => {
    c.classList.remove('selected');
    const wrapId = MANUAL_WRAP_MAP[c.id];
    const inputId = MANUAL_MAP[c.id];
    if (wrapId) $(wrapId).style.display = 'none';
  });

  // Select clicked
  card.classList.add('selected');
  state.selectedResource = card.dataset.resource;
  state.manualResourceText = '';

  // Show manual entry field
  const wrapId = MANUAL_WRAP_MAP[card.id];
  const inputId = MANUAL_MAP[card.id];
  if (wrapId && inputId) {
    $(wrapId).style.display = 'block';
    $(inputId).focus();
    $(inputId).addEventListener('input', () => {
      state.manualResourceText = $(inputId).value.trim();
    });
  }

  clearFieldError(null, 'err-resource');
  $('err-resource').textContent = '';
}

// ── Get final resource name ───────────────────────────────────
function getFinalResourceName() {
  if (!state.selectedResource) return '';
  const manualText = state.manualResourceText;
  if (manualText) {
    return `${state.selectedResource} — ${manualText}`;
  }
  return state.selectedResource;
}

// ── Progress Bar ──────────────────────────────────────────────
function updateProgressBar() {
  const pct = ((state.currentPage - 1) / 2 * 100) + 33.33;
  $('progressBar').style.width = Math.min(pct, 100) + '%';

  for (let i = 1; i <= 3; i++) {
    const dot = $(`dot${i}`);
    dot.classList.remove('active', 'done');
    if (i === state.currentPage) dot.classList.add('active');
    else if (i < state.currentPage) dot.classList.add('done');
  }
}

// ── Page Navigation ───────────────────────────────────────────
function showPage(num) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  $(`page${num === 4 ? 'Success' : num}`).classList.add('active');
  state.currentPage = num;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateProgressBar();
}

// ─────────────────────────────────────────────────────────────
// PAGE 1 → PAGE 2
// ─────────────────────────────────────────────────────────────
function goToPage2() {
  let valid = true;
  clearErrors('err-studentName', 'err-rollNumber', 'err-phoneNumber', 'err-resource');
  $('studentName').classList.remove('error');
  $('rollNumber').classList.remove('error');
  $('phoneNumber').classList.remove('error');

  const name = $('studentName').value.trim();
  const roll = $('rollNumber').value.trim();
  const phone = $('phoneNumber').value.trim();

  if (!name) {
    markError('studentName', 'err-studentName', 'Name is required.');
    valid = false;
  }
  if (!roll) {
    markError('rollNumber', 'err-rollNumber', 'Roll number is required.');
    valid = false;
  }
  if (!phone) {
    markError('phoneNumber', 'err-phoneNumber', 'Phone number is required.');
    valid = false;
  } else if (!/^\d{10}$/.test(phone)) {
    markError('phoneNumber', 'err-phoneNumber', 'Enter a valid 10-digit phone number.');
    valid = false;
  }
  if (!state.selectedResource) {
    $('err-resource').textContent = 'Please select a resource / machine.';
    valid = false;
  }

  if (!valid) return;

  // Persist state
  state.studentName = name;
  state.rollNumber = roll;
  state.phoneNumber = phone;

  // Auto-fill start time on page 2
  const timeInput = $('startTime');
  if (!state.startTime || !timeInput.value) {
    const now = new Date();
    state.startTime = formatTimeForInput(now);
    timeInput.value = state.startTime;
  } else {
    timeInput.value = state.startTime;
  }

  // Restore saved values
  $('purposeOfUsage').value = state.purposeOfUsage;
  $('usageDuration').value = state.usageDuration;
  $('revenueGenerated').value = state.revenueGenerated;

  showPage(2);
}

// ─────────────────────────────────────────────────────────────
// PAGE 2 → PAGE 1
// ─────────────────────────────────────────────────────────────
function goToPage1() {
  // Save page 2 state
  state.purposeOfUsage = $('purposeOfUsage').value.trim();
  state.startTime = $('startTime').value;
  state.usageDuration = $('usageDuration').value.trim();
  state.revenueGenerated = $('revenueGenerated').value.trim();

  // Restore page 1 values
  $('studentName').value = state.studentName;
  $('rollNumber').value = state.rollNumber;
  $('phoneNumber').value = state.phoneNumber;

  showPage(1);
}

// ─────────────────────────────────────────────────────────────
// PAGE 2 → PAGE 3
// ─────────────────────────────────────────────────────────────
function goToPage3() {
  let valid = true;
  clearErrors('err-purposeOfUsage', 'err-usageDuration');
  $('purposeOfUsage').classList.remove('error');
  $('usageDuration').classList.remove('error');

  const purpose = $('purposeOfUsage').value.trim();
  const duration = $('usageDuration').value.trim();

  if (!purpose) {
    markError('purposeOfUsage', 'err-purposeOfUsage', 'Purpose of usage is required.');
    valid = false;
  }
  if (!duration || isNaN(duration) || Number(duration) <= 0) {
    markError('usageDuration', 'err-usageDuration', 'Enter valid duration in minutes.');
    valid = false;
  }

  if (!valid) return;

  state.purposeOfUsage = purpose;
  state.startTime = $('startTime').value;
  state.usageDuration = duration;
  state.revenueGenerated = $('revenueGenerated').value.trim();

  // Restore page 3 values
  $('technicianName').value = state.technicianName;
  $('studentsCount').value = state.studentsCount;

  // Build summary
  buildSummary();
  showPage(3);
}

// ─────────────────────────────────────────────────────────────
// PAGE 3 → PAGE 2
// ─────────────────────────────────────────────────────────────
function goToPage2fromPage3() {
  state.technicianName = $('technicianName').value.trim();
  state.studentsCount = $('studentsCount').value.trim();

  // Restore page 2
  $('purposeOfUsage').value = state.purposeOfUsage;
  $('startTime').value = state.startTime;
  $('usageDuration').value = state.usageDuration;
  $('revenueGenerated').value = state.revenueGenerated;

  showPage(2);
}

// Fix back button on page 3
document.addEventListener('DOMContentLoaded', () => {
  const backBtns = document.querySelectorAll('#page3 .btn-outline');
  if (backBtns.length > 0) {
    backBtns[0].onclick = goToPage2fromPage3;
  }
});

// ── Build Summary ─────────────────────────────────────────────
function buildSummary() {
  const timeVal = state.startTime;
  let displayTime = timeVal;
  if (timeVal) {
    const [hh, mm] = timeVal.split(':');
    const h = parseInt(hh, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    displayTime = `${h % 12 || 12}:${mm} ${ampm}`;
  }

  const rev = state.revenueGenerated ? `₹${state.revenueGenerated}` : '—';

  const items = [
    { key: 'Date', val: state.dateOfUsage },
    { key: 'Name', val: state.studentName },
    { key: 'Roll Number', val: state.rollNumber },
    { key: 'Phone', val: state.phoneNumber },
    { key: 'Resource', val: getFinalResourceName(), full: true },
    { key: 'Purpose', val: state.purposeOfUsage, full: true },
    { key: 'Start Time', val: displayTime },
    { key: 'Duration', val: state.usageDuration + ' min' },
    { key: 'Revenue', val: rev },
  ];

  const grid = $('summaryGrid');
  grid.innerHTML = items.map(item => `
    <div class="summary-item ${item.full ? 'full' : ''}">
      <span class="summary-key">${item.key}</span>
      <span class="summary-val">${item.val || '—'}</span>
    </div>
  `).join('');
}

// ─────────────────────────────────────────────────────────────
// SUBMIT
// ─────────────────────────────────────────────────────────────
async function submitForm() {
  // Save page 3 state
  state.technicianName = $('technicianName').value.trim();
  state.studentsCount = $('studentsCount').value.trim();

  // Format start time for display
  const timeVal = state.startTime;
  let displayTime = timeVal;
  if (timeVal) {
    const [hh, mm] = timeVal.split(':');
    const h = parseInt(hh, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    displayTime = `${h % 12 || 12}:${mm} ${ampm}`;
  }

  const payload = {
    dateOfUsage: state.dateOfUsage,
    name: state.studentName,
    rollNumber: state.rollNumber,
    phoneNumber: state.phoneNumber,
    resourceName: getFinalResourceName(),
    purposeOfUsage: state.purposeOfUsage,
    startTime: displayTime,
    usageDuration: state.usageDuration,
    outcomeRevenue: state.revenueGenerated || '0',
    technicianName: state.technicianName || 'N/A',
    studentsBenefited: state.studentsCount || '0',
  };

  showLoading(true);
  $('submitBtn').disabled = true;

  try {
    if (APPS_SCRIPT_URL === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE') {
      // DEMO MODE — no real submission
      await delay(2000);
      showSuccess(payload);
    } else {
      const resp = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',         // Apps Script requires no-cors
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      // no-cors means response is opaque — assume success if no throw
      await delay(500);
      showSuccess(payload);
    }
  } catch (err) {
    showLoading(false);
    $('submitBtn').disabled = false;
    alert('Submission failed. Please check your connection and try again.\n\nError: ' + err.message);
  }
}

function showLoading(show) {
  const ov = $('loadingOverlay');
  if (show) ov.classList.add('visible');
  else ov.classList.remove('visible');
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function showSuccess(payload) {
  showLoading(false);
  $('progressBar').style.width = '100%';

  // Populate success detail card
  const details = [
    ['Name', payload.name],
    ['Resource', payload.resourceName],
    ['Date', payload.dateOfUsage],
    ['Duration', payload.usageDuration + ' minutes'],
  ];

  $('successDetails').innerHTML = details.map(([k, v]) => `
    <div class="success-detail-row">
      <strong>${k}</strong>
      <span>${v || '—'}</span>
    </div>
  `).join('');

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  $('pageSuccess').classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Reset ─────────────────────────────────────────────────────
function resetForm() {
  // Clear state
  Object.keys(state).forEach(k => { state[k] = ''; });
  state.currentPage = 1;

  // Re-set date
  const now = new Date();
  state.dateOfUsage = formatDate(now);
  state.startTime = formatTimeForInput(now);

  // Clear all inputs
  document.querySelectorAll('.field-input').forEach(inp => {
    if (!inp.readOnly) inp.value = '';
    inp.classList.remove('error');
  });
  $('dateOfUsage').value = state.dateOfUsage;

  // Clear all errors
  document.querySelectorAll('.field-error').forEach(e => e.textContent = '');

  // Deselect resources
  document.querySelectorAll('.resource-card').forEach(c => {
    c.classList.remove('selected');
    const wrapId = MANUAL_WRAP_MAP[c.id];
    if (wrapId) $(wrapId).style.display = 'none';
  });

  // Clear manual inputs
  Object.values(MANUAL_MAP).forEach(id => {
    const el = $(id);
    if (el) el.value = '';
  });

  // Reset submit button
  $('submitBtn').disabled = false;

  $('progressBar').style.width = '33.33%';
  updateProgressBar();
  showPage(1);
}

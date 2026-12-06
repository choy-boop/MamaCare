(() => {
  const $ = (id) => document.getElementById(id);
  const languageSelect = $('language');
  const dueDateInput = $('dueDate');
  const appointmentForm = $('appointmentForm');
  const appointmentList = $('appointmentList');
  const storageKeys = { appointments: 'mamacare-appointments', theme: 'mamacare-theme', language: 'mamacare-language', dueDate: 'mamacare-due-date' };
  let appointments = readStoredAppointments();

  function readStoredAppointments() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKeys.appointments) || '[]');
      return Array.isArray(saved) ? saved.filter((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.date === 'string' && typeof item.time === 'string') : [];
    } catch {
      return [];
    }
  }

  function persistAppointments() {
    try { localStorage.setItem(storageKeys.appointments, JSON.stringify(appointments)); } catch { /* Storage may be unavailable. */ }
  }

  function translate(language) {
    document.documentElement.lang = language === 'fil' ? 'fil' : 'en';
    document.querySelectorAll('[data-en][data-fil]').forEach((element) => {
      element.textContent = element.dataset[language] || element.dataset.en;
    });
    $('chatInput').placeholder = language === 'fil' ? 'Mag-type ng mensahe…' : 'Type a message…';
    $('modeDisplay').textContent = document.body.classList.contains('dark')
      ? (language === 'fil' ? 'Madilim' : 'Dark')
      : (language === 'fil' ? 'Maliwanag' : 'Light');
  }

  function updateTheme(isDark) {
    document.body.classList.toggle('dark', isDark);
    $('themeBtn').textContent = isDark ? '☀️' : '🌙';
    $('themeBtn').setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    try { localStorage.setItem(storageKeys.theme, isDark ? 'dark' : 'light'); } catch { /* Storage may be unavailable. */ }
    translate(languageSelect.value);
  }

  function parseDate(value) {
    const parts = value.split('-').map(Number);
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null;
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function updateTracker() {
    const date = parseDate(dueDateInput.value);
    const result = $('trackerResult');
    const message = $('trackerMessage');
    const fill = $('progressFill');
    const progress = document.querySelector('.progress-bar');
    if (!date) {
      result.textContent = languageSelect.value === 'fil' ? 'Ilagay ang iyong due date' : 'Enter your due date';
      message.textContent = languageSelect.value === 'fil' ? 'Dito lalabas ang impormasyon tungkol sa pagbubuntis.' : 'Your pregnancy information will appear here.';
      $('weekDisplay').textContent = '--';
      fill.style.width = '0%';
      progress.setAttribute('aria-valuenow', '0');
      return;
    }
    const today = new Date();
    const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const daysUntilDue = Math.ceil((date.getTime() - todayUtc) / 86400000);
    if (daysUntilDue > 280 || daysUntilDue < -14) {
      result.textContent = languageSelect.value === 'fil' ? 'Pakisuri ang petsa' : 'Please check the date';
      message.textContent = languageSelect.value === 'fil' ? 'Pumili ng petsang nasa loob ng makatwirang panahon ng pagbubuntis.' : 'Choose a date within a reasonable pregnancy timeframe.';
      $('weekDisplay').textContent = '--';
      fill.style.width = '0%';
      progress.setAttribute('aria-valuenow', '0');
      return;
    }
    const elapsedDays = Math.max(0, Math.min(280, 280 - daysUntilDue));
    const week = Math.min(40, Math.floor(elapsedDays / 7) + 1);
    const remainingDays = Math.max(0, daysUntilDue);
    result.textContent = languageSelect.value === 'fil' ? `Linggo ${week} ng 40` : `Week ${week} of 40`;
    message.textContent = remainingDays === 0
      ? (languageSelect.value === 'fil' ? 'Nasa takdang petsa ka na. Kumonsulta sa iyong healthcare provider.' : 'Your due date is today. Please follow your healthcare provider’s advice.')
      : (languageSelect.value === 'fil' ? `Tinatayang ${remainingDays} araw hanggang sa due date.` : `About ${remainingDays} days until your due date.`);
    $('weekDisplay').textContent = String(week);
    fill.style.width = `${(elapsedDays / 280) * 100}%`;
    progress.setAttribute('aria-valuenow', String(week));
  }

  function renderAppointments() {
    appointmentList.replaceChildren();
    appointments.sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
    $('appointmentCount').textContent = String(appointments.length);
    appointments.forEach((appointment) => {
      const row = document.createElement('div');
      row.className = 'reminder';
      const details = document.createElement('div');
      const title = document.createElement('h4');
      title.textContent = appointment.title;
      const when = document.createElement('p');
      const date = parseDate(appointment.date);
      when.textContent = `${date ? date.toLocaleDateString(languageSelect.value === 'fil' ? 'fil-PH' : 'en', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : appointment.date} · ${appointment.time}`;
      details.append(title, when);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete-btn';
      remove.textContent = languageSelect.value === 'fil' ? 'Alisin' : 'Delete';
      remove.setAttribute('aria-label', `${languageSelect.value === 'fil' ? 'Alisin' : 'Delete'} ${appointment.title}`);
      remove.addEventListener('click', () => {
        appointments = appointments.filter((item) => item.id !== appointment.id);
        persistAppointments();
        renderAppointments();
      });
      row.append(details, remove);
      appointmentList.append(row);
    });
  }

  function updateCheckout() {
    const rawTotal = Number($('orderTotal').value);
    const orderTotal = Number.isFinite(rawTotal) && rawTotal >= 0 ? rawTotal : 0;
    const isPremiumMember = $('premiumMember').checked;
    const currency = (amount) => new Intl.NumberFormat(languageSelect.value === 'fil' ? 'fil-PH' : 'en-PH', {
      style: 'currency', currency: 'PHP', minimumFractionDigits: 2
    }).format(amount);

    // Use ordered conditions so the highest applicable discount wins.
    let discountRate = 0;
    if (isPremiumMember && orderTotal >= 2000) {
      discountRate = 0.15;
    } else if (isPremiumMember) {
      discountRate = 0.10;
    } else if (orderTotal >= 3000) {
      discountRate = 0.05;
    }

    const discount = orderTotal * discountRate;
    const shipping = orderTotal >= 2000 ? 0 : 150;
    $('checkoutSubtotal').textContent = currency(orderTotal);
    $('checkoutDiscount').textContent = `−${currency(discount)} (${discountRate * 100}%)`;
    $('checkoutShipping').textContent = shipping === 0
      ? (languageSelect.value === 'fil' ? 'Libre' : 'Free')
      : currency(shipping);
    $('checkoutTotal').textContent = currency(orderTotal - discount + shipping);
  }

  function addMessage(text, isUser = false) {
    const message = document.createElement('div');
    message.className = isUser ? 'message user' : 'message';
    message.textContent = text;
    $('chatMessages').append(message);
    $('chatMessages').scrollTop = $('chatMessages').scrollHeight;
  }

  function openChat() {
    $('chatBox').classList.add('open');
    $('chatBox').setAttribute('aria-hidden', 'false');
    $('chatButton').setAttribute('aria-expanded', 'true');
    $('chatInput').focus();
  }

  $('checkoutForm').addEventListener('submit', (event) => {
    event.preventDefault();
    updateCheckout();
  });
  $('orderTotal').addEventListener('input', updateCheckout);
  $('premiumMember').addEventListener('change', updateCheckout);

  $('themeBtn').addEventListener('click', () => updateTheme(!document.body.classList.contains('dark')));
  $('bookAppointment').addEventListener('click', () => {
    $('appointments').scrollIntoView({ behavior: 'smooth' });
    $('appointmentDate').focus({ preventScroll: true });
  });
  $('emergencyBtn').addEventListener('click', () => alert(languageSelect.value === 'fil'
    ? 'Kung may agarang panganib o emerhensiya, tawagan ang lokal na emergency services o pumunta sa pinakamalapit na ospital.'
    : 'If you may be in immediate danger or have a medical emergency, contact your local emergency services or go to the nearest hospital.'));
  $('tipBtn').addEventListener('click', () => alert(languageSelect.value === 'fil'
    ? 'Uminom ng sapat na tubig, magpahinga, at sundin ang payo ng iyong healthcare provider. Iba-iba ang pangangailangan ng bawat pagbubuntis.'
    : 'Stay hydrated, rest when you can, and follow your healthcare provider’s advice. Every pregnancy is different.'));
  $('healthBtn').addEventListener('click', () => alert(languageSelect.value === 'fil'
    ? 'Para sa mga sintomas o tanong tungkol sa iyong kalusugan, kumonsulta sa doktor o midwife. Kung malubha o biglaan ang sintomas, humingi agad ng emergency care.'
    : 'For symptoms or questions about your health, contact your doctor or midwife. Seek emergency care for severe or sudden symptoms. This guide is not a diagnosis.'));
  $('openChatCard').addEventListener('click', openChat);
  $('chatButton').addEventListener('click', () => $('chatBox').classList.contains('open') ? $('closeChat').click() : openChat());
  $('closeChat').addEventListener('click', () => {
    $('chatBox').classList.remove('open');
    $('chatBox').setAttribute('aria-hidden', 'true');
    $('chatButton').setAttribute('aria-expanded', 'false');
    $('chatButton').focus();
  });

  appointmentForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const date = $('appointmentDate').value;
    const time = $('appointmentTime').value;
    const title = $('appointmentTitle').value.trim();
    if (!date || !time || !title) return;
    appointments.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, date, time, title });
    persistAppointments();
    renderAppointments();
    appointmentForm.reset();
  });

  dueDateInput.addEventListener('change', () => {
    updateTracker();
    try { localStorage.setItem(storageKeys.dueDate, dueDateInput.value); } catch { /* Storage may be unavailable. */ }
  });
  languageSelect.addEventListener('change', () => {
    translate(languageSelect.value);
    updateTracker();
    renderAppointments();
    updateCheckout();
    try { localStorage.setItem(storageKeys.language, languageSelect.value); } catch { /* Storage may be unavailable. */ }
  });

  $('chatForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('chatInput');
    const question = input.value.trim();
    if (!question) return;
    addMessage(question, true);
    input.value = '';
    const lower = question.toLocaleLowerCase();
    let response;
    if (languageSelect.value === 'fil') {
      response = /emergency|emergency|dugo|hirap huminga|matinding sakit/.test(lower)
        ? 'Kung emergency ito, tumawag sa lokal na emergency services o pumunta agad sa pinakamalapit na ospital.'
        : 'Para sa payong angkop sa iyo, kumonsulta sa iyong doktor o midwife. Makakapagbigay lamang ako ng pangkalahatang impormasyon.';
    } else {
      response = /emergency|bleed|bleeding|severe pain|trouble breathing/.test(lower)
        ? 'If this may be an emergency, contact local emergency services or go to the nearest hospital now.'
        : 'For advice specific to you, please contact your doctor or midwife. I can only share general information.';
    }
    addMessage(response);
  });

  try {
    const savedTheme = localStorage.getItem(storageKeys.theme);
    updateTheme(savedTheme === 'dark');
    const savedLanguage = localStorage.getItem(storageKeys.language);
    if (savedLanguage === 'en' || savedLanguage === 'fil') languageSelect.value = savedLanguage;
    const savedDueDate = localStorage.getItem(storageKeys.dueDate);
    if (savedDueDate) dueDateInput.value = savedDueDate;
  } catch { /* Defaults are used when storage is unavailable. */ }
  translate(languageSelect.value);
  updateTracker();
  renderAppointments();
  updateCheckout();
})();

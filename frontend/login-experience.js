(() => {
  const password = document.querySelector('#authPassword');
  if (!password) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'guest-back password-visibility';
  toggle.setAttribute('aria-controls', 'authPassword');
  toggle.setAttribute('aria-pressed', 'false');
  function updateLabel() {
    const mr = state.locale === 'mr';
    toggle.textContent = password.type === 'password' ? (mr ? 'दाखवा' : 'Show') : (mr ? 'लपवा' : 'Hide');
    toggle.setAttribute('aria-label', mr ? 'पासवर्ड दाखवा किंवा लपवा' : 'Show or hide password');
  }
  password.insertAdjacentElement('afterend', toggle);
  toggle.addEventListener('click', () => {
    const showing = password.type === 'password';
    password.type = showing ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(showing));
    updateLabel();
    password.focus();
  });
  const originalSetMode = setAuthMode;
  setAuthMode = function (mode) {
    password.type = 'password';
    toggle.setAttribute('aria-pressed', 'false');
    password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    updateLabel();
    return originalSetMode(mode);
  };
  document.querySelector('#localeToggle')?.addEventListener('click', updateLabel);
  password.autocomplete = 'current-password';
  updateLabel();

  const form = document.querySelector('#authForm');
  const phone = document.querySelector('#authPhone');
  const fields = [document.querySelector('#authFullName'), phone, password];
  function clearFieldFeedback(field) {
    const error = field?.closest('.field')?.querySelector('.field-error');
    if (error) error.textContent = '';
    field?.removeAttribute('aria-invalid');
  }
  fields.forEach(field => field?.addEventListener('input', () => clearFieldFeedback(field)));
  form.addEventListener('submit', event => {
    let first = null;
    fields.forEach(field => {
      if (!field || field.closest('[hidden]')) return;
      clearFieldFeedback(field);
      let message = '';
      if (!field.value.trim()) message = state.locale === 'mr' ? 'हे क्षेत्र भरा.' : 'Please fill in this field.';
      else if (field === phone && state.authMode !== 'admin' && !/^(?:\+91[ -]?)?[6-9][0-9]{9}$/.test(field.value.trim())) message = state.locale === 'mr' ? 'वैध १० अंकी मोबाइल नंबर टाका.' : 'Enter a valid 10-digit mobile number.';
      else if (field === password && field.value.length < field.minLength) message = state.locale === 'mr' ? `किमान ${field.minLength} अक्षरे टाका.` : `Enter at least ${field.minLength} characters.`;
      if (message) {
        field.setAttribute('aria-invalid', 'true');
        field.closest('.field').querySelector('.field-error').textContent = message;
        first ||= field;
      }
    });
    if (first) {
      event.preventDefault();
      event.stopImmediatePropagation();
      first.focus();
    }
  }, true);
})();

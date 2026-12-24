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
})();

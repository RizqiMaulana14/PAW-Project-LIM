async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const alertBox = document.getElementById('loginErrorAlert');
  const alertText = document.getElementById('loginErrorText');
  const btn = document.getElementById('btnLoginSubmit');

  if (alertBox) alertBox.classList.add('hidden');

  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i><span>Memverifikasi...</span>';
    }

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const result = await res.json();

    if (res.ok && result.success) {
      window.location.href = result.data?.redirectTo || '/katalog';
    } else {
      if (alertText) alertText.textContent = result.message || 'Login gagal.';
      if (alertBox) alertBox.classList.remove('hidden');
    }
  } catch (err) {
    if (alertText) alertText.textContent = 'Gagal terhubung ke server.';
    if (alertBox) alertBox.classList.remove('hidden');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i><span>Masuk ke Sistem</span>';
    }
  }
}

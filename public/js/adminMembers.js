function openAddMemberModal() {
  document.getElementById('modalAddMember')?.classList.remove('hidden');
}

function closeAddMemberModal() {
  document.getElementById('modalAddMember')?.classList.add('hidden');
  document.getElementById('formAddMember')?.reset();
}

async function handleCreateMember(e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('btnSubmitMember');

  const payload = {
    nama: form.nama.value.trim(),
    email: form.email.value.trim(),
    password: form.password.value
  };

  try {
    if (btn) btn.disabled = true;
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();

    if (res.ok && result.success) {
      closeAddMemberModal();
      window.location.reload();
    } else {
      alert(result.message || 'Gagal mendaftarkan member.');
    }
  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function deleteMemberAccount(id, nama) {
  if (!confirm(`Hapus akun member "${nama}"?`)) return;

  try {
    const res = await fetch(`/api/members/${id}`, { method: 'DELETE' });
    const result = await res.json();

    if (res.ok && result.success) {
      document.getElementById(`member-row-${id}`)?.remove();
    } else {
      alert(result.message || 'Gagal menghapus member.');
    }
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

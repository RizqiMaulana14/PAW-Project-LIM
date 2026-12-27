document.addEventListener('DOMContentLoaded', () => {
  fetchLiveSystemStatus();
});

async function fetchLiveSystemStatus() {
  const refreshIcon = document.getElementById('statusRefreshIcon');
  if (refreshIcon) refreshIcon.classList.add('fa-spin');

  try {
    const res = await fetch('/api/status');
    const data = await res.json();

    if (data.database && data.database.status === 'connected') {
      document.getElementById('adminDbDot').className = 'w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse';
      document.getElementById('adminDbStatusText').textContent = 'Connected';
      document.getElementById('adminDbNameText').textContent = `PostgreSQL: ${data.database.name || 'db_lim_library'}`;
    } else {
      document.getElementById('adminDbDot').className = 'w-2.5 h-2.5 rounded-full bg-rose-500';
      document.getElementById('adminDbStatusText').textContent = 'Disconnected';
    }

    document.getElementById('adminServerUptime').textContent = data.uptime || '0m';
    document.getElementById('adminTimestampText').textContent = data.timestamp || new Date().toLocaleString();
  } catch (err) {
    console.error('Error saat sinkronisasi status:', err);
  } finally {
    if (refreshIcon) {
      setTimeout(() => refreshIcon.classList.remove('fa-spin'), 400);
    }
  }
}

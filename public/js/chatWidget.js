let isAiChatOpen = false;
let isAiResponding = false;

function toggleAiChat() {
  const chatWindow = document.getElementById('aiChatWindow');
  const toggleBtn = document.getElementById('btnOpenAiChat');
  isAiChatOpen = !isAiChatOpen;

  if (isAiChatOpen) {
    chatWindow.classList.remove('scale-95', 'opacity-0', 'pointer-events-none');
    chatWindow.classList.add('scale-100', 'opacity-100', 'pointer-events-auto');
    chatWindow.setAttribute('aria-hidden', 'false');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.classList.add('hidden');
    }
    setTimeout(() => {
      document.getElementById('aiChatInput')?.focus();
    }, 200);
  } else {
    chatWindow.classList.add('scale-95', 'opacity-0', 'pointer-events-none');
    chatWindow.classList.remove('scale-100', 'opacity-100', 'pointer-events-auto');
    chatWindow.setAttribute('aria-hidden', 'true');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.classList.remove('hidden');
      toggleBtn.focus();
    }
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isAiChatOpen) {
    toggleAiChat();
  }
});

function handleQuickPrompt(text) {
  const input = document.getElementById('aiChatInput');
  if (input) {
    input.value = text;
    document.getElementById('aiChatForm')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }
}

function clearAiChatHistory() {
  const container = document.getElementById('aiChatMessages');
  if (!container) return;

  container.innerHTML = `
    <div class="flex items-start space-x-2.5">
      <div class="w-7 h-7 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 font-bold text-xs mt-0.5">
        <i class="fa-solid fa-book-sparkles"></i>
      </div>
      <div class="bg-white border border-slate-200/80 rounded-2xl rounded-tl-sm p-3.5 shadow-xs text-slate-700 leading-relaxed max-w-[85%] space-y-2">
        <p>Percakapan telah direset. Ada yang ingin Anda tanyakan seputar koleksi buku perpustakaan LIM?</p>
      </div>
    </div>
  `;
}

async function handleSendAiMessage(e) {
  e.preventDefault();
  if (isAiResponding) return;

  const input = document.getElementById('aiChatInput');
  const sendBtn = document.getElementById('btnSendAiChat');
  const typingIndicator = document.getElementById('aiTypingIndicator');
  const userMessage = input?.value?.trim();

  if (!userMessage) return;

  appendUserBubble(userMessage);
  input.value = '';
  updateCharCounter();

  isAiResponding = true;
  if (sendBtn) sendBtn.disabled = true;
  if (typingIndicator) typingIndicator.classList.remove('hidden');
  scrollChatToBottom();

  const quickPills = document.getElementById('aiQuickPills');
  if (quickPills) quickPills.style.display = 'none';

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message: userMessage })
    });

    const result = await response.json();

    if (response.ok && result.success && result.data?.reply) {
      appendAiBubble(result.data.reply);
    } else {
      appendAiBubble(result.message || 'Mohon maaf, terjadi kendala saat menghubungi asisten AI.', true);
    }
  } catch (err) {
    appendAiBubble('Gagal terhubung ke server. Periksa koneksi internet Anda atau coba beberapa saat lagi.', true);
  } finally {
    isAiResponding = false;
    if (sendBtn) sendBtn.disabled = false;
    if (typingIndicator) typingIndicator.classList.add('hidden');
    scrollChatToBottom();
    input?.focus();
  }
}

function appendUserBubble(text) {
  const container = document.getElementById('aiChatMessages');
  if (!container) return;

  const bubbleWrapper = document.createElement('div');
  bubbleWrapper.className = 'flex items-start justify-end space-x-2';
  bubbleWrapper.innerHTML = `
    <div class="bg-slate-900 text-white rounded-2xl rounded-tr-sm p-3 max-w-[85%] shadow-sm leading-relaxed text-xs">
      <p>${escapeHtml(text)}</p>
    </div>
  `;
  container.appendChild(bubbleWrapper);
  scrollChatToBottom();
}

function appendAiBubble(text, isError = false) {
  const container = document.getElementById('aiChatMessages');
  if (!container) return;

  const formattedText = escapeHtml(text).replace(/\n/g, '<br>');

  const bubbleWrapper = document.createElement('div');
  bubbleWrapper.className = 'flex items-start space-x-2.5';
  bubbleWrapper.innerHTML = `
    <div class="w-7 h-7 rounded-xl ${isError ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-blue-50 text-blue-600 border-blue-100'} flex items-center justify-center shrink-0 border font-bold text-xs mt-0.5">
      <i class="fa-solid ${isError ? 'fa-triangle-exclamation' : 'fa-robot'}"></i>
    </div>
    <div class="bg-white border ${isError ? 'border-rose-200 text-rose-700 bg-rose-50/40' : 'border-slate-200/80 text-slate-700'} rounded-2xl rounded-tl-sm p-3.5 shadow-xs leading-relaxed max-w-[85%] text-xs">
      <p>${formattedText}</p>
    </div>
  `;
  container.appendChild(bubbleWrapper);
  scrollChatToBottom();
}

function scrollChatToBottom() {
  const container = document.getElementById('aiChatMessages');
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
}

function updateCharCounter() {
  const input = document.getElementById('aiChatInput');
  const counter = document.getElementById('aiCharCount');
  if (input && counter) {
    counter.textContent = `${input.value.length}/500`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('aiChatInput');
  if (input) {
    input.addEventListener('input', updateCharCounter);
  }
});

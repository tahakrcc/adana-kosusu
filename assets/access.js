const access = $('#access');
const connection = $('#connection');
function connectionNote(message = '') {
  connection.textContent = message;
  connection.hidden = !message;
}
function modal(title, description, cancel = () => access.close()) {
  access.replaceChildren();
  line(access, title, 'h2').id = 'accessTitle';
  line(access, description);
  const feedback = line(access, '', 'p');
  feedback.setAttribute('role', 'status');
  access.oncancel = (e) => {
    e.preventDefault();
    cancel();
  };
  if (!access.open) access.showModal();
  const action = (label, fn, style = '') => {
    const b = button(label, async () => {
      feedback.textContent = '';
      try {
        await fn();
      } catch (err) {
        feedback.textContent = err.status === 400 ? err.message : 'Bağlantını kontrol edip tekrar dene.';
      }
    });
    b.className = style;
    access.append(b);
    return b;
  };
  return { action, feedback };
}
access.addEventListener('close', () => {
  if (!access.open) access.replaceChildren();
});
function copyAction(ui, label, text) {
  ui.action(label, async () => {
    try {
      await navigator.clipboard.writeText(text);
      ui.feedback.textContent = 'Kopyalandı.';
    } catch {
      let field = access.querySelector('input[readonly]');
      if (!field) {
        field = document.createElement('input');
        field.readOnly = true;
        field.value = text;
        field.setAttribute('aria-label', label);
        access.insertBefore(field, ui.feedback);
      }
      field.select();
      ui.feedback.textContent = 'Seçili metne basılı tutup kopyala.';
    }
  });
}
function cleanLink() {
  const url = new URL('/', location.origin);
  if(new URLSearchParams(location.search).get('test')==='01')url.searchParams.set('test','01');
  if(instagram||new URLSearchParams(location.search).get('utm_source')==='instagram')url.searchParams.set('utm_source','instagram');
  if (/^[A-F0-9]{8}$/.test(invitation)) url.searchParams.set('duel',invitation);
  if (/^[a-f0-9]{32}$/.test(challenge)) url.searchParams.set('race', challenge);
  return url;
}
function browserGuide(proceed) {
  const url = cleanLink();
  const again = () => location.reload();
  const go = () => {
    gameStorage.setItem('adana.igChoice', 'here');
    access.close();
    proceed();
  };
  const ui = modal(storageReady ? 'Gardaş, kaydın sende kalsın!' : 'Kayıt için izin gerekiyor',
    storageReady ? 'Daha önce oynadıysan oyunu aynı tarayıcıda aç. Kaydın Instagram’daysa burada devam et.'
      : 'Bu tarayıcı oyun kaydını saklayamıyor. Site verilerine izin ver veya bağlantıyı başka bir tarayıcıda aç.',
    storageReady ? go : () => {});
  if (instagram) {
    ui.action('Tarayıcıda aç', () => {
      ui.feedback.textContent = 'Sağ üstteki ••• menüsüne dokun ve “Tarayıcıda aç” seçeneğini seç.';
      if (/Android/i.test(navigator.userAgent) && url.protocol === 'https:') {
        location.href = 'intent://' + url.host + url.pathname + url.search +
          '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end';
      }
    }, 'primary');
  }
  copyAction(ui, 'Linki kopyala', url.href);
  ui.action(storageReady ? 'Burada devam et' : 'Tekrar dene', storageReady ? go : again, 'quiet');
}
$('#installHint').onclick = installGuide;
function installGuide() {
  if (instagram) {
    browserGuide(() => {});
    return;
  }
  const help = appleMobile ? 'Safari’de Paylaş menüsünden “Ana Ekrana Ekle”yi seç.'
    : 'Tarayıcı menüsünden “Ana ekrana ekle” veya “Uygulamayı yükle”yi seç.';
  const ui = modal('Ana ekrana ekle', 'Önce Ayarlar’dan bir kurtarma kodu al. Kısayol ayrı bir kayıt açarsa bu kodla geri dönebilirsin. ' + help);
  if (installPrompt) ui.action('Ana ekrana ekle', async () => {
    const prompt = installPrompt;
    installPrompt = null;
    await prompt.prompt();
    access.close();
  }, 'primary');
  ui.action('Tamam', () => access.close());
}
function codeDialog(kind) {
  const transfer = kind === 'transfer';
  const ui = modal(transfer ? 'Başka cihaza aktar' : 'Hesabımı yedekle',
    (transfer ? 'Aktarım kodu 10 dakika geçerli. Eski cihazında da oynayabilirsin.'
      : 'Kurtarma kodunu güvenli bir yere kaydet. Bu kodla hesabını başka bir tarayıcıda açabilirsin.') +
    ' Yeni kod oluşturursan önceki ' + (transfer ? 'aktarım' : 'kurtarma') + ' kodun geçersiz olur.');
  ui.action('Kod oluştur', async () => {
    cancel.disabled = true;
    access.oncancel = (e) => e.preventDefault();
    let code;
    try {
      await flushScores();
      ({ code } = await api('code', { kind }));
    } finally {
      cancel.disabled = false;
      access.oncancel = null;
    }
    const view = modal(transfer ? 'Aktarım kodun' : 'Kurtarma kodun',
      (transfer ? '10 dakika içinde diğer cihazda' : 'İhtiyaç duyduğunda isim ekranında') +
      ' “Hesabımı geri getir”i seç. Kod tek kullanımlık. Kimseyle paylaşma.');
    const field = document.createElement('input');
    field.readOnly = true;
    field.value = code;
    field.setAttribute('aria-label', 'Tek kullanımlık kod');
    field.onclick = () => field.select();
    access.insertBefore(field, view.feedback);
    copyAction(view, 'Kodu kopyala', code);
    view.action('Tamam', () => access.close(), 'primary');
  }, 'primary');
  const cancel = ui.action('Vazgeç', () => access.close(), 'quiet');
}
function accountSettings(body) {
  line(body, 'Hesap', 'h3');
  body.append(button('Hesabımı yedekle', () => codeDialog('backup')),
    button('Başka cihaza aktar', () => codeDialog('transfer')),
    button('Hesabımı geri getir', restoreDialog));
  if (!isInstalled()) body.append(button(instagram ? 'Tarayıcıda aç' : 'Ana ekrana ekle', installGuide));
}
function useDevice(key) {
  if (!gameStorage.setItem(storeKey, key)) throw Error('Kayıt saklanamadı.');
  localStorage.removeItem(switchKey);
  playerKey = key;
}
function restoreDialog() {
  const switching = player?.named;
  const ui = modal('Hesabımı geri getir', 'Kurtarma veya aktarım kodunu gir.' +
    (switching ? ' Bu tarayıcıda açık olan hesabın değişecek. Önce mevcut hesabını yedekle.' : ''));
  const input = document.createElement('input');
  input.placeholder = 'XXXX-XXXX-XXXX-XXXX';
  input.setAttribute('aria-label', 'Kurtarma veya aktarım kodu');
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 64;
  access.insertBefore(input, ui.feedback);
  let confirmed;
  if (switching) {
    const label = line(access, 'Mevcut hesabımı yedekledim.', 'label');
    confirmed = document.createElement('input');
    confirmed.type = 'checkbox';
    label.prepend(confirmed);
  }
  const submit = ui.action(switching ? 'Hesabı değiştir' : 'Geri getir', async () => {
    const code = input.value.trim();
    if (confirmed && !confirmed.checked) {
      ui.feedback.textContent = 'Önce yedek aldığını doğrula.';
      return;
    }
    if (!/^([a-z2-9]{16}|[a-z2-9]{24})$/i.test(code.replace(/[\s-]/g, ''))) {
      ui.feedback.textContent = 'Kodunu eksiksiz gir.';
      return;
    }
    cancel.disabled = true;
    access.oncancel = (e) => e.preventDefault();
    try {
      if (switching) await flushScores();
      // Persist the new credential before consuming the code so a lost response is recoverable.
      const previousAttempt = gameStorage.getItem(switchKey);
      const key = previousAttempt || newKey();
      if (!gameStorage.setItem(switchKey, key)) throw Error('Kayıt saklanamadı.');
      let result;
      try {
        result = await api('redeem', {code}, key);
      } catch (e) {
        if (!previousAttempt && e.status === 400) {
          localStorage.removeItem(switchKey);
          throw e;
        }
        result = await api('resume', {}, key);
        if (!result) {
          if (e.status === 400) localStorage.removeItem(switchKey);
          throw e;
        }
      }
      useDevice(key);
      player = result;
      record = player.best;
      access.close();
      enterLobby();
      notice(code.replace(/[\s-]/g, '').length === 24
        ? 'Hesabın açıldı. Ayarlar’dan yeni bir kurtarma kodu al.' : 'Hesabın bu cihaza bağlandı.');
    } finally {
      cancel.disabled = false;
      access.oncancel = null;
    }
  }, 'primary');
  const cancel = ui.action('Vazgeç', () => access.close(), 'quiet');
  input.onkeydown = (e) => { if (e.key === 'Enter') submit.click(); };
  input.focus();
}
$('#restore').onclick = restoreDialog;

let syncTimer;
async function syncPending() {
  clearTimeout(syncTimer);
  if (!player?.named || !queuedScores().length) return;
  try {
    await flushScores();
    connectionNote();
  } catch {
    connectionNote('Koşun bağlantı gelince kaydedilecek.');
    syncTimer = setTimeout(syncPending, 12000);
  }
}
let retryLogin;
window.addEventListener('online', () => {
  connectionNote();
  retryLogin?.();
  syncPending();
});
window.addEventListener('offline', () => connectionNote('Bağlantı kesildi. Tekrar bağlanılıyor…'));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    retryLogin?.();
    syncPending();
  }
});
window.addEventListener('storage', (e) => {
  if (e.key === storeKey && e.newValue !== playerKey) location.reload();
});

async function readPlayer() {
  const pending = gameStorage.getItem(switchKey);
  if (pending) {
    const restored = await api('resume', {}, pending);
    if (restored) {
      useDevice(pending);
      return restored;
    }
    localStorage.removeItem(switchKey);
  }
  if (playerKey && /^[a-f0-9]{64}$/.test(playerKey)) {
    const saved = await api('resume');
    if (saved) return saved;
  }
  if (playerKey) {
    $('#nameGate h2').textContent = 'Kayıt bulunamadı';
    $('#nameGate button[type=submit]').textContent = 'Yeni hesap aç';
    if (!/^[a-f0-9]{64}$/.test(playerKey)) playerKey = null;
  }
  return { named: false, hero: 0, name: '', coins: 0, best: 0 };
}
function startGame() {
  let ready = false, busy = false, timer, attempts = 0;
  const finish = () => {
    if (!ready || !player) return;
    $('#splash').hidden = true;
    $('#start').disabled = false;
    record = player.best;
    const showLobby = () => {
      enterLobby();
      syncPending();
    };
    if (instagram && playerKey && !player.named && !gameStorage.getItem('adana.igChoice')) browserGuide(showLobby);
    else showLobby();
  };
  window.sceneReady = () => { ready = true; finish(); };
  retryLogin = async () => {
    if (busy || player) return;
    clearTimeout(timer);
    busy = true;
    try {
      player = await readPlayer();
    } catch {
      $('#splash p').textContent = 'Hesabına bağlanılıyor…';
      const retry = $('#retryLogin') || button('Tekrar dene', () => retryLogin?.());
      retry.id = 'retryLogin';
      $('#splash').append(retry);
      timer = setTimeout(retryLogin, Math.min(30000, 2000 * 2 ** attempts++));
      return;
    } finally {
      busy = false;
    }
    retryLogin = null;
    $('#retryLogin')?.remove();
    $('#splash p').textContent = 'Yükleniyor…';
    finish();
  };
  retryLogin();
  requestAnimationFrame(frame);
  const script = document.createElement('script');
  script.src = $('main').dataset.world;
  script.onerror = () => window.sceneFailed();
  document.body.append(script);
}
if (!storageReady || (instagram && !playerKey && !gameStorage.getItem(switchKey) && !gameStorage.getItem('adana.igChoice'))) {
  browserGuide(startGame);
} else {
  startGame();
}

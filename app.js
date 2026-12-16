'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const archive = window.ARCHIVE;
  const get = $('#get');
  const status = $('#status');
  const pick = $('#pick');
  const local = location.protocol === 'file:';
  const pretty = n => (n / 1048576).toFixed(1) + ' MiB';
  const fields = archive && {name: archive.name, size: pretty(archive.bytes), type: archive.name.split('.').pop().toUpperCase()};
  let sceneIndex = 0;
  const scenes = all('.scene');
  function showScene(n) {
    sceneIndex = (n + scenes.length) % scenes.length;
    const chosen = scenes[sceneIndex];
    const name = all('.thumbs button')[sceneIndex].getAttribute('aria-label');
    for (const scene of scenes) scene.classList.toggle('active', scene === chosen);
    for (const b of all('[data-scene]')) b.setAttribute('aria-pressed', Number(b.dataset.scene) === sceneIndex);
    $('#scene-name').textContent = name;
    $('#art img').src = chosen.src;
    $('#art img').alt = name + '场景插画';
  }
  for (const button of all('[data-scene]')) {
    button.onclick = () => showScene(Number(button.dataset.scene));
  }
  for (const button of all('[data-open]')) {
    button.onclick = () => {
      const dialog = document.getElementById(button.dataset.open);
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  }
  for (const dialog of all('dialog')) {
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX > bounds.right ||
          e.clientY < bounds.top || e.clientY > bounds.bottom) dialog.close();
    });
  }
  document.addEventListener('keydown', e => {
    if ($('dialog[open]:not(#art)') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    showScene(sceneIndex + (e.key === 'ArrowLeft' ? -1 : 1));
    if (document.activeElement.hasAttribute('data-scene')) {
      document.activeElement.parentElement.querySelector('[aria-pressed=true]').focus();
    }
  });
  let startX;
  $('#art').ontouchstart = e => {startX = e.touches[0].clientX;};
  $('#art').ontouchend = e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) >= 50) showScene(sceneIndex + (dx < 0 ? 1 : -1));
  };

  if (local) {
    $('#share-hint').textContent = '正在浏览本地文件。发布到 GitHub Pages 后，从线上页面复制分享链接。';
    $('.url-box').hidden = true;
    $('[data-copy="url"]').hidden = true;
  } else {
    $('#url').value = location.origin + location.pathname;
  }
  for (const button of all('[data-copy]')) {
    const original = button.querySelector('span').textContent;
    let timer;
    button.onclick = async () => {
      const field = document.getElementById(button.dataset.copy);
      let success = false;
      try { await navigator.clipboard.writeText(field.value); success = true; }
      catch {
        field.focus();
        field.select();
        try {success = document.execCommand('copy');} catch {}
      }
      button.querySelector('span').textContent = success ? '已复制' : '请手动复制';
      button.querySelector('use').setAttribute('href', success ? '#check' : '#copy');
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.querySelector('span').textContent = original;
        button.querySelector('use').setAttribute('href', '#copy');
      }, 2100);
    };
  }

  if (!archive || !window.crypto || typeof ArchiveTransfer === 'undefined') {
    status.textContent = '下载组件加载失败，请刷新页面。';
    return;
  }
  for (const field of all('[data-field]')) field.textContent = fields[field.dataset.field];
  $('#sha').value = archive.sha256;
  const label = get.querySelector('span');
  const icon = get.querySelector('use');
  let progress = 0, state = 'idle', downloadURL;
  const transfer = new ArchiveTransfer(archive, (loaded, total) => {
    const percent = Math.min(99, Math.floor(100 * loaded / total));
    if (progress === percent) return;
    progress = percent;
    if (state === 'running') renderProgress();
  });
  function renderProgress() {
    label.textContent = '暂停 · ' + progress + '%';
    get.style.setProperty('--ratio', String(progress/100));
  }
  function change(next, symbol, text, note) {
    state = next;
    get.disabled = false;
    icon.setAttribute('href','#' + symbol);
    label.textContent = text;
    get.classList.toggle('busy', state === 'running');
    status.classList.toggle('error', state === 'error');
    status.textContent = note;
  }
  function save() {
    if (!downloadURL) downloadURL = URL.createObjectURL(transfer.result);
    const link = document.createElement('a');
    link.href = downloadURL;
    link.download = archive.name;
    document.body.append(link);
    link.click();
    link.remove();
    change('ready','check','再次保存','校验通过，已请求浏览器保存「' + archive.name + '」。');
  }
  async function begin() {
    change('running','pause','暂停下载','正在下载并校验文件，请保持页面打开。');
    renderProgress();
    try {
      const blob = await transfer.start();
      if (!blob) {
        change('paused','play','继续下载','下载已暂停，已校验的部分保留在本页。');
        return;
      }
      save();
    } catch (error) {
      const note = local ? '请重新选择 parts 文件夹中的全部分片。'
        : (!window.crypto.subtle ? error.message : '下载或校验失败，请检查网络后重试。已完成的分片会保留。');
      change('error','download','重新尝试',note);
      if (local) transfer.localFiles = null;
    }
  }
  get.disabled = false;
  get.onclick = () => {
    if (state === 'running') {
      get.disabled = true;
      transfer.pause();
    } else if (state === 'ready') save();
    else if (local && !transfer.localFiles) {
      status.textContent = '本地预览时，请在 parts 文件夹内全选 ' + archive.parts.length + ' 个分片。';
      pick.value = '';
      pick.click();
    } else begin();
  };
  pick.onchange = () => {
    if (!pick.files.length) return;
    const files = new Map(Array.from(pick.files, f => [f.name,f]));
    if (!archive.parts.every(p => files.has(p.file))) {
      change('error','download','重新选择','请选择 parts 文件夹内全部 ' + archive.parts.length + ' 个分片。');
      return;
    }
    transfer.localFiles = files;
    begin();
  };
})();

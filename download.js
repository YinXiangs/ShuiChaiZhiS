/* 同源静态分片下载。只在用户点击之后请求数据，每片独立校验。 */
'use strict';
class ArchiveTransfer {
  constructor(info, report) {
    this.info = info;
    this.report = report;
    this.loaded = info.parts.map(() => 0);
    this.verified = new Map();
    this.controller = null;
    this.result = null;
    this.localFiles = null;
  }

  progress(index, size) {
    this.loaded[index] = size;
    this.report(this.loaded.reduce((total, n) => total + n, 0), this.info.bytes);
  }

  async readPart(index, signal, retry) {
    const part = this.info.parts[index];
    const request = new AbortController();
    const stop = () => request.abort();
    signal.addEventListener('abort', stop, {once: true});
    let timer;
    const keepAlive = () => {
      clearTimeout(timer);
      timer = setTimeout(stop, 60000);
    };
    try {
      let file;
      if (this.localFiles) {
        file = this.localFiles.get(part.file);
        if (!file) throw new Error('请选择 parts 目录里的全部分片。');
      } else {
        keepAlive();
        file = await fetch('./parts/' + part.file, {
          signal: request.signal,
          cache: retry ? 'reload' : 'default'
        });
        if (!file.ok) throw new Error('分片请求失败（HTTP ' + file.status + '）。');
      }

      const bytes = new Uint8Array(part.bytes);
      let offset = 0;
      if (file.body && file.body.getReader) {
        const reader = file.body.getReader();
        while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          if (offset + value.length > bytes.length) {
            await reader.cancel();
            throw new Error('分片长度异常。');
          }
          bytes.set(value, offset);
          offset += value.length;
          this.progress(index, offset);
          keepAlive();
        }
      } else {
        const buffer = await file.arrayBuffer();
        offset = buffer.byteLength;
        if (offset === bytes.length) bytes.set(new Uint8Array(buffer));
      }
      if (offset !== bytes.length) throw new Error('分片长度异常。');
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
      if (hex !== part.sha256) throw new Error('文件校验失败。');
      if (signal.aborted) return;
      this.verified.set(index, new Blob([bytes]));
      this.progress(index, bytes.length);
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
    }
  }

  pause() {
    this.controller?.abort();
  }

  async start() {
    if (this.controller) return;
    if (this.result) return this.result;
    if (!window.crypto?.subtle) throw new Error('请使用支持 SHA-256 的浏览器，通过 HTTPS 访问本页。');
    const signal = (this.controller = new AbortController()).signal;
    const pending = this.info.parts.map((_, i) => i).filter(i => !this.verified.has(i));
    let failure;
    const worker = async () => {
      while (pending.length && !signal.aborted) {
        const index = pending.shift();
        for (let pass = 0; !signal.aborted; pass++) {
          try {
            await this.readPart(index, signal, pass > 0);
            break;
          } catch (error) {
            this.progress(index, 0);
            if (signal.aborted) return;
            if (this.localFiles || pass >= 2) {
              failure = error;
              this.pause();
              return;
            }
            await new Promise(resolve => setTimeout(resolve, (pass + 1) * 550));
          }
        }
      }
    };
    try {
      await Promise.all([worker(), worker()]);
      if (failure) throw failure;
      if (signal.aborted) return null;
      const type = this.info.name.endsWith('.zip') ? 'application/zip' : 'application/vnd.rar';
      const all = this.info.parts.map((_, i) => this.verified.get(i));
      if (all.some(chunk => !chunk)) throw new Error('分片不完整。');
      const archive = new Blob(all, {type});
      if (archive.size !== this.info.bytes) throw new Error('文件长度异常。');
      this.result = archive;
      this.verified.clear();
      this.localFiles = null;
      return archive;
    } finally {
      this.controller = null;
    }
  }
}

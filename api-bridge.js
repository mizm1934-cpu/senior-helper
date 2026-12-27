(() => {
  const API_PREFIX = 'https://script.google.com/macros/';
  const nativeFetch = window.fetch.bind(window);
  const pending = new Map();
  let sequence = 0;

  function isScriptOrigin(origin) {
    return origin === 'https://script.google.com' ||
      origin === 'https://script.googleusercontent.com' ||
      origin.endsWith('.script.googleusercontent.com');
  }

  window.addEventListener('message', (event) => {
    if (!isScriptOrigin(event.origin)) return;
    const data = event.data;
    if (!data || data.type !== 'senior-helper-api-response') return;
    const entry = pending.get(data.requestId);
    if (!entry) return;
    pending.delete(data.requestId);
    entry.cleanup();
    entry.resolve(new Response(JSON.stringify(data.body || {}), {
      status: data.status || 200,
      headers: { 'Content-Type': 'application/json' }
    }));
  });

  function statusViaJsonp(baseUrl) {
    return new Promise((resolve, reject) => {
      const callback = '__seniorHelperStatus' + Date.now() + (++sequence);
      const script = document.createElement('script');
      let timer = 0;
      const cleanup = () => {
        window.clearTimeout(timer);
        script.remove();
        try { delete window[callback]; } catch (error) { window[callback] = undefined; }
      };
      window[callback] = (payload) => {
        cleanup();
        const body = { configured: Boolean(payload && payload.configured) };
        resolve(new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));
      };
      script.onerror = () => {
        cleanup();
        reject(new Error('Status check failed'));
      };
      timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Status check timed out'));
      }, 20000);
      script.src = baseUrl + '?action=status&callback=' + encodeURIComponent(callback);
      document.head.appendChild(script);
    });
  }

  function photoViaIframe(baseUrl, action, bodyText) {
    return new Promise((resolve, reject) => {
      let imageDataUrl = '';
      try {
        imageDataUrl = JSON.parse(bodyText || '{}').imageDataUrl || '';
      } catch (error) {
        reject(error);
        return;
      }
      const requestId = 'sh-' + Date.now() + '-' + (++sequence);
      const iframe = document.createElement('iframe');
      iframe.name = requestId;
      iframe.title = '';
      iframe.style.display = 'none';
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = baseUrl;
      form.target = requestId;
      form.style.display = 'none';
      const fields = {
        action: action,
        transport: 'iframe',
        requestId: requestId,
        origin: window.location.origin,
        imageDataUrl: imageDataUrl
      };
      Object.keys(fields).forEach((name) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = fields[name];
        form.appendChild(input);
      });
      let timer = 0;
      const cleanup = () => {
        window.clearTimeout(timer);
        form.remove();
        window.setTimeout(() => iframe.remove(), 1000);
      };
      pending.set(requestId, { resolve: resolve, cleanup: cleanup });
      timer = window.setTimeout(() => {
        if (!pending.has(requestId)) return;
        pending.delete(requestId);
        cleanup();
        reject(new Error('Photo reading timed out'));
      }, 90000);
      document.body.appendChild(iframe);
      document.body.appendChild(form);
      form.submit();
    });
  }

  window.fetch = (input, init) => {
    const requestInit = init || {};
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!url.startsWith(API_PREFIX)) {
      return nativeFetch(input, requestInit);
    }
    let action = '';
    let baseUrl = url;
    try {
      const parsed = new URL(url);
      action = parsed.searchParams.get('action') || '';
      baseUrl = parsed.origin + parsed.pathname;
    } catch (error) {
      return nativeFetch(input, requestInit);
    }
    if (action === 'status') return statusViaJsonp(baseUrl);
    if (action === 'read-bill-photo' || action === 'read-scam-photo') {
      return photoViaIframe(baseUrl, action, requestInit.body);
    }
    return nativeFetch(input, requestInit);
  };
})();

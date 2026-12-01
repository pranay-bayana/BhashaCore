(() => {
  if (window.__bhashaCoreTranslatorLoaded) return;
  window.__bhashaCoreTranslatorLoaded = true;

  const Core = window.BhashaCoreTranslatorCore;
  const DEFAULT_API_BASE = 'http://127.0.0.1:8001';
  const ALLOWED_API_BASES = new Set([DEFAULT_API_BASE, 'https://bhashacore.onrender.com', 'http://localhost:8001']);
  const ATTRIBUTES = ['title', 'aria-label', 'placeholder'];
  const clientTranslationCache = new Map();
  const state = {
    status: 'original', targetLang: null, translating: null, observer: null, timer: null,
    originals: new Map(), attributeOriginals: new Map(), queued: new Set(), applying: false,
    floating: null, floatingEnabled: false,
  };

  const excludedElement = (element) => !element || element.closest(
    '[data-bhashacore-translator], [data-bhashacore-translate-exclude], script,style,noscript,code,pre,kbd,samp,textarea,input,select,option,svg,canvas,template,[contenteditable="true"]'
  );
  // Attribute text is safe on normal controls; only their user-entered values
  // are protected by the broader text-node exclusion above.
  const excludedAttributeElement = (element) => !element || element.closest(
    '[data-bhashacore-translator], [data-bhashacore-translate-exclude], script,style,noscript,code,pre,kbd,samp,textarea,select,option,svg,canvas,template,[contenteditable="true"]'
  );
  const visible = (element) => {
    if (!element || !element.isConnected) return false;
    if (element.hidden) return false;
    try {
      const style = window.getComputedStyle ? window.getComputedStyle(element) : null;
      if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
    } catch (_) {}
    return true;
  };

  function emitStatus(error) {
    try {
      const ret = chrome?.runtime?.sendMessage?.({ type: 'translation-status', status: state.status, error: error || null }, () => {
        void chrome?.runtime?.lastError;
      });
      if (ret && typeof ret.catch === 'function') ret.catch(() => {});
    } catch (_) {}
  }

  function textSegments(root = document.body) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const segments = [];
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (visible(parent) && !excludedElement(parent)) {
        const val = node.nodeValue;
        if (typeof val === 'string' && val.trim().length > 0 && !Core.EXCLUDED_TAGS.has(String(parent.tagName || '').toUpperCase())) {
          if (Core.isTranslatableText && !Core.isTranslatableText(val)) continue;
          const trimmed = val.trim();
          if (trimmed.length <= 800) {
            segments.push({ kind: 'text', node, text: val, id: `t${segments.length}` });
          } else {
            // Include long text nodes capped at 800 chars so large paragraphs are never dropped
            segments.push({ kind: 'text', node, text: trimmed.slice(0, 800), id: `t${segments.length}` });
          }
        }
      }
    }
    return segments;
  }

  function attributeSegments(root = document.body, offset = 0) {
    const segments = [];
    for (const element of root.querySelectorAll('[title],[aria-label],[placeholder]')) {
      if (!visible(element) || excludedAttributeElement(element) || element.matches('input[type="password"]')) continue;
      for (const name of ATTRIBUTES) {
        const text = element.getAttribute(name);
        // Do not reuse the text-node predicate: it intentionally excludes all
        // INPUT elements to protect values, while their placeholder/ARIA text
        // is explicitly safe to translate here.
        if (typeof text === 'string' && text.trim() && text.trim().length <= 800 && (!Core.isTranslatableText || Core.isTranslatableText(text))) {
          segments.push({ kind: 'attribute', element, name, text, id: `a${offset + segments.length}` });
        }
      }
    }
    return segments;
  }

  function collect(root = document.body) {
    const texts = textSegments(root);
    return texts.concat(attributeSegments(root, texts.length));
  }

  async function fetchTranslations(items, targetLang) {
    // 1. Delegate to background service worker when running inside Chrome MV3 runtime (chrome.runtime.id is set).
    //    The service worker holds host_permissions, bypassing external website CSP, CORS, and HTTPS Mixed-Content blocks.
    if (typeof chrome !== 'undefined' && chrome.runtime?.id && chrome.runtime?.sendMessage) {
      try {
        const bgRes = await new Promise((resolve) => {
          let settled = false;
          const done = (val) => { if (!settled) { settled = true; resolve(val); } };
          try {
            const ret = chrome.runtime.sendMessage(
              {
                type: 'translate-segments',
                targetLang,
                segments: items.map(({ id, text }) => ({ id, text })),
              },
              (res) => {
                done(chrome.runtime.lastError ? null : res);
              }
            );
            if (ret && typeof ret.then === 'function') {
              ret.then((res) => done(res || null)).catch(() => done(null));
            }
          } catch (_) {
            done(null);
          }
          // Generous 28s safety timeout so real LLM translations never get aborted prematurely
          setTimeout(() => done(null), 28000);
        });

        if (bgRes?.ok && bgRes.payload) {
          return Core.validateResponse(bgRes.payload, new Set(items.map((item) => item.id)));
        } else if (bgRes && !bgRes.ok && bgRes.error) {
          throw new Error(bgRes.error);
        }
      } catch (err) {
        if (err.message && !err.message.includes('Could not establish connection')) {
          throw err;
        }
      }
    }

    // 2. Direct fetch fallback (used in test harnesses or if background worker was unavailable)
    const { apiBaseUrl } = await chrome.storage.local.get({ apiBaseUrl: DEFAULT_API_BASE });
    const targetUrl = ALLOWED_API_BASES.has(apiBaseUrl) ? apiBaseUrl : DEFAULT_API_BASE;
    const backupUrl = targetUrl.includes('127.0.0.1') ? 'https://bhashacore.onrender.com' : 'http://127.0.0.1:8001';

    let lastError = null;
    for (const base of [targetUrl, backupUrl]) {
      try {
        const response = await fetch(`${base}/api/translate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-BhashaCore-Extension': '1' },
          body: JSON.stringify({ target_lang: targetLang, segments: items.map(({ id, text }) => ({ id, text })) }),
        });
        let payload = null;
        try { payload = await response.json(); } catch (_) { /* handled below */ }
        if (!response.ok) throw new Error(payload?.message || `Translation service returned ${response.status}.`);
        return Core.validateResponse(payload, new Set(items.map((item) => item.id)));
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('Translation service is temporarily unavailable.');
  }

  function apply(items, translated) {
    state.applying = true;
    try {
      for (const item of items) {
        const value = translated.get(item.id);
        if (!value) continue;
        if (item.kind === 'text' && item.node.isConnected) {
          const orig = item.node.nodeValue || '';
          if (!state.originals.has(item.node)) state.originals.set(item.node, orig);
          const lead = orig.match(/^\s*/)?.[0] || '';
          const trail = orig.match(/\s*$/)?.[0] || '';
          item.node.nodeValue = `${lead}${value.trim()}${trail}`;
        } else if (item.kind === 'attribute' && item.element.isConnected) {
          if (!state.attributeOriginals.has(item.element)) state.attributeOriginals.set(item.element, new Map());
          const originals = state.attributeOriginals.get(item.element);
          if (!originals.has(item.name)) originals.set(item.name, item.element.getAttribute(item.name));
          item.element.setAttribute(item.name, value);
        }
      }
    } finally {
      state.applying = false;
      state.observer?.takeRecords();
    }
  }

  // Binary-split retry helper: if a batch hits a transient truncation/format error,
  // bisect and retry smaller sub-batches so valid segments always succeed.
  async function fetchTranslationsResilient(group, targetLang) {
    try {
      return await fetchTranslations(group, targetLang);
    } catch (err) {
      if (group.length <= 1) {
        throw err;
      }
      const mid = Math.ceil(group.length / 2);
      const merged = new Map();
      const parts = await Promise.allSettled([
        fetchTranslationsResilient(group.slice(0, mid), targetLang),
        fetchTranslationsResilient(group.slice(mid), targetLang),
      ]);
      for (const p of parts) {
        if (p.status === 'fulfilled') {
          for (const [k, v] of p.value) merged.set(k, v);
        }
      }
      if (merged.size === 0) throw err;
      return merged;
    }
  }

  async function translateItems(items, targetLang) {
    if (!items || !items.length) return { translatedCount: 0, failed: 0 };
    let translatedCount = 0;
    let failed = 0;

    // 1. Instant Fast-Pass: Check client memory cache and instant dictionary (< 5ms)
    const immediateTranslations = new Map();
    const immediateItems = [];
    for (const item of items) {
      const trimmed = (item.text || '').trim();
      const cached = clientTranslationCache.get(`${targetLang}:::${trimmed}`) ||
                     (Core.lookupDictionary ? Core.lookupDictionary(trimmed, targetLang) : null);
      if (cached) {
        immediateTranslations.set(item.id, cached);
        immediateItems.push(item);
        clientTranslationCache.set(`${targetLang}:::${trimmed}`, cached);
      }
    }

    if (immediateItems.length > 0) {
      apply(immediateItems, immediateTranslations);
      translatedCount += immediateItems.length;
    }

    // 2. Remaining items for network translation
    const remainingItems = items.filter((item) => !immediateTranslations.has(item.id));
    if (!remainingItems.length) {
      return { translatedCount, failed: 0 };
    }

    // 3. Deduplicate remaining items by text and group into compact batches (12 items / 1,600 chars)
    //    so Indic script expansion never hits LLM output token limits.
    const { uniqueItems, idToUniqueId } = Core.deduplicate ? Core.deduplicate(remainingItems) : { uniqueItems: remainingItems, idToUniqueId: new Map(remainingItems.map(i => [i.id, i.id])) };
    const batches = Core.batch(uniqueItems, 12, 1600);

    // 4. Concurrent worker pool (up to 4 parallel batches) for fast full-page translation
    const CONCURRENCY = 4;
    for (let i = 0; i < batches.length; i += CONCURRENCY) {
      const currentChunk = batches.slice(i, i + CONCURRENCY);
      await Promise.all(
        currentChunk.map(async (group) => {
          try {
            const uniqueTranslations = await fetchTranslationsResilient(group, targetLang);
            const fullTranslations = new Map();
            const itemsToApply = [];

            for (const item of remainingItems) {
              const uId = idToUniqueId.get(item.id);
              if (uId && uniqueTranslations.has(uId)) {
                const trans = uniqueTranslations.get(uId);
                fullTranslations.set(item.id, trans);
                itemsToApply.push(item);
                clientTranslationCache.set(`${targetLang}:::${(item.text || '').trim()}`, trans);
              }
            }

            if (itemsToApply.length > 0) {
              apply(itemsToApply, fullTranslations);
              translatedCount += itemsToApply.length;
            }
            const missedInGroup = group.filter((g) => !uniqueTranslations.has(g.id)).length;
            if (missedInGroup > 0) failed += missedInGroup;
          } catch (error) {
            failed += group.length;
            console.warn('BhashaCore translator batch failed:', error.message);
          }
        })
      );
    }
    return { translatedCount, failed };
  }

  function startObserver() {
    state.observer?.disconnect();
    state.observer = new MutationObserver((mutations) => {
      if (state.applying || state.status !== 'translated') return;
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) state.queued.add(node.parentElement || node);
          else if (node.nodeType === Node.ELEMENT_NODE && !excludedElement(node)) state.queued.add(node);
        }
      }
      clearTimeout(state.timer);
      state.timer = setTimeout(processDynamic, 600);
    });
    state.observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  async function processDynamic() {
    if (state.status !== 'translated' || !state.queued.size || state.translating) return;
    const roots = [...state.queued]; state.queued.clear();
    const seenTextNodes = new Set();
    const seenAttributes = new WeakMap();
    const items = roots.flatMap((root) => collect(root)).filter((item) => {
      if (item.kind === 'text') {
        if (seenTextNodes.has(item.node) || state.originals.has(item.node)) return false;
        seenTextNodes.add(item.node);
        return true;
      }
      const names = seenAttributes.get(item.element) || new Set();
      if (names.has(item.name)) return false;
      names.add(item.name); seenAttributes.set(item.element, names);
      return true;
    });
    if (items.length) {
      const outcome = await translateItems(items, state.targetLang);
      if (outcome.failed) {
        state.status = 'partial';
        emitStatus('Some newly added page text could not be translated.');
      }
    }
  }

  async function translate(targetLang) {
    if (state.translating) return state.translating;
    state.translating = (async () => {
      if (!targetLang) throw new Error('Choose a language first.');
      if (state.status !== 'original') restore();
      state.status = 'translating'; emitStatus();
      const outcome = await translateItems(collect(), targetLang);
      state.targetLang = targetLang;
      state.status = outcome.translatedCount && !outcome.failed ? 'translated' : outcome.translatedCount ? 'partial' : 'failed';
      if (state.status !== 'failed') startObserver();
      emitStatus(outcome.failed ? 'Some page text could not be translated.' : null);
      return { status: state.status, ...outcome };
    })();
    try { return await state.translating; } finally { state.translating = null; }
  }

  function restore() {
    state.observer?.disconnect(); state.observer = null; clearTimeout(state.timer); state.queued.clear();
    state.applying = true;
    try {
      for (const [node, original] of state.originals) if (node.isConnected) node.nodeValue = original;
      for (const [element, attrs] of state.attributeOriginals) if (element.isConnected) {
        for (const [name, original] of attrs) original === null ? element.removeAttribute(name) : element.setAttribute(name, original);
      }
      state.originals.clear(); state.attributeOriginals.clear(); state.status = 'original'; state.targetLang = null;
    } finally { state.applying = false; }
    emitStatus();
    return { status: state.status };
  }

  function floating(enabled) {
    state.floatingEnabled = enabled;
    state.floating?.remove(); state.floating = null;
    if (!enabled) return;
    const host = document.createElement('div'); host.dataset.bhashacoreTranslator = 'true';
    host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483647';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>button,select{font:13px system-ui;color:#ecfdf5;background:#09251d;border:1px solid #35e897;border-radius:9px;padding:8px}button{cursor:pointer}#box{display:flex;gap:6px;align-items:center;padding:7px;background:#071812;border-radius:12px;box-shadow:0 8px 24px #0008}</style><div id="box"><select aria-label="Translation language"><option value="en">English</option><option value="hi">हिन्दी</option><option value="te">తెలుగు</option><option value="ta">தமிழ்</option><option value="kn">ಕನ್ನಡ</option><option value="ml">മലയാളം</option></select><button id="speak" title="Read page aloud">🔊</button><button id="stop" title="Stop reading" style="display:none">⏹️</button><button id="restore">Restore</button><button id="close" aria-label="Close translator">×</button></div>`;
    const select = shadow.querySelector('select'); select.value = state.targetLang || 'hi';
    select.addEventListener('change', () => translate(select.value));
    shadow.querySelector('#restore').addEventListener('click', restore);
    const speakBtn = shadow.querySelector('#speak');
    const stopBtn = shadow.querySelector('#stop');

    function updateFloatingSpeakUI(s) {
      if (!speakBtn) return;
      if (s === 'speaking') {
        speakBtn.textContent = '⏸️';
        speakBtn.title = 'Pause reading';
        if (stopBtn) stopBtn.style.display = 'inline-block';
      } else if (s === 'paused') {
        speakBtn.textContent = '▶️';
        speakBtn.title = 'Resume reading';
        if (stopBtn) stopBtn.style.display = 'inline-block';
      } else {
        speakBtn.textContent = '🔊';
        speakBtn.title = 'Read page aloud';
        if (stopBtn) stopBtn.style.display = 'none';
      }
    }

    speakBtn.addEventListener('click', () => {
      if (speechState === 'speaking') {
        pauseSpeech(updateFloatingSpeakUI);
        return;
      }
      if (speechState === 'paused') {
        resumeSpeech(updateFloatingSpeakUI);
        return;
      }

      // Gathers readable content: selected text if any, or main page headings and paragraphs
      const sel = window.getSelection()?.toString().trim();
      let textToSpeak = sel;
      if (!textToSpeak) {
        const readableNodes = Array.from(document.querySelectorAll('h1, h2, h3, article p, main p, p'))
          .map((el) => (el.textContent || '').trim())
          .filter((t) => t.length > 20);
        textToSpeak = readableNodes.slice(0, 5).join('. ');
      }
      if (!textToSpeak) {
        const anyText = document.querySelector('h1, h2, p');
        textToSpeak = anyText ? (anyText.textContent || '').trim() : '';
      }
      if (!textToSpeak) return;

      speakText(textToSpeak, state.targetLang || 'hi', updateFloatingSpeakUI);
    });

    if (stopBtn) {
      stopBtn.addEventListener('click', () => {
        stopAllSpeech(updateFloatingSpeakUI);
      });
    }
    shadow.querySelector('#close').addEventListener('click', () => floating(false));
    // Drag only from the control's empty surface; buttons and the selector
    // retain their normal accessible click/touch behavior.
    const box = shadow.querySelector('#box');
    let drag = null;
    box.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button,select')) return;
      drag = { x: event.clientX, y: event.clientY, right: parseInt(host.style.right, 10), bottom: parseInt(host.style.bottom, 10) };
      box.setPointerCapture(event.pointerId);
    });
    box.addEventListener('pointermove', (event) => {
      if (!drag) return;
      host.style.right = `${Math.max(0, drag.right - (event.clientX - drag.x))}px`;
      host.style.bottom = `${Math.max(0, drag.bottom - (event.clientY - drag.y))}px`;
    });
    box.addEventListener('pointerup', () => { drag = null; });
    document.documentElement.append(host); state.floating = host;
  }

  // ---------------------------------------------------------------------------
  // Advanced Features: Speech, Selection Instant Translate & Bilingual Hover
  // ---------------------------------------------------------------------------
  const LANG_TO_LOCALE = {
    en: 'en-IN', hi: 'hi-IN', te: 'te-IN', ta: 'ta-IN', kn: 'kn-IN', ml: 'ml-IN'
  };

  let activeAudio = null;
  let speechSessionId = 0;
  let speechAbortController = null;
  let speechState = 'idle'; // 'idle' | 'speaking' | 'paused'

  function stopAllSpeech(onStateChange) {
    speechSessionId += 1;
    speechState = 'idle';
    if (speechAbortController) {
      try { speechAbortController.abort(); } catch (_) {}
      speechAbortController = null;
    }
    if (activeAudio) {
      try {
        activeAudio.onended = null;
        activeAudio.onerror = null;
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio.src = '';
      } catch (_) {}
      activeAudio = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    if (onStateChange) onStateChange('idle');
  }

  function pauseSpeech(onStateChange) {
    if (speechState !== 'speaking') return;
    speechState = 'paused';
    if (activeAudio) {
      try { activeAudio.pause(); } catch (_) {}
    } else if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.pause(); } catch (_) {}
    }
    if (onStateChange) onStateChange('paused');
  }

  function resumeSpeech(onStateChange) {
    if (speechState !== 'paused') return;
    speechState = 'speaking';
    if (activeAudio) {
      try { activeAudio.play(); } catch (_) {}
    } else if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.resume(); } catch (_) {}
    }
    if (onStateChange) onStateChange('speaking');
  }

  async function speakText(text, lang, onStateChange) {
    const clean = (text || '').replace(/\[\d+\]/g, '').replace(/[*_#`~>]/g, '').trim();
    if (!clean) {
      stopAllSpeech(onStateChange);
      return;
    }

    // Always stop any previous speech cleanly before starting a new one
    stopAllSpeech();

    speechSessionId += 1;
    const currentSession = speechSessionId;
    const abortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
    speechAbortController = abortController;
    speechState = 'speaking';

    if (onStateChange) onStateChange('speaking');

    let targetLocale = LANG_TO_LOCALE[lang] || 'en-IN';
    if (/[\u0900-\u097F]/.test(clean)) targetLocale = 'hi-IN';
    else if (/[\u0C00-\u0C7F]/.test(clean)) targetLocale = 'te-IN';
    else if (/[\u0B80-\u0BFF]/.test(clean)) targetLocale = 'ta-IN';
    else if (/[\u0C80-\u0CFF]/.test(clean)) targetLocale = 'kn-IN';
    else if (/[\u0D00-\u0D7F]/.test(clean)) targetLocale = 'ml-IN';

    // 1. FAST PATH (< 20ms): Instant speech via window.speechSynthesis (starts with zero network lag!)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.lang = targetLocale;
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        const voices = window.speechSynthesis.getVoices() || [];
        const prefix = targetLocale.split('-')[0].toLowerCase();
        const matchedVoice = voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase())
          || voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
          || voices.find((v) => v.name.toLowerCase().includes(targetLocale.toLowerCase()));
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onend = () => {
          if (speechSessionId === currentSession) {
            speechState = 'idle';
            if (onStateChange) onStateChange('idle');
          }
        };
        utterance.onerror = () => {
          if (speechSessionId === currentSession) {
            speechState = 'idle';
            if (onStateChange) onStateChange('idle');
          }
        };

        window.speechSynthesis.speak(utterance);
        return;
      } catch (_) {
        // Fall back to server TTS if speech synthesis throws
      }
    }

    // 2. FALLBACK PATH: Remote Neural TTS via background service worker or direct fetch
    try {
      let ttsPayload = null;
      if (typeof chrome !== 'undefined' && chrome.runtime?.id && chrome.runtime?.sendMessage) {
        ttsPayload = await new Promise((resolve) => {
          let settled = false;
          const done = (val) => { if (!settled) { settled = true; resolve(val); } };
          try {
            const ret = chrome.runtime.sendMessage(
              { type: 'tts-synthesize', text: clean.slice(0, 500), lang },
              (res) => {
                if (chrome.runtime.lastError || !res?.ok || !res?.payload) {
                  done(null);
                } else {
                  done(res.payload);
                }
              }
            );
            if (ret && typeof ret.then === 'function') {
              ret.then((res) => done(res?.ok ? res.payload : null)).catch(() => done(null));
            }
          } catch (_) {
            done(null);
          }
          setTimeout(() => done(null), 20000);
        });
      }

      if (speechSessionId !== currentSession) return;

      if (!ttsPayload) {
        const { apiBaseUrl } = (typeof chrome !== 'undefined' && chrome.storage?.local?.get)
          ? await chrome.storage.local.get({ apiBaseUrl: DEFAULT_API_BASE })
          : { apiBaseUrl: DEFAULT_API_BASE };
        const base = ALLOWED_API_BASES.has(apiBaseUrl) ? apiBaseUrl : DEFAULT_API_BASE;
        const resp = await fetch(`${base}/api/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-BhashaCore-Extension': '1' },
          body: JSON.stringify({ text: clean.slice(0, 500), lang }),
          signal: abortController?.signal,
        });
        if (resp.ok) {
          ttsPayload = await resp.json().catch(() => null);
        }
      }

      if (speechSessionId !== currentSession) return;

      if (ttsPayload && ttsPayload.audio) {
        const audio = new Audio('data:audio/wav;base64,' + ttsPayload.audio);
        activeAudio = audio;
        audio.onended = () => {
          if (speechSessionId === currentSession) {
            activeAudio = null;
            speechState = 'idle';
            if (onStateChange) onStateChange('idle');
          }
        };
        audio.onerror = () => {
          if (speechSessionId === currentSession) {
            activeAudio = null;
            speechState = 'idle';
            if (onStateChange) onStateChange('idle');
          }
        };

        try {
          await audio.play();
          return;
        } catch (playErr) {
          if (playErr?.name === 'AbortError' || speechSessionId !== currentSession) {
            return;
          }
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError' || speechSessionId !== currentSession) {
        return;
      }
    }

    if (speechSessionId === currentSession) {
      speechState = 'idle';
      if (onStateChange) onStateChange('idle');
    }
  }

  let selectionTooltip = null;
  function showSelectionTooltip(x, y, text, targetLang) {
    selectionTooltip?.remove();
    const host = document.createElement('div');
    host.dataset.bhashacoreTranslator = 'true';
    host.style.cssText = `position:fixed;left:${Math.min(window.innerWidth - 320, Math.max(10, x))}px;top:${Math.min(window.innerHeight - 200, Math.max(10, y + 10))}px;z-index:2147483647;`;
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        .bubble { font-family: Inter, system-ui, sans-serif; font-size: 13px; color: #ecfdf5; background: #071812; border: 1px solid #35e897; border-radius: 12px; padding: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); max-width: 300px; line-height: 1.5; }
        .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; font-size: 11px; color: #8cf5c1; font-weight: 600; }
        .actions { display: flex; gap: 6px; margin-top: 10px; }
        button { cursor: pointer; border: 1px solid #35e897; background: #09251d; color: #ecfdf5; border-radius: 6px; padding: 4px 8px; font-size: 11px; }
        button:hover { background: #123e31; }
      </style>
      <div class="bubble">
        <div class="header"><span>BhashaCore (${(targetLang || 'hi').toUpperCase()})</span><button id="close">×</button></div>
        <div id="content" style="color: #a7f3d0;">Translating...</div>
        <div class="actions">
          <button id="speak" style="display:none;">🔊 Listen</button>
          <button id="stop" style="display:none;">⏹️ Stop</button>
          <button id="copy" style="display:none;">📋 Copy</button>
        </div>
      </div>
    `;
    document.documentElement.append(host);
    selectionTooltip = host;

    const closeBtn = shadow.querySelector('#close');
    if (closeBtn) closeBtn.onclick = () => { stopAllSpeech(); host.remove(); selectionTooltip = null; };

    const activeLang = targetLang || state.targetLang || 'hi';
    const setupTooltipActions = (translated) => {
      const contentEl = shadow.querySelector('#content');
      if (contentEl) contentEl.textContent = translated;
      clientTranslationCache.set(`${activeLang}:::${text.trim()}`, translated);
      const speakBtn = shadow.querySelector('#speak');
      const stopBtn = shadow.querySelector('#stop');

      function updateTooltipSpeakUI(s) {
        if (!speakBtn) return;
        if (s === 'speaking') {
          speakBtn.textContent = '⏸️ Pause';
          speakBtn.title = 'Pause reading';
          if (stopBtn) stopBtn.style.display = 'inline-block';
        } else if (s === 'paused') {
          speakBtn.textContent = '▶️ Resume';
          speakBtn.title = 'Resume reading';
          if (stopBtn) stopBtn.style.display = 'inline-block';
        } else {
          speakBtn.textContent = '🔊 Listen';
          speakBtn.title = 'Listen aloud';
          if (stopBtn) stopBtn.style.display = 'none';
        }
      }

      if (speakBtn) {
        speakBtn.style.display = 'inline-block';
        speakBtn.onclick = () => {
          if (speechState === 'speaking') {
            pauseSpeech(updateTooltipSpeakUI);
            return;
          }
          if (speechState === 'paused') {
            resumeSpeech(updateTooltipSpeakUI);
            return;
          }
          speakText(translated, activeLang, updateTooltipSpeakUI);
        };
      }

      if (stopBtn) {
        stopBtn.onclick = () => {
          stopAllSpeech(updateTooltipSpeakUI);
        };
      }

      const copyBtn = shadow.querySelector('#copy');
      if (copyBtn) {
        copyBtn.style.display = 'inline-block';
        copyBtn.onclick = () => {
          navigator.clipboard.writeText(translated);
          copyBtn.textContent = '✓ Copied';
          setTimeout(() => { if (copyBtn) copyBtn.textContent = '📋 Copy'; }, 2000);
        };
      }
    };

    const fastTrans = clientTranslationCache.get(`${activeLang}:::${text.trim()}`) ||
                      (Core.lookupDictionary ? Core.lookupDictionary(text, activeLang) : null);
    if (fastTrans) {
      setupTooltipActions(fastTrans);
    } else {
      fetchTranslations([{ id: 'sel_1', text }], activeLang)
        .then((res) => {
          const translated = res.get('sel_1') || text;
          setupTooltipActions(translated);
        })
        .catch((err) => {
          const contentEl = shadow.querySelector('#content');
          if (contentEl) contentEl.textContent = 'Translation failed: ' + (err.message || 'Error');
        });
    }
  }

  // Interactive Selection Listener
  if (typeof document !== 'undefined') {
    document.addEventListener('mouseup', (e) => {
      if (e.target?.closest?.('[data-bhashacore-translator]')) return;
      const sel = window.getSelection()?.toString().trim();
      if (!sel || sel.length < 2 || sel.length > 500) return;
      const x = e.clientX;
      const y = e.clientY;
      if (typeof chrome !== 'undefined' && chrome.storage?.local?.get) {
        chrome.storage.local.get({ quickTranslate: false, targetLang: 'hi' }, (res) => {
          if (res?.quickTranslate) {
            showSelectionTooltip(x, y, sel, res.targetLang || 'hi');
          }
        });
      }
    });

    document.addEventListener('mousedown', (e) => {
      if (selectionTooltip && !selectionTooltip.contains(e.target)) {
        stopAllSpeech();
        selectionTooltip.remove();
        selectionTooltip = null;
      }
    });

    // Bilingual Hover Tooltip (shows original on hover when page is translated)
    let hoverTooltip = null;
    document.addEventListener('mouseover', (e) => {
      if (state.status !== 'translated' || !e.target || e.target.closest?.('[data-bhashacore-translator]')) return;
      let originalText = null;
      for (const child of e.target.childNodes || []) {
        if (child.nodeType === Node.TEXT_NODE && state.originals.has(child)) {
          originalText = state.originals.get(child);
          break;
        }
      }
      if (originalText && originalText.trim().length > 3) {
        if (!hoverTooltip) {
          hoverTooltip = document.createElement('div');
          hoverTooltip.dataset.bhashacoreTranslator = 'true';
          hoverTooltip.style.cssText = 'position:fixed;background:rgba(5,15,12,0.92);border:1px solid #35e897;color:#a7f3d0;font-size:11px;font-family:sans-serif;padding:4px 8px;border-radius:6px;max-width:320px;z-index:2147483646;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.5);line-height:1.4;';
          document.documentElement.appendChild(hoverTooltip);
        }
        hoverTooltip.textContent = 'Original: ' + originalText;
        const rect = e.target.getBoundingClientRect();
        hoverTooltip.style.left = `${Math.min(window.innerWidth - 330, Math.max(10, rect.left))}px`;
        hoverTooltip.style.top = `${Math.max(5, rect.top - 28)}px`;
        hoverTooltip.style.display = 'block';
      }
    });

    document.addEventListener('mouseout', () => {
      if (hoverTooltip) hoverTooltip.style.display = 'none';
    });
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'translate') translate(message.targetLang).then(sendResponse).catch((error) => sendResponse({ status: 'failed', error: error.message }));
    else if (message.type === 'restore') sendResponse(restore());
    else if (message.type === 'status') sendResponse({ status: state.status, targetLang: state.targetLang });
    else if (message.type === 'floating') { floating(Boolean(message.enabled)); sendResponse({ enabled: state.floatingEnabled }); }
    else if (message.type === 'translate-selection') {
      const x = (typeof window !== 'undefined' ? window.innerWidth : 600) / 2 - 150;
      const y = 80;
      showSelectionTooltip(x, y, message.text, message.targetLang);
      sendResponse({ ok: true });
    }
    else return;
    return true;
  });
})();

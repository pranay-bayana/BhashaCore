const CONTENT_FILES = ['core.js', 'content.js'];
const DEFAULT_API_BASE = 'http://127.0.0.1:8001';
const ALLOWED_API_BASES = new Set([DEFAULT_API_BASE, 'https://bhashacore.onrender.com', 'http://localhost:8001', 'http://localhost:5173']);

async function inject(tabId) {
  await chrome.scripting.executeScript({ target: { tabId }, files: CONTENT_FILES });
}

async function sendToTab(tabId, message) {
  await inject(tabId);
  const { floating } = await chrome.storage.local.get({ floating: false });
  if (floating) await chrome.tabs.sendMessage(tabId, { type: 'floating', enabled: true });
  return chrome.tabs.sendMessage(tabId, message);
}

// Background handler for translation requests: guarantees chrome-extension:// Origin
// and utilizes MV3 extension host_permissions without webpage CORS or CSP issues.
async function handleTranslation(message) {
  const { apiBaseUrl } = await chrome.storage.local.get({ apiBaseUrl: DEFAULT_API_BASE });
  const primaryUrl = ALLOWED_API_BASES.has(apiBaseUrl) ? apiBaseUrl : (apiBaseUrl || DEFAULT_API_BASE);
  const backupUrl = primaryUrl.includes('127.0.0.1') ? 'https://bhashacore.onrender.com' : 'http://127.0.0.1:8001';

  let lastErr = null;
  for (const url of [primaryUrl, backupUrl]) {
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 25000) : null;
      const response = await fetch(`${url}/api/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-BhashaCore-Extension': '1'
        },
        body: JSON.stringify({
          target_lang: message.targetLang,
          segments: message.segments
        }),
        signal: controller?.signal,
      }).finally(() => { if (timer) clearTimeout(timer); });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.message || `Translation service error (${response.status})`);
      }
      return payload;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Translation service unavailable.');
}

// Background handler for Text-to-Speech synthesis across all 6 languages
async function handleTts(message) {
  const { apiBaseUrl } = await chrome.storage.local.get({ apiBaseUrl: DEFAULT_API_BASE });
  const primaryUrl = ALLOWED_API_BASES.has(apiBaseUrl) ? apiBaseUrl : (apiBaseUrl || DEFAULT_API_BASE);
  const backupUrl = primaryUrl.includes('127.0.0.1') ? 'https://bhashacore.onrender.com' : 'http://127.0.0.1:8001';

  let lastErr = null;
  for (const url of [primaryUrl, backupUrl]) {
    try {
      const response = await fetch(`${url}/api/tts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-BhashaCore-Extension': '1'
        },
        body: JSON.stringify({
          text: message.text,
          lang: message.lang
        })
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.message || `TTS service error (${response.status})`);
      }
      return payload;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('TTS service unavailable.');
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'translate-segments') {
    handleTranslation(message)
      .then((payload) => sendResponse({ ok: true, payload }))
      .catch((error) => sendResponse({ ok: false, error: error.message || 'Translation request failed' }));
    return true;
  }

  if (message.type === 'tts-synthesize') {
    handleTts(message)
      .then((payload) => sendResponse({ ok: true, payload }))
      .catch((error) => sendResponse({ ok: false, error: error.message || 'TTS request failed' }));
    return true;
  }

  if (message.type !== 'translator-command') return;
  const tabId = message.tabId || sender.tab?.id;
  if (!tabId) { sendResponse({ ok: false, error: 'No active tab.' }); return; }
  sendToTab(tabId, message.command)
    .then((result) => sendResponse({ ok: true, result }))
    .catch((error) => sendResponse({ ok: false, error: error.message || 'Unable to reach this page.' }));
  return true;
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status !== 'complete') return;
  const { autoTranslate, targetLang } = await chrome.storage.local.get({ autoTranslate: false, targetLang: 'hi' });
  if (!autoTranslate) return;
  try {
    await sendToTab(tabId, { type: 'translate', targetLang, automatic: true });
  } catch (_) {
    // Browser-internal and restricted pages cannot host content scripts.
  }
});

// Advanced Feature: Right-Click Context Menu for instant selection translation
chrome.runtime.onInstalled.addListener(() => {
  if (chrome.contextMenus) {
    chrome.contextMenus.create({
      id: 'bhashacore-translate-selection',
      title: 'Translate selection with BhashaCore',
      contexts: ['selection']
    });
  }
});

if (chrome.contextMenus) {
  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === 'bhashacore-translate-selection' && tab?.id) {
      const { targetLang } = await chrome.storage.local.get({ targetLang: 'hi' });
      await sendToTab(tab.id, {
        type: 'translate-selection',
        text: info.selectionText,
        targetLang: targetLang || 'hi'
      });
    }
  });
}

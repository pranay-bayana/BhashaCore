const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../core.js');
const manifest = require('../manifest.json');

test('manifest uses minimal defaults with opt-in access for auto translation', () => {
  assert.deepEqual(manifest.permissions, ['activeTab', 'scripting', 'storage', 'contextMenus']);
  assert.deepEqual(manifest.optional_host_permissions, ['http://*/*', 'https://*/*']);
  assert.equal(manifest.manifest_version, 3);
});

test('only safe visible-text candidates qualify', () => {
  assert.equal(Core.isEligibleText(' Hello ', 'p', false), true);
  assert.equal(Core.isEligibleText('const x = 1', 'code', false), false);
  assert.equal(Core.isEligibleText('x', 'input', false), false);
  assert.equal(Core.isEligibleText(' ', 'p', false), false);
});

test('batching observes both count and payload limits', () => {
  const items = Array.from({ length: 45 }, (_, i) => ({ id: String(i), text: 'x'.repeat(300) }));
  const groups = Core.batch(items, 40, 12000);
  assert.deepEqual(groups.map((group) => group.length), [40, 5]);
});

test('response mapping rejects duplicate, missing, and unexpected ids', () => {
  const expected = new Set(['a', 'b']);
  assert.deepEqual([...Core.validateResponse({ translations: [{ id: 'b', text: 'B' }, { id: 'a', text: 'A' }] }, expected)], [['b', 'B'], ['a', 'A']]);
  assert.throws(() => Core.validateResponse({ translations: [{ id: 'a', text: 'A' }, { id: 'a', text: 'Again' }] }, expected));
  assert.throws(() => Core.validateResponse({ translations: [{ id: 'a', text: 'A' }] }, expected));
});

test('fast dictionary translates common phrases across Indic languages preserving punctuation', () => {
  assert.equal(Core.lookupDictionary('Home', 'te'), 'ముఖ్యాంశాలు');
  assert.equal(Core.lookupDictionary('Government Services', 'hi'), 'सरकारी सेवाएं');
  assert.equal(Core.lookupDictionary('Contact Us:', 'ta'), 'எங்களைத் தொடர்பு கொள்ளவும்:');
  assert.equal(Core.lookupDictionary('Emergency Services!', 'kn'), 'ತುರ್ತು ಸೇವೆಗಳು!');
  assert.equal(Core.lookupDictionary('Help', 'ml'), 'സഹായം');
  assert.equal(Core.lookupDictionary('Unrecognized text xyz', 'hi'), null);
});

test('deduplicate merges repeated text nodes and maps unique identifiers', () => {
  const items = [
    { id: 't1', text: 'Read more' },
    { id: 't2', text: 'Contact Us' },
    { id: 't3', text: 'Read more' },
    { id: 't4', text: 'Read more' },
    { id: 't5', text: 'Contact Us' },
  ];
  const { uniqueItems, idToUniqueId } = Core.deduplicate(items);
  assert.equal(uniqueItems.length, 2);
  assert.equal(idToUniqueId.get('t1'), idToUniqueId.get('t3'));
  assert.equal(idToUniqueId.get('t1'), idToUniqueId.get('t4'));
  assert.equal(idToUniqueId.get('t2'), idToUniqueId.get('t5'));
});

test('isTranslatableText filters pure numbers and symbols while keeping words in any script', () => {
  assert.equal(Core.isTranslatableText('2026'), false);
  assert.equal(Core.isTranslatableText(' | '), false);
  assert.equal(Core.isTranslatableText('[12]'), false);
  assert.equal(Core.isTranslatableText('Welcome'), true);
  assert.equal(Core.isTranslatableText('నమస్కారం'), true);
});

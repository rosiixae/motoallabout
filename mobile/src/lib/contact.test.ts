import assert from 'node:assert/strict';
import { test } from 'node:test';

import { contactErrorMessage, isHoneypotFilled, isTooFast, MIN_FILL_MS, toContactRow, validateContact } from './contact';

test('validateContact: gültige Eingabe ohne Fehler', () => {
  assert.deepEqual(validateContact({ name: '', email: 'a@b.ch', message: 'Hallo zusammen!' }), {});
});

test('validateContact: E-Mail fehlt oder ist falsch', () => {
  assert.ok(validateContact({ name: '', email: ' ', message: 'Hallo zusammen!' }).email);
  assert.ok(validateContact({ name: '', email: 'a@b', message: 'Hallo zusammen!' }).email);
  assert.ok(validateContact({ name: '', email: 'a b@c.ch', message: 'Hallo zusammen!' }).email);
});

test('validateContact: Nachricht zu kurz oder zu lang, Name zu lang', () => {
  assert.ok(validateContact({ name: '', email: 'a@b.ch', message: '  kurz   ' }).message);
  assert.ok(validateContact({ name: '', email: 'a@b.ch', message: 'x'.repeat(4001) }).message);
  assert.ok(validateContact({ name: 'x'.repeat(101), email: 'a@b.ch', message: 'Hallo zusammen!' }).name);
});

test('isHoneypotFilled und isTooFast', () => {
  assert.equal(isHoneypotFilled(''), false);
  assert.equal(isHoneypotFilled(' http://spam '), true);
  assert.equal(isTooFast(0, MIN_FILL_MS + 1), false);
  assert.equal(isTooFast(0, 500), true);
});

test('toContactRow: trimmt, E-Mail klein, leerer Name null', () => {
  assert.deepEqual(toContactRow({ name: '  ', email: ' A@B.CH ', message: ' Hallo zusammen! ' }), {
    name: null,
    email: 'a@b.ch',
    message: 'Hallo zusammen!',
  });
});

test('contactErrorMessage: Limit erkannt', () => {
  assert.match(contactErrorMessage({ message: 'too many messages', hint: 'rate_limit_email' }), /einer Stunde/);
  assert.match(contactErrorMessage({ message: 'x' }), /nochmals/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const O = 'https://site.example';
const bon = { nom: 'Ana\r\nBcc: autre', email: 'ana@client.example', besoin: 'Migration', message: 'BW 7.5\n200 flux' };

async function poster(corps, { origin = O, echec = false, dest = 'dest@site.example', type = 'application/json', accept = 'application/json' } = {}) {
  const envois = [];
  const env = { DESTINATAIRE: dest, EMAIL: { send: async m => { if (echec) throw new Error('refus'); envois.push(m); } } };
  const body = typeof corps === 'string' ? corps : JSON.stringify(corps);
  const r = await worker.fetch(new Request(O + '/api/contact', { method: 'POST', headers: { Origin: origin, 'Content-Type': type, Accept: accept }, body }), env);
  return { r, envois };
}

test('demande valide envoyée, sans saut de ligne dans le sujet', async () => {
  const { r, envois } = await poster(bon);
  assert.equal(r.status, 200);
  assert.equal(envois.length, 1);
  assert.equal(envois[0].replyTo, bon.email);
  assert.doesNotMatch(envois[0].subject, /[\r\n]/);
  assert.match(envois[0].text, /BW 7\.5\n200 flux/);
});
test('robot ignoré', async () => {
  const { r, envois } = await poster({ ...bon, site: 'x' });
  assert.equal(r.status, 200);
  assert.equal(envois.length, 0);
});
test('champs manquants ou email faux refusés', async () => {
  for (const c of [{ ...bon, email: 'ana' }, { ...bon, nom: ' ' }, { ...bon, message: '' }, {}]) assert.equal((await poster(c)).r.status, 422);
});
test('corps illisible ou trop long refusé', async () => {
  assert.equal((await poster('{')).r.status, 400);
  assert.equal((await poster('null')).r.status, 400);
  assert.equal((await poster('x'.repeat(20001))).r.status, 413);
});
test('autre origine refusée', async () => assert.equal((await poster(bon, { origin: 'https://ailleurs.example' })).r.status, 403));
test("échec d'envoi ou secret absent signalé", async () => {
  assert.equal((await poster(bon, { echec: true })).r.status, 502);
  assert.equal((await poster(bon, { dest: '' })).r.status, 502);
});
test('formulaire sans JavaScript', async () => {
  const { r, envois } = await poster(new URLSearchParams(bon).toString(), { type: 'application/x-www-form-urlencoded', accept: 'text/html' });
  assert.equal(r.status, 200);
  assert.match(await r.text(), /bien partie/);
  assert.equal(envois.length, 1);
});

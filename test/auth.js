// Prüft die Anmelde-Kette mit nachgestellten Antworten von Microsoft, Xbox und Minecraft.
const assert = require('node:assert');
const auth = require('../src/auth.js');

const fake = answers => async url => {
  const [status, data] = answers[Object.keys(answers).find(key => url.includes(key))].shift();
  return { status, ok: status < 300, json: async () => data };
};
const chain = (login, profile) => ({
  '/devicecode': [[200, { user_code: 'ABCD', verification_uri: 'https://www.microsoft.com/link', device_code: 'd', interval: 0, expires_in: 60 }]],
  '/token': [[400, { error: 'authorization_pending' }], [200, { access_token: 'ms', refresh_token: 'r' }]],
  'user.auth.xboxlive': [[200, { Token: 'xbl', DisplayClaims: { xui: [{ uhs: 'u' }] } }]],
  'xsts.auth': [[200, { Token: 'xsts' }]],
  login_with_xbox: [login], 'minecraft/profile': [profile]
});
const run = async answers => {
  const fetchImpl = fake(answers);
  const tokens = await auth.deviceLogin({ clientId: '00000000-0000-0000-0000-000000000000', showCode: () => {}, fetchImpl, pause: async () => {} });
  return auth.minecraftSession(tokens.access_token, fetchImpl);
};

(async () => {
  assert.deepStrictEqual(await run(chain([200, { access_token: 'mc' }], [200, { id: 'id', name: 'Test' }])), { name: 'Test', uuid: 'id', accessToken: 'mc' });
  await assert.rejects(run(chain([403, {}], [200, {}])), /freigeschaltet/);
  await assert.rejects(run(chain([200, { access_token: 'mc' }], [404, {}])), /Java Edition/);
  console.log('Anmeldung in Ordnung.');
})().catch(error => { console.error(error); process.exit(1); });

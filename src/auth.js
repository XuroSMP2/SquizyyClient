// Anmeldung mit Microsoft. Das Passwort wird nur auf der Seite von Microsoft eingegeben, nie hier.
const MICROSOFT = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';
const SCOPE = 'XboxLive.signin offline_access';
const sleep = ms => new Promise(done => setTimeout(done, ms));
const CLIENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function call(fetchImpl, url, { form, json, token } = {}) {
  const headers = { Accept: 'application/json' };
  let body;
  if (form) { headers['Content-Type'] = 'application/x-www-form-urlencoded'; body = new URLSearchParams(form).toString(); }
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetchImpl(url, { method: body ? 'POST' : 'GET', headers, body, signal: AbortSignal.timeout(20000) });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

// Schritt 1: Code holen, den man auf microsoft.com/link eingibt, und auf die Bestätigung warten.
async function deviceLogin({ clientId, showCode, fetchImpl = fetch, pause = sleep }) {
  if (!CLIENT_ID.test(clientId)) throw new Error('Die Client-ID sieht nicht richtig aus.');
  const start = await call(fetchImpl, `${MICROSOFT}/devicecode`, { form: { client_id: clientId, scope: SCOPE } });
  if (!start.ok) throw new Error('Microsoft kennt diese Client-ID nicht oder „öffentliche Clientflows“ sind nicht erlaubt.');
  await showCode({ code: start.data.user_code, url: start.data.verification_uri });
  let interval = start.data.interval || 5;
  const end = Date.now() + start.data.expires_in * 1000;
  while (Date.now() < end) {
    await pause(interval * 1000);
    const poll = await call(fetchImpl, `${MICROSOFT}/token`, { form: { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: clientId, device_code: start.data.device_code } });
    if (poll.ok) return poll.data;
    if (poll.data.error === 'slow_down') interval += 5;
    else if (poll.data.error !== 'authorization_pending') throw new Error('Die Anmeldung wurde abgebrochen.');
  }
  throw new Error('Der Code ist abgelaufen. Bitte noch einmal anmelden.');
}

async function refresh({ clientId, refreshToken, fetchImpl = fetch }) {
  const result = await call(fetchImpl, `${MICROSOFT}/token`, { form: { grant_type: 'refresh_token', client_id: clientId, refresh_token: refreshToken, scope: SCOPE } });
  if (!result.ok) throw new Error('Bitte melde dich noch einmal an.');
  return result.data;
}

// Schritt 2: Microsoft → Xbox → Minecraft. Ohne gekauftes Minecraft gibt es kein Profil.
async function minecraftSession(accessToken, fetchImpl = fetch) {
  const xbox = await call(fetchImpl, 'https://user.auth.xboxlive.com/user/authenticate', { json: {
    Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${accessToken}` },
    RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT' } });
  if (!xbox.ok) throw new Error('Die Anmeldung bei Xbox hat nicht geklappt.');
  const xsts = await call(fetchImpl, 'https://xsts.auth.xboxlive.com/xsts/authorize', { json: {
    Properties: { SandboxId: 'RETAIL', UserTokens: [xbox.data.Token] },
    RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT' } });
  if (!xsts.ok) {
    if (xsts.data.XErr === 2148916233) throw new Error('Zu diesem Konto gibt es noch kein Xbox-Profil. Melde dich einmal auf xbox.com an.');
    if (xsts.data.XErr === 2148916238) throw new Error('Das ist ein Kinderkonto. Ein Erwachsener muss es zuerst in eine Microsoft-Familie aufnehmen.');
    throw new Error('Xbox hat die Anmeldung abgelehnt.');
  }
  const uhs = xbox.data.DisplayClaims.xui[0].uhs;
  const minecraft = await call(fetchImpl, 'https://api.minecraftservices.com/authentication/login_with_xbox', { json: { identityToken: `XBL3.0 x=${uhs};${xsts.data.Token}` } });
  if (minecraft.status === 403) throw new Error('Mojang hat diese App noch nicht freigeschaltet (aka.ms/mce-reviewappid).');
  if (!minecraft.ok) throw new Error('Minecraft ist gerade nicht erreichbar. Bitte später erneut versuchen.');
  const profile = await call(fetchImpl, 'https://api.minecraftservices.com/minecraft/profile', { token: minecraft.data.access_token });
  if (profile.status === 404) throw new Error('Auf diesem Konto ist keine Minecraft: Java Edition.');
  if (!profile.ok) throw new Error('Das Minecraft-Profil konnte nicht geladen werden.');
  return { name: profile.data.name, uuid: profile.data.id, accessToken: minecraft.data.access_token };
}

module.exports = { deviceLogin, refresh, minecraftSession };

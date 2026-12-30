// Merkt sich die Anmeldung, verschlüsselt durch Windows. Gespeichert wird nur das Erneuerungs-Token.
const fs = require('node:fs/promises');
const path = require('node:path');
const { app, safeStorage } = require('electron');
const auth = require('./auth.js');

const file = () => path.join(app.getPath('userData'), 'konto.bin');

async function read() {
  try { return JSON.parse(safeStorage.decryptString(await fs.readFile(file()))); }
  catch { return null; }
}

async function write(account) {
  if (!safeStorage.isEncryptionAvailable()) return;
  await fs.writeFile(file(), safeStorage.encryptString(JSON.stringify(account)));
}

async function login({ clientId, showCode, fetchImpl }) {
  const tokens = await auth.deviceLogin({ clientId, showCode, fetchImpl });
  const session = await auth.minecraftSession(tokens.access_token, fetchImpl);
  await write({ clientId, refreshToken: tokens.refresh_token, name: session.name });
  return session;
}

async function session({ clientId, fetchImpl }) {
  const account = await read();
  if (!account || account.clientId !== clientId) return null;
  const tokens = await auth.refresh({ clientId, refreshToken: account.refreshToken, fetchImpl });
  const current = await auth.minecraftSession(tokens.access_token, fetchImpl);
  await write({ clientId, refreshToken: tokens.refresh_token ?? account.refreshToken, name: current.name });
  return current;
}

const name = async clientId => { const a = await read(); return a?.clientId === clientId ? a.name : null; };
const logout = () => fs.rm(file(), { force: true });

module.exports = { login, session, name, logout };

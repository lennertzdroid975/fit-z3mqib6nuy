// Verstuurt de ochtend- (7:00) of avondmelding (20:00). Abonnementen staan versleuteld in push_subs.enc;
// sleutel in secret FIT_PUSH ("vapidPrivate.aesKey"). Verlopen abonnementen (404/410) worden uit het bestand gehaald.
import webpush from 'web-push';
import { readFileSync, writeFileSync } from 'node:fs';
import { createDecipheriv, createCipheriv, randomBytes } from 'node:crypto';
const PUB = 'BATxm8eJzFNHOosuPqKiW589XoWoU0eW_mdX9j3VOja3ygK57mTc_AEDpxLVTX0UWdeFR4W_wzJj8p37AjQ7UMw';
const [priv, aesB] = (process.env.FIT_PUSH || '').split('.');
if (!priv || !aesB) { console.log('Secret FIT_PUSH ontbreekt'); process.exit(1); }
const aes = Buffer.from(aesB, 'base64url');
const nu = () => { const p = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  return +p.find(x => x.type === 'hour').value * 60 + +p.find(x => x.type === 'minute').value; };
let soort = process.env.SOORT || 'ochtend';
if (process.env.HANDMATIG !== 'true') {
  const m = nu(), SLOT = { ochtend: 7 * 60, avond: 20 * 60 };
  soort = Object.keys(SLOT).find(k => m >= SLOT[k] - 45 && m <= SLOT[k] + 39);
  if (!soort) { console.log('Niet het juiste tijdslot (' + m + ' min), overslaan'); process.exit(0); }
  if (m < SLOT[soort]) { const w = (SLOT[soort] - m) * 60000 - new Date().getSeconds() * 1000; console.log('Wacht ' + Math.round(w / 1000) + ' s'); await new Promise(r => setTimeout(r, Math.max(0, w))); }
}
const raw = Buffer.from(readFileSync('push_subs.enc', 'utf8').trim(), 'base64');
const d = createDecipheriv('aes-256-gcm', aes, raw.subarray(0, 12)); d.setAuthTag(raw.subarray(raw.length - 16));
const subs = JSON.parse(Buffer.concat([d.update(raw.subarray(12, raw.length - 16)), d.final()]).toString());
webpush.setVapidDetails('https://lennertzdroid975.github.io/fit-z3mqib6nuy/', PUB, priv);
// de app (service worker) maakt de tekst zelf, op basis van wat je al hebt ingevuld en wat er gepland staat
const body = JSON.stringify({ soort, url: 'invoer.html' });
let ok = 0; const weg = [];
for (const s of subs) {
  try { await webpush.sendNotification(s, body, { TTL: 3 * 3600, urgency: 'high' }); ok++; }
  catch (e) { console.log('Mislukt (' + (e.statusCode || '?') + ') voor ' + new URL(s.endpoint).host); if ([404, 410].includes(e.statusCode)) weg.push(s.endpoint); }
}
console.log(soort + ': verstuurd ' + ok + '/' + subs.length);
if (weg.length) {
  const rest = subs.filter(s => !weg.includes(s.endpoint)), iv = randomBytes(12), c = createCipheriv('aes-256-gcm', aes, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(rest)), c.final(), c.getAuthTag()]);
  writeFileSync('push_subs.enc', Buffer.concat([iv, ct]).toString('base64')); console.log('Opgeruimd: ' + weg.length);
}
if (!ok && subs.length && !weg.length) process.exit(1);

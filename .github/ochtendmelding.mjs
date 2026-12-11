// Verstuurt de ochtendmelding. Abonnementen staan versleuteld in push_subs.enc; sleutel in secret FIT_PUSH ("vapidPrivate.aesKey").
import webpush from 'web-push';
import { readFileSync } from 'node:fs';
import { createDecipheriv } from 'node:crypto';
const PUB = 'BATxm8eJzFNHOosuPqKiW589XoWoU0eW_mdX9j3VOja3ygK57mTc_AEDpxLVTX0UWdeFR4W_wzJj8p37AjQ7UMw';
const [priv, aes] = (process.env.FIT_PUSH || '').split('.');
if (!priv || !aes) { console.log('Secret FIT_PUSH ontbreekt'); process.exit(1); }
const nu = () => { const p = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  return +p.find(x => x.type === 'hour').value * 60 + +p.find(x => x.type === 'minute').value; };
if (process.env.HANDMATIG !== 'true') {
  let m = nu();
  if (m < 6 * 60 + 15 || m > 7 * 60 + 39) { console.log('Niet het juiste tijdslot (' + m + ' min), overslaan'); process.exit(0); }
  if (m < 7 * 60) { const w = (7 * 60 - m) * 60000 - new Date().getSeconds() * 1000; console.log('Wacht ' + Math.round(w / 1000) + ' s tot 7:00'); await new Promise(r => setTimeout(r, Math.max(0, w))); }
}
const b = readFileSync('push_subs.enc', 'utf8').trim(), raw = Buffer.from(b, 'base64');
const d = createDecipheriv('aes-256-gcm', Buffer.from(aes, 'base64url'), raw.subarray(0, 12));
d.setAuthTag(raw.subarray(raw.length - 16));
const subs = JSON.parse(Buffer.concat([d.update(raw.subarray(12, raw.length - 16)), d.final()]).toString());
webpush.setVapidDetails('https://lennertzdroid975.github.io/fit-z3mqib6nuy/', PUB, priv);
const dag = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', weekday: 'long' }).format(new Date());
const body = JSON.stringify({ title: 'Goedemorgen Len', body: 'Fijne ' + dag + '! Gewicht, achilles en werkdag invullen? Tik hier.', url: 'invoer.html' });
let ok = 0;
for (const s of subs) {
  try { await webpush.sendNotification(s, body, { TTL: 3 * 3600, urgency: 'high' }); ok++; }
  catch (e) { console.log('Mislukt (' + (e.statusCode || '?') + ') voor ' + new URL(s.endpoint).host); }
}
console.log('Verstuurd: ' + ok + '/' + subs.length);
if (!ok && subs.length) process.exit(1);

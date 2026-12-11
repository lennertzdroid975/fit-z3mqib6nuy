// League-meldingen (eigenaar: Len's League-project). Stuurt league-melding.json als pushmelding naar de LZ-app.
// Zelfde abonnementen en sleutel als de sportmeldingen (push_subs.enc + secret FIT_PUSH); dit script past push_subs.enc niet aan.
// league-melding.json: {"id":"...","titel":"...","tekst":"...","url":"league.html","tot":"ISO-tijd"}; na "tot" wordt hij niet meer verstuurd.
import webpush from 'web-push';
import { readFileSync } from 'node:fs';
import { createDecipheriv } from 'node:crypto';
const PUB = 'BATxm8eJzFNHOosuPqKiW589XoWoU0eW_mdX9j3VOja3ygK57mTc_AEDpxLVTX0UWdeFR4W_wzJj8p37AjQ7UMw';
const [priv, aesB] = (process.env.FIT_PUSH || '').split('.');
if (!priv || !aesB) { console.log('Secret FIT_PUSH ontbreekt'); process.exit(1); }
const m = JSON.parse(readFileSync('league-melding.json', 'utf8'));
if (!m || !m.titel) { console.log('Geen melding'); process.exit(0); }
if (process.env.HANDMATIG !== 'true' && m.tot && new Date(m.tot) < new Date()) { console.log('Melding verlopen (' + m.tot + '), overslaan'); process.exit(0); }
const aes = Buffer.from(aesB, 'base64url'), raw = Buffer.from(readFileSync('push_subs.enc', 'utf8').trim(), 'base64');
const d = createDecipheriv('aes-256-gcm', aes, raw.subarray(0, 12)); d.setAuthTag(raw.subarray(raw.length - 16));
const subs = JSON.parse(Buffer.concat([d.update(raw.subarray(12, raw.length - 16)), d.final()]).toString());
webpush.setVapidDetails('https://lennertzdroid975.github.io/fit-z3mqib6nuy/', PUB, priv);
// soort 'league' valt in de service worker in de standaardtak: die toont title/body/url uit de melding zelf
const body = JSON.stringify({ soort: 'league', title: m.titel, body: m.tekst || '', url: m.url || 'league.html' });
let ok = 0, verlopen = 0;
for (const s of subs) {
  try { await webpush.sendNotification(s, body, { TTL: 6 * 3600, urgency: 'normal' }); ok++; }
  catch (e) { if ([404, 410].includes(e.statusCode)) verlopen++; console.log('Mislukt (' + (e.statusCode || '?') + ') voor ' + new URL(s.endpoint).host); }
}
console.log('league: verstuurd ' + ok + '/' + subs.length + ' (' + (m.id || '') + ')');
// verlopen abonnementen ruimt de sportworkflow op; alleen echte fouten laten falen
if (!ok && subs.length > verlopen) process.exit(1);

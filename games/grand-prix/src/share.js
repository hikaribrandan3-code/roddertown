// Draws the shareable result card on a canvas. No upload, no tracking: the picture is made on the phone.
import { img } from './assets.js'; import { t, fmt, lang } from './i18n.js';
const CREAM = '#f7ecd2', RED = '#c8322a', INK = '#2a272d', GOLD = '#f2b632', TEAL = '#1f8c88';
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
export async function card(res) { // {car, ci, pos|null, total, best, record}
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); await Promise.all(['400 90px Lobster', '400 60px "Racing Sans One"', '600 40px "Barlow Condensed"'].map(f => document.fonts.load(f).catch(() => 0)));
  const [bg, turn, face] = await Promise.all([img('ui/card.webp'), img(`turn/${res.car}_${res.ci}.webp`), img(`ui/face_${res.driver}.webp`)]);
  c.fillStyle = CREAM; c.fillRect(0, 0, W, H); c.drawImage(bg, 0, 0, bg.width, bg.height, 0, 0, W, W * bg.height / bg.width); const g = c.createLinearGradient(0, 430, 0, 690); g.addColorStop(0, 'rgba(247,236,210,0)'); g.addColorStop(1, CREAM); c.fillStyle = g; c.fillRect(0, 430, W, 262);
  // enamel sign
  c.save(); c.shadowColor = 'rgba(40,20,10,.45)'; c.shadowBlur = 36; c.shadowOffsetY = 14; const cg = c.createLinearGradient(0, 60, 0, 372); ['#fdfdfb', '#aeb4ba', '#f4f5f4', '#8b9198'].forEach((k, i) => cg.addColorStop([0, .45, .55, 1][i], k)); c.fillStyle = cg; rr(c, 90, 56, 900, 320, 54); c.fill(); c.restore(); c.fillStyle = RED; rr(c, 104, 70, 872, 292, 44); c.fill(); c.strokeStyle = CREAM; c.lineWidth = 5; rr(c, 120, 86, 840, 260, 34); c.stroke();
  c.textAlign = 'center'; c.fillStyle = '#fff6df'; c.font = '400 158px Lobster'; c.fillText('Roddertown', W / 2, 236); c.fillStyle = INK; rr(c, 330, 262, 420, 66, 16); c.fill(); c.fillStyle = GOLD; c.font = '400 50px "Racing Sans One"'; c.fillText('GRAND PRIX', W / 2, 313);
  // car
  const f = 23, fw = turn.width / 6, fh = turn.height / 4; c.drawImage(turn, (f % 6) * fw, Math.floor(f / 6) * fh, fw, fh, 90, 420, 900, 900 * fh / fw);
  // plate
  c.fillStyle = INK; c.font = '400 62px "Racing Sans One"'; fit(c, t('cardTitle'), 62, 960); c.fillText(t('cardTitle'), W / 2, 968);
  c.save(); c.beginPath(); c.arc(188, 1108, 82, 0, 7); c.fillStyle = TEAL; c.fill(); c.clip(); c.drawImage(face, 98, 1012, 180, 180); c.restore(); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(188, 1108, 82, 0, 7); c.stroke();
  const cells = [[t('pos'), res.pos ? t('ord')(res.pos) : t('trial')], [t('total'), fmt(res.total)], [t('best'), fmt(res.best)]]; cells.forEach(([k, v], i) => { const x = 300 + i * 236, w = 220; c.fillStyle = i ? '#fff8e6' : RED; rr(c, x, 1022, w, 172, 22); c.fill(); c.fillStyle = i ? '#7a5b41' : '#ffe9c9'; c.font = '600 34px "Barlow Condensed"'; c.fillText(k, x + w / 2, 1070); c.fillStyle = i ? INK : '#fff6df'; fit(c, v, 66, w - 28, '"Racing Sans One"'); c.fillText(v, x + w / 2, 1150); });
  c.fillStyle = INK; c.fillRect(0, 1240, W, 110); for (let i = 0; i < 36; i++) { c.fillStyle = i % 2 ? CREAM : INK; c.fillRect(i * 30, 1232, 30, 12); c.fillStyle = i % 2 ? INK : CREAM; c.fillRect(i * 30, 1244, 30, 12); }
  c.fillStyle = GOLD; c.textAlign = 'left'; c.font = '400 40px "Racing Sans One"'; c.fillText(t(res.car)[0], 48, 1314); c.textAlign = 'right'; c.fillStyle = CREAM; c.font = '600 34px "Barlow Condensed"'; c.fillText(t('cardFoot'), W - 48, 1313); return cv;
}
function fit(c, s, size, max, fam = '"Racing Sans One"') { do { c.font = `400 ${size}px ${fam}`; size -= 2; } while (c.measureText(s).width > max && size > 20); }
export const text = res => t(res.pos ? 'shareText' : 'shareTrial').replace('{pos}', res.pos ? t('ord')(res.pos) : '').replace('{car}', t(res.car)[0]).replace('{lap}', fmt(res.best) + ' s');

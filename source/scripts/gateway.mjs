// Passerelle de test : route /auth, /rest, /functions ; imite Storage en mémoire (les vraies règles sont dans la migration) ; reçoit les e-mails.
import http from 'node:http'; import net from 'node:net'; import jwt from 'jsonwebtoken';
const S = process.env.STACK_SECRET, files = new Map(); let mails = [];
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
const proxy = (req, res, port, path) => {
  const h = { ...req.headers }; delete h.origin; if (h.authorization === `Bearer ${h.apikey}` && h.apikey === 'anon-test') delete h.authorization;
  const p = http.request({ host: '127.0.0.1', port, path, method: req.method, headers: h }, (r) => { const o = { ...r.headers }; for (const k of Object.keys(o)) if (k.startsWith('access-control')) delete o[k]; res.writeHead(r.statusCode, { ...o, ...cors }); r.pipe(res); });
  p.on('error', () => { res.writeHead(503, cors); res.end('{}'); }); req.pipe(p);
};
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  const u = req.url;
  if (u === '/__mails') { res.writeHead(200, cors); return res.end(JSON.stringify(mails)); }
  if (u.startsWith('/auth/v1')) return proxy(req, res, 9999, u.slice(8) || '/');
  if (u.startsWith('/rest/v1')) return proxy(req, res, 3000, u.slice(8) || '/');
  if (u.startsWith('/functions/v1/')) return proxy(req, res, u.includes('weather') ? 8001 : 8002, u.slice(13));
  if (u.startsWith('/storage/v1/')) {
    let sub = null; try { sub = jwt.verify((req.headers.authorization || '').slice(7), S).sub; } catch {}
    const parts = []; req.on('data', (d) => parts.push(d)); req.on('end', () => {
      const send = (c, b, t = 'application/json') => { res.writeHead(c, { ...cors, 'content-type': t }); res.end(b); }, body = Buffer.concat(parts);
      const signed = u.match(/object\/sign\/photos\/([^?]+)\?token=/);
      if (signed && req.method === 'GET') { const f = files.get(signed[1]); return f ? send(200, f, 'image/jpeg') : send(404, '{}'); }
      if (!sub) return send(403, '{"message":"refusé"}');
      if (u.includes('/object/sign/photos')) { const ps = JSON.parse(body).paths; return send(200, JSON.stringify(ps.map((p) => p.startsWith(sub + '/') && files.has(p) ? { path: p, signedURL: `/object/sign/photos/${p}?token=t`, error: null } : { path: p, signedURL: null, error: 'introuvable' }))); }
      if (req.method === 'DELETE') { for (const p of JSON.parse(body).prefixes) if (p.startsWith(sub + '/')) files.delete(p); return send(200, '[]'); }
      if (u.includes('/object/list/')) return send(200, JSON.stringify([...files.keys()].filter((k) => k.startsWith(sub + '/')).map((k) => ({ name: k.split('/')[1] }))));
      const m = u.match(/object\/photos\/(.+)/); if (m && m[1].startsWith(sub + '/')) {
        const i = body.indexOf('\r\n\r\n', body.indexOf('filename')); files.set(m[1], i > 0 ? body.subarray(i + 4, body.lastIndexOf('\r\n--')) : body); return send(200, JSON.stringify({ Key: m[1], path: m[1] })); }
      send(403, '{"message":"refusé"}');
    }); return;
  }
  res.writeHead(404, cors); res.end();
}).listen(54321, '127.0.0.1');
net.createServer((s) => { let d = false, buf = ''; s.write('220 test\r\n'); s.on('error', () => {}); s.on('data', (x) => { const t = x.toString();
  if (d) { buf += t; if (buf.includes('\r\n.\r\n')) { mails.push(buf); buf = ''; d = false; s.write('250 ok\r\n'); } return; }
  for (const l of t.split('\r\n').filter(Boolean)) { if (/^DATA/i.test(l)) { d = true; s.write('354 go\r\n'); } else if (/^QUIT/i.test(l)) s.end('221 bye\r\n'); else s.write('250 ok\r\n'); } }); }).listen(2525, '127.0.0.1');

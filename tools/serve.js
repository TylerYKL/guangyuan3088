const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const mime = {'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json;charset=utf-8','.md':'text/plain;charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
const port = Number(process.argv[2]) || 8123;
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(root, p);
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, {'content-type': mime[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache'});
    res.end(d);
  });
}).listen(port, '127.0.0.1', () => console.log('光渊纪元 3088 → http://127.0.0.1:' + port + '/index.html'));

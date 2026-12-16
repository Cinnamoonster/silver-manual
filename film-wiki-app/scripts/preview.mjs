import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
const dir = resolve(process.argv[2] || 'dist')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
}
if (!existsSync(dir + '/index.html')) throw Error('请先构建 Web 预览')
const port = Number(process.env.PORT || 8090)
createServer((req, res) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp')
  res.setHeader('Cache-Control', 'no-store')
  const path = req.url.split('?')[0]
  const f = resolve(dir, '.' + (path === '/' ? '/index.html' : path))
  if (path === '/favicon.ico') {
    res.writeHead(204).end()
    return
  }
  if (!f.startsWith(dir + sep) || !existsSync(f) || !statSync(f).isFile()) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type', types[extname(f)] || 'application/octet-stream')
  createReadStream(f)
    .on('error', () => res.destroy())
    .pipe(res)
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))

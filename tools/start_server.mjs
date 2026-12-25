// Local builds only. Use one origin for both visits so the second can use the HTTP cache.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
const types = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.webp':'image/webp', '.avif':'image/avif', '.jpg':'image/jpeg', '.png':'image/png', '.woff2':'font/woff2', '.css':'text/css', '.ogg':'audio/ogg' }

export async function serve(folder) {
  const root = resolve(folder)
  const server = createServer(async (req,res) => {
    try {
      const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname)
      const file = resolve(root, path==='/'?'index.html':'.'+path)
      if (!file.startsWith(root+sep)) throw Error()
      const data = await readFile(file)
      res.writeHead(200, { 'Content-Type':types[extname(file)]??'application/octet-stream',
        'Cache-Control':file.endsWith('.html')?'no-cache':'public, max-age=3600' }).end(data)
    } catch { res.writeHead(404).end() }
  })
  await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok))
  return { url:'http://127.0.0.1:'+server.address().port+'/', close:()=>server.close() }
}

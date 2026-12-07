// Proof capture: opens each source, highlights the key text, saves full + crop screenshots.
// usage: node proof.js [filter-substring] [--concurrency N] [--only-missing]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const HERE = __dirname, ROOT = path.dirname(HERE), OUT = path.join(ROOT, 'proof');
fs.mkdirSync(OUT, { recursive: true });
const jobs = JSON.parse(fs.readFileSync(path.join(HERE, 'jobs.json'), 'utf8'));
const idxFile = path.join(OUT, 'index.json');
const index = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, 'utf8')) : {};
const args = process.argv.slice(2);
const filt = args.find(a => !a.startsWith('--') && !/^\d+$/.test(a)) || '';
const conc = +(args[args.indexOf('--concurrency') + 1] || 3) || 3;
const onlyMissing = args.includes('--only-missing');
const todo = jobs.filter(j => (!filt || j.id.includes(filt) || j.url.includes(filt)) && (!onlyMissing || !index[j.id] || index[j.id].status !== 'ok'));
const stamp = () => new Date().toLocaleString('sv-SE', { timeZone: 'Africa/Maputo' }).replace(' ', ' ') + ' (Africa/Maputo)';

function stampImage(file, url, when) {
  // add a footer bar with URL + capture time (ImageMagick if present, else Python PIL)
  const py = `
import sys
from PIL import Image, ImageDraw, ImageFont
f,u,w=sys.argv[1:4]
im=Image.open(f).convert('RGB'); W,H=im.size
bar=Image.new('RGB',(W,H+46),(14,22,40)); bar.paste(im,(0,0))
d=ImageDraw.Draw(bar)
try: font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
except: font=ImageFont.load_default()
u=u if len(u)<150 else u[:147]+'...'
d.text((10,H+6),'Fonte: '+u,fill=(240,240,240),font=font)
d.text((10,H+25),'Capturado: '+w+'  ·  KingBalas Ltd',fill=(212,175,55),font=font)
bar.save(f)`;
  execFileSync('python3', ['-c', py, file, url, when]);
}

async function capturePdf(job, buf, when) {
  const tmp = path.join(HERE, 'tmp'); fs.mkdirSync(tmp, { recursive: true });
  const pdf = path.join(tmp, job.id + '.pdf'); fs.writeFileSync(pdf, buf);
  const py = `
import sys,subprocess,re,html,unicodedata
pdf,out,needles=sys.argv[1],sys.argv[2],sys.argv[3:]
x=subprocess.run(['pdftotext','-bbox-layout',pdf,'-'],capture_output=True,text=True).stdout
pages=re.split(r'<page ',x)[1:]
def n(s): return unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
for pi,pg in enumerate(pages,1):
  W=float(re.search(r'width="([\\d.]+)"',pg).group(1)); H=float(re.search(r'height="([\\d.]+)"',pg).group(1))
  for ln in re.findall(r'<line [^>]*>(.*?)</line>',pg,re.S):
    words=re.findall(r'<word xMin="([\\d.]+)" yMin="([\\d.]+)" xMax="([\\d.]+)" yMax="([\\d.]+)">(.*?)</word>',ln)
    text=' '.join(html.unescape(w[4]) for w in words)
    for nd in needles:
      if n(nd) in n(text):
        subprocess.run(['pdftoppm','-f',str(pi),'-l',str(pi),'-r','110','-png','-singlefile',pdf,out])
        from PIL import Image,ImageDraw
        im=Image.open(out+'.png').convert('RGB'); s=im.size[0]/W
        x0=min(float(w[0]) for w in words)*s; y0=min(float(w[1]) for w in words)*s; x1=max(float(w[2]) for w in words)*s; y1=max(float(w[3]) for w in words)*s
        ov=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(ov); d.rectangle([x0-4,y0-3,x1+4,y1+3],fill=(255,235,0,110),outline=(220,0,0,255),width=3)
        im=Image.alpha_composite(im.convert('RGBA'),ov).convert('RGB'); im.save(out+'_full.jpg',quality=60)
        cx,cy=(x0+x1)/2,(y0+y1)/2; L=max(0,min(im.size[0]-1200,cx-600)); T=max(0,min(im.size[1]-800,cy-400))
        im.crop((L,T,min(im.size[0],L+1200),min(im.size[1],T+800))).save(out+'_crop.png')
        print('FOUND',pi,text[:200]); sys.exit(0)
print('NOTFOUND')`;
  const base = path.join(OUT, job.id);
  const r = execFileSync('python3', ['-c', py, pdf, base, ...job.needles]).toString().trim();
  try { fs.unlinkSync(base + '.png'); } catch {}
  if (r.startsWith('FOUND')) { stampImage(base + '_crop.png', job.url, when); return { status: 'ok', quote: r.replace(/^FOUND \d+ /, '').slice(0, 200), full: job.id + '_full.jpg', crop: job.id + '_crop.png' }; }
  return { status: 'not_found', quote: '' };
}

async function run(job, browser) {
  const when = stamp();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-PT', userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36' });
  const page = await ctx.newPage();
  let res = { id: job.id, kind: job.kind, url: job.url, captured: when };
  try {
    if (/\.pdf($|\?)/i.test(job.url)) {
      const r = await ctx.request.get(job.url, { timeout: 60000 });
      if (!r.ok()) throw Object.assign(new Error('HTTP ' + r.status()), { blocked: true });
      Object.assign(res, await capturePdf(job, await r.body(), when));
    } else {
      const resp = await page.goto(job.url, { timeout: 60000, waitUntil: 'domcontentloaded' });
      res.http = resp ? resp.status() : null;
      await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(job.url.includes('worldbank.org') ? 4000 : 1500);
      for (const t of ['Accept all', 'Accept All', 'Accept', 'Aceitar', 'Aceitar todos', 'Concordo', 'I agree', 'Agree', 'OK', 'Got it', 'Alle akzeptieren', 'Akzeptieren']) {
        const b = page.getByRole('button', { name: t, exact: true });
        if (await b.count().catch(() => 0)) { await b.first().click({ timeout: 2000 }).catch(() => {}); }
      }
      const found = await page.evaluate((needles) => {
        const norm = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-').toLowerCase();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const t = norm(node.nodeValue);
          for (const nd of needles) {
            const i = t.indexOf(norm(nd));
            if (i >= 0 && node.parentElement && node.parentElement.offsetParent !== null) {
              const range = document.createRange(); range.setStart(node, i); range.setEnd(node, i + nd.length);
              const mark = document.createElement('mark'); mark.id = '__kb_proof';
              mark.style.cssText = 'background:#ffeb3b !important;color:#000 !important;outline:3px solid #e00 !important;outline-offset:2px;';
              try { range.surroundContents(mark); } catch (e) { node.parentElement.style.cssText += ';background:#ffeb3b;outline:3px solid #e00'; node.parentElement.id = '__kb_proof'; }
              const el = document.getElementById('__kb_proof'); el.scrollIntoView({ block: 'center' });
              const ctx = (el.closest('p,li,td,div') || el.parentElement).innerText.replace(/\s+/g, ' ').trim();
              return { needle: nd, quote: ctx.slice(0, 220) };
            }
          }
        }
        return null;
      }, job.needles);
      const base = path.join(OUT, job.id);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.screenshot({ path: base + '_full.jpg', type: 'jpeg', quality: 55, fullPage: h <= 6000, clip: h > 6000 ? undefined : undefined });
      if (found) {
        const box = await page.evaluate(() => { const r = document.getElementById('__kb_proof').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height, W: document.documentElement.scrollWidth }; });
        const x = Math.max(0, Math.min(box.W - 1200, box.x + box.w / 2 - 600)), y = Math.max(0, box.y + box.h / 2 - 400);
        await page.screenshot({ path: base + '_crop.png', fullPage: true, clip: { x, y, width: 1200, height: 800 } });
        stampImage(base + '_crop.png', job.url, when);
        Object.assign(res, { status: 'ok', needle: found.needle, quote: found.quote, full: job.id + '_full.jpg', crop: job.id + '_crop.png' });
      } else {
        const blocked = res.http >= 400 || /captcha|access denied|forbidden|cloudflare|just a moment/i.test(await page.title().catch(() => ''));
        Object.assign(res, { status: blocked ? 'blocked' : 'not_found', full: job.id + '_full.jpg' });
      }
    }
  } catch (e) {
    Object.assign(res, { status: e.blocked ? 'blocked' : 'error', error: String(e.message).slice(0, 160) });
  }
  await ctx.close();
  index[job.id] = res;
  console.log(res.status.padEnd(9), job.id, (res.quote || res.error || '').slice(0, 90));
}

(async () => {
  const browser = await chromium.launch({ args: ['--lang=pt-PT'] });
  let i = 0;
  await Promise.all(Array.from({ length: conc }, async () => { while (i < todo.length) { const j = todo[i++]; await run(j, browser); if (i % 10 === 0) fs.writeFileSync(idxFile, JSON.stringify(index, null, 1)); } }));
  fs.writeFileSync(idxFile, JSON.stringify(index, null, 1));
  await browser.close();
  const c = {}; Object.values(index).forEach(r => c[r.status] = (c[r.status] || 0) + 1); console.log('TOTAL', c);
})();

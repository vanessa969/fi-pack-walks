// Builds cloudflare/public/index.html (+ walk-ids.json) from Index.html, Hero.html and the walk data in Code.gs.
const fs = require('fs'), vm = require('vm'), d = __dirname;
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(d + '/Code.gs', 'utf8').replace(/^const /gm, 'var '), ctx);
fs.mkdirSync(d + '/cloudflare/public/img', { recursive: true });
fs.copyFileSync(d + '/hero.jpg', d + '/cloudflare/public/img/hero.jpg');
const html = fs.readFileSync(d + '/Index.html', 'utf8')
  .replace("<?!= include('Hero') ?>", '/img/hero.jpg')
  .replace('<?!= walksJson ?>', JSON.stringify(ctx.WALKS))
  .replace('<?= waiverVersion ?>', ctx.CONFIG.WAIVER_VERSION)
  .replace('<script>', "<script>window.SIGNUP_ENDPOINT = '/api/signup';</script>\n<script>")
  .replace('<head>', '<head>\n<meta name="robots" content="noindex">');
if (/<\?/.test(html)) throw new Error('unreplaced template tag');
fs.writeFileSync(d + '/cloudflare/public/index.html', html);
fs.writeFileSync(d + '/cloudflare/src/walk-ids.json', JSON.stringify(ctx.WALKS.map(w => w.id)));
console.log('built cloudflare/public', ctx.WALKS.length, 'walks');

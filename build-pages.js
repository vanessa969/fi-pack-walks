// Builds docs/ for GitHub Pages from Index.html, hero.jpg and the walk data in Code.gs.
// The form posts straight to the Apps Script web app, which writes to the sign-up sheet and sends the confirmation email.
const fs = require('fs'), vm = require('vm'), d = __dirname;
const SIGNUP_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyHACJlDWR3k2uJz-ITyXa2XGnG4qUmdiOp715B_-whVlODiiidtDPIPmlR1-LzrIfv/exec';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(d + '/Code.gs', 'utf8').replace(/^const /gm, 'var '), ctx);
fs.mkdirSync(d + '/docs/img', { recursive: true });
fs.copyFileSync(d + '/hero.jpg', d + '/docs/img/hero.jpg');
const html = fs.readFileSync(d + '/Index.html', 'utf8')
  .replace("<?!= include('Hero') ?>", 'img/hero.jpg')
  .replace('<?!= walksJson ?>', JSON.stringify(ctx.WALKS))
  .replace('<?= waiverVersion ?>', ctx.CONFIG.WAIVER_VERSION)
  .replace('<script>', `<script>window.SIGNUP_ENDPOINT = '${SIGNUP_ENDPOINT}';</script>\n<script>`)
  // Keeps search engines out until launch. Delete this line and rebuild when sign-ups open.
  .replace('<head>', '<head>\n<meta name="robots" content="noindex">');
if (/<\?/.test(html)) throw new Error('unreplaced template tag');
fs.writeFileSync(d + '/docs/index.html', html);
fs.writeFileSync(d + '/docs/.nojekyll', '');
console.log('built docs/', ctx.WALKS.length, 'walks');

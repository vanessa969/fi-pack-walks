// Local preview: renders Index.html with the real walk data from Code.gs (no Google needed).
const fs = require('fs'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/Code.gs', 'utf8').replace(/^const /gm, 'var '), ctx);
let html = fs.readFileSync(__dirname + '/Index.html', 'utf8')
  .replace("<?!= include('Hero') ?>", fs.readFileSync(__dirname + '/Hero.html', 'utf8'))
  .replace('<?!= walksJson ?>', JSON.stringify(ctx.WALKS))
  .replace('<?= waiverVersion ?>', ctx.CONFIG.WAIVER_VERSION);
fs.writeFileSync(__dirname + '/preview.html', html);
console.log('wrote preview.html', ctx.WALKS.length, 'walks');

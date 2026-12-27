// Run after changing any script or style:  node tools/stamp.js
// Marks each file in index.html with a code made from its contents, so a cached page never loads files from another version.
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '..', f);
const stamp = html => html.replace(/(src|href)="([\w-]+\.(?:js|css))(?:\?v=\w*)?"/g, (_, a, f) => `${a}="${f}?v=${require('crypto').createHash('sha1').update(fs.readFileSync(at(f))).digest('hex').slice(0, 8)}"`);
if (require.main === module) fs.writeFileSync(at('index.html'), stamp(fs.readFileSync(at('index.html'), 'utf8')));
module.exports = stamp;

const fs = require('node:fs')
const path = require('node:path')
const {zipSync} = require('fflate')
const docs = path.resolve(__dirname, '../docs')
const files = {}
const html = fs.readFileSync(path.join(docs, 'index.html'), 'utf8')
files['OPEN EXAM LIBRARY.html'] = Buffer.from(html
  .replace('<link rel="manifest" href="manifest.webmanifest">', '')
  .replaceAll('"assets/', '"App/')
  .replace('keep the folders together', 'keep the App folder beside this HTML file'))
const assets = path.join(docs, 'assets')
for (const name of fs.readdirSync(assets, {recursive:true})) {
  const file = path.join(assets, name)
  if (fs.statSync(file).isFile()) files['App/'+name.split(path.sep).join('/')] = fs.readFileSync(file)
}
fs.writeFileSync(path.resolve(__dirname, '../Exam-Library-Portable.zip'), zipSync(files))

const fs=require('node:fs')
const libs={'fflate':'umd/index.js','fzstd':'umd/index.js','sql.js':'dist/sql-wasm-inline.js'}
fs.mkdirSync('../docs/assets/vendor',{recursive:true})
for(const [name,path] of Object.entries(libs)){
 const dir='node_modules/'+name+'/'
 const license=fs.readFileSync(dir+'LICENSE','utf8')
 const js=fs.readFileSync(dir+path,'utf8')
 fs.writeFileSync('../docs/assets/vendor/'+name.replace('.js','')+'.js','/* '+license+' */\n'+js)
}

const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dest=path.join(root,'.deploy-game.local.assets');
if(path.dirname(dest)!==root||path.basename(dest)!=='.deploy-game.local.assets')throw Error('Unsafe asset path');
const files=JSON.parse(fs.readFileSync(path.join(root,'site-assets.json'),'utf8'));
for(const relative of files){if(path.isAbsolute(relative)||relative.split(/[\\/]/).includes('..'))throw Error('Invalid asset path');if(!fs.statSync(path.join(root,relative)).isFile())throw Error('Missing asset: '+relative)}
fs.rmSync(dest,{recursive:true,force:true});fs.mkdirSync(dest,{recursive:true});
for(const relative of files){const out=path.join(dest,relative);fs.mkdirSync(path.dirname(out),{recursive:true});fs.copyFileSync(path.join(root,relative),out)}
console.log('Prepared '+files.length+' public assets; worker source, config and local files excluded');

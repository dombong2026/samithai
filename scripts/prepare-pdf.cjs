'use strict';
// Build-time only: each platform resolves its own exact locked dependency and
// copies unmodified browser assets. No CDN, no runtime npm/node requirement.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const target=process.argv[2];
if(!['web','desktop'].includes(target))throw Error('Choose web or desktop');
const project=target==='web'?root:path.join(root,'apps','desktop');
const packageFile=path.join(project,'node_modules','pdfjs-dist','package.json');
const source=path.dirname(packageFile),version=JSON.parse(fs.readFileSync(packageFile,'utf8')).version;
const locked=JSON.parse(fs.readFileSync(path.join(project,'package.json'),'utf8')).devDependencies['pdfjs-dist'];
if(version!==locked)throw Error('PDF.js version differs from exact pin');
const output=target==='web'?path.join(root,'public','assets','pdfjs'):path.join(project,'runtime','renderer','pdfjs');
fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});
const assets=[['build/pdf.min.mjs','pdf.module.js'],['build/pdf.worker.min.mjs','pdf.worker.js'],['LICENSE','LICENSE.txt']];
const manifest={version,files:{}};
for(const [from,to] of assets){
 const bytes=fs.readFileSync(path.join(source,from));fs.writeFileSync(path.join(output,to),bytes);
 manifest.files[to]=crypto.createHash('sha256').update(bytes).digest('hex');
}
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Prepared independently bundled local PDF.js '+version+' for '+target);

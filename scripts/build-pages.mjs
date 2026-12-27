import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'.pages-site');
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(output,{recursive:true});

for(const item of ['index.html','styles.css','app.js','catalog-list.json','robots.txt','assets']){
  fs.cpSync(path.join(root,item),path.join(output,item),{recursive:true});
}

const prefix='/raxol-cote-divoire';
const htmlPath=path.join(output,'index.html');
const appHash=crypto.createHash('sha256').update(fs.readFileSync(path.join(output,'app.js'))).digest('hex').slice(0,12);
const html=fs.readFileSync(htmlPath,'utf8').replace(/(["'])\/(assets|styles\.css|app\.js|catalog-list\.json|boutique\/)/g,(_match,quote,target)=>quote+prefix+'/'+target).replaceAll(`${prefix}/app.js"`,`${prefix}/app.js?v=${appHash}"`);
fs.writeFileSync(htmlPath,html);
fs.writeFileSync(path.join(output,'404.html'),html);

// Démo publiée dans /demo/ (construite avant avec « npm run build » dans demo/)
const demo=path.join(root,'demo','dist');
if(fs.existsSync(demo))fs.cpSync(demo,path.join(output,'demo'),{recursive:true});

import fs from 'node:fs';
import path from 'node:path';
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
const html=fs.readFileSync(htmlPath,'utf8').replace(/(["'])\/(assets|styles\.css|app\.js|catalog-list\.json|boutique\/)/g,(_match,quote,target)=>quote+prefix+'/'+target);
fs.writeFileSync(htmlPath,html);
fs.writeFileSync(path.join(output,'404.html'),html);

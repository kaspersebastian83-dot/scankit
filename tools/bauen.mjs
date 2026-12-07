// Baut index.html aus src/app.html: bettet three.js samt Draco-Entpacker (vendor/), spektron-ordner.js und das Logo ein.
// Aufruf: node tools/bauen.mjs        (mit --pruefen: nur vergleichen, Fehler wenn index.html nicht aktuell ist)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),V='vendor/three-0.187.0/';
const lies=p=>fs.readFileSync(path.join(root,p),'utf8');
const three=lies(V+'scankit-three.js'),dracoJs=lies(V+'draco_wasm_wrapper.js'),dracoWasm=lies(V+'draco_decoder.wasm.base64.txt'),so=lies('spektron-ordner.js'),logo=lies('tools/logo.svg').trim();
for(const [n,t] of [['scankit-three.js',three],['draco_wasm_wrapper.js',dracoJs],['spektron-ordner.js',so]])if(/<\/script/i.test(t))throw Error(n+' enthält </script – so nicht einbettbar');
let html=lies('src/app.html');
const ersetze=(marke,text)=>{if(html.split(marke).length!==2)throw Error('Marke fehlt oder steht mehrfach: '+marke);html=html.split(marke).join(text);};
ersetze('/*@@THREE_JS@@*/',three.trim());ersetze('/*@@DRACO_JS@@*/',dracoJs.trim());ersetze('/*@@DRACO_WASM@@*/',dracoWasm.trim());ersetze('/*@@SPEKTRON_ORDNER@@*/',so.trim());ersetze('<!--@@LOGO@@-->',logo);
const ziel=path.join(root,'index.html');
if(process.argv.includes('--pruefen')){const alt=fs.existsSync(ziel)?fs.readFileSync(ziel,'utf8'):'';if(alt!==html){console.error('index.html ist nicht aktuell – bitte „node tools/bauen.mjs“ ausführen.');process.exit(1);}console.log('index.html ist aktuell.');}
else{fs.writeFileSync(ziel,html);console.log('index.html gebaut ('+Math.round(html.length/1024)+' KB).');}

// Bündelt three.js (MIT) für ScanKit neu. Nur nötig, wenn die three.js-Fassung wechselt – das Ergebnis liegt in vendor/ im Repository.
// Aufruf in einem Ordner, in dem „npm install three@0.187.0 esbuild“ gelaufen ist:
//   node <repo>/tools/three-bauen.mjs <ordner mit node_modules>
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),nm=path.resolve(process.argv[2]||'.','node_modules');
const esbuild=await import(pathToFileURL(path.join(nm,'esbuild/lib/main.js')).href);
const ver=JSON.parse(fs.readFileSync(path.join(nm,'three/package.json'),'utf8')).version,ziel=path.join(root,'vendor','three-'+ver);
fs.mkdirSync(ziel,{recursive:true});
await esbuild.build({entryPoints:[path.join(root,'vendor/three-eintrag.mjs')],bundle:true,minify:true,format:'iife',globalName:'SK3',target:'es2020',nodePaths:[nm],
  alias:{'three/addons':path.join(nm,'three/examples/jsm'),'three':path.join(nm,'three/build/three.module.js')},legalComments:'inline',define:{'import.meta.url':'"https://scankit.invalid/three/loaders/x.js"'},  // der Draco-Entpacker kommt eingebettet aus index.html, nie von dieser Adresse
  outfile:path.join(ziel,'scankit-three.js')});
const draco=path.join(nm,'three/examples/jsm/libs/draco/gltf');
fs.copyFileSync(path.join(draco,'draco_wasm_wrapper.js'),path.join(ziel,'draco_wasm_wrapper.js'));
fs.writeFileSync(path.join(ziel,'draco_decoder.wasm.base64.txt'),fs.readFileSync(path.join(draco,'draco_decoder.wasm')).toString('base64'));
fs.copyFileSync(path.join(nm,'three/LICENSE'),path.join(ziel,'LICENSE-three.txt'));
for(const f of fs.readdirSync(ziel))console.log(f,Math.round(fs.statSync(path.join(ziel,f)).size/1024)+' KB');

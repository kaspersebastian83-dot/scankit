// ScanKit – Prüfung im echten Browser mit erfundenen Daten: node tests/scankit-check.cjs
// Braucht Playwright (NODE_PATH auf ein node_modules mit „playwright“). Legt im privaten Dateisystem des Browsers (OPFS) einen
// Archivordner mit erfundenen Projekten und einem erfundenen Scan (tests/testscan.cjs) an, merkt ihn wie die Projektzentrale in
// IndexedDB „mosaik-suite“ und öffnet ScanKit mit #projekt=… . Bildschirmfotos landen in tests/out/.
// Alle Anfragen außer an den eigenen Testserver werden blockiert und gezählt (die App muss ohne Internet laufen).
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright');
const {testScan}=require('./testscan.cjs');
const {glbBauen,rohdatenZip}=require('./testrohdaten.cjs');
const root=path.join(__dirname,'..'),out=path.join(__dirname,'out');fs.mkdirSync(out,{recursive:true});
const PROJ='26.0700 Teststr. Testdorf Dr.Ka',FOTO='26.0702 Fotostr. Testdorf Dr.Ka',LEER='26.0701 Ohnescan Dr.Ka',ALT='25.0100 Altbau Dr.Ka';
const schritt=t=>console.log('✓ '+t);
(async()=>{
  const server=http.createServer((req,res)=>{const f=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname).replace(/^\/+/,'')||'index.html');
    if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});res.end(fs.readFileSync(f));});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const basis=`http://127.0.0.1:${server.address().port}`,url=basis+'/index.html';
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:1400,height:860},acceptDownloads:true}),fehler=[],fremd=[];
  await ctx.route('**/*',r=>{const u=r.request().url();if(u.startsWith(basis)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();fremd.push(u);return r.abort();});
  // wie GlasKit/RundgangKit: das Lesen von „archiv“ liefert den Testordner aus dem OPFS
  await ctx.addInitScript(()=>{const get=IDBObjectStore.prototype.get;window.__idb=[];
    IDBObjectStore.prototype.get=function(k){window.__idb.push(`${this.transaction.db.name}/${this.name}/${k}`);if(k!=='archiv')return get.call(this,k);
      const q={result:undefined,error:null,onsuccess:null,onerror:null};
      navigator.storage.getDirectory().then(r=>r.getDirectoryHandle('Mosaik Archivordner')).then(h=>{q.result=h;q.onsuccess&&q.onsuccess();},()=>{q.result=undefined;q.onsuccess&&q.onsuccess();});return q;};});
  const neueSeite=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>fehler.push(e.message));p.on('console',m=>{if(m.type()==='error')fehler.push('console: '+m.text());});return p;};
  let page=await neueSeite();
  const anzahl=async(sel,n,p=page)=>{await p.waitForFunction(([sel,n])=>document.querySelectorAll(sel).length===n,[sel,n],{timeout:10000}).catch(()=>{});assert.equal(await p.locator(sel).count(),n,sel);};
  const shot=async(n,p=page)=>{await p.waitForTimeout(400);await p.screenshot({path:path.join(out,n+'.png')});};
  const bereit=async(p=page)=>{await p.waitForFunction(()=>!!V.modell&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});await p.waitForTimeout(300);};
  /** Bildschirmlage (Seiten-Koordinaten) eines Modellpunkts. */
  const lage=async(p3,p=page)=>p.evaluate(p3=>{const f=document.getElementById('flaeche'),r=f.getBoundingClientRect(),a=aufSchirm(p3,r.width,r.height);return a&&[r.left+a[0],r.top+a[1]];},p3);
  const lies=async(pfad,proj=PROJ,p=page)=>p.evaluate(async([proj,pfad])=>{let d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');d=await d.getDirectoryHandle(proj);
    const teile=pfad.split('/');try{for(const t of teile.slice(0,-1))d=await d.getDirectoryHandle(t);const f=await (await d.getFileHandle(teile.at(-1))).getFile();return {size:f.size,text:f.size<200000?await f.text():null,kopf:[...new Uint8Array(await f.slice(0,3).arrayBuffer())]};}catch{return null;}},[proj,pfad]);
  const liste=async(pfad,proj=PROJ)=>page.evaluate(async([proj,pfad])=>{let d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');d=await d.getDirectoryHandle(proj);
    try{for(const t of pfad.split('/').filter(Boolean))d=await d.getDirectoryHandle(t);const n=[];for await(const h of d.values())n.push(h.name);return n.sort();}catch{return null;}},[proj,pfad]);

  await page.goto(url);
  assert.equal(await page.locator('#version').textContent(),'v'+await page.evaluate(()=>VERSION));
  assert.ok(await page.evaluate(()=>WEBGL),'WebGL fehlt im Test-Chrome');
  assert.ok(await page.evaluate(()=>!!T&&typeof T.GLTFLoader==='function'&&T.REVISION==='187'),'three.js nicht eingebettet');
  assert.ok(await page.locator('#mMessen').isDisabled());
  schritt('Seite lädt, three.js eingebettet, WebGL da');

  // ---- Beispiel ----
  await page.click('#sKnoepfe >> text=Beispiel ansehen');await bereit();
  await anzahl('#lage g[data-id]',1);
  assert.equal(await page.locator('#lage g[data-id] text').textContent(),'ca. 3,50 m');
  assert.match(await page.locator('#schnittText').textContent(),/Schnitt bei 1,4 m/);
  assert.match(await page.locator('#stand').textContent(),/Beispiel/);
  await shot('01-beispiel');
  schritt('Beispiel: Modell, Messung „ca. 3,50 m“, Schnitt bei 1,4 m');

  // ---- Räume, Decke-Knopf, Hineingehen, Rundgang (Beispiel ist wie ein Polycam-Grundriss-Export aufgebaut) ----
  await anzahl('.raum',5);await anzahl('#lage g.raumname',5);
  assert.deepEqual(await page.locator('.raum span').allTextContents(),['Wohnzimmer','Küche (Brandraum)','Flur','Schlafzimmer','Bad']);
  assert.equal(await page.locator('#bDecke').getAttribute('aria-pressed'),'true');
  await page.click('#bDecke');assert.equal(await page.evaluate(()=>V.schnitt),null);assert.equal(await page.locator('#bDecke').getAttribute('aria-pressed'),'false');
  await page.click('#bDecke');assert.ok(Math.abs(await page.evaluate(()=>V.schnitt)-1.4)<.01,'Decke ab nimmt die letzte Schnitthöhe');
  assert.equal(await page.locator('#fuehrung').isVisible(),false);assert.equal(await page.locator('#karte').isVisible(),false);
  // Wände hell und neutral, mit Haken die Farben aus dem Scan
  assert.equal(await page.evaluate(()=>V.teile.waende[1].material.color.getHexString()),'e3e1dd');
  await page.check('#scanFarben');assert.equal(await page.evaluate(()=>V.teile.waende[1].material.color.getHexString()),'5c534a');
  await page.uncheck('#scanFarben');
  // Möbel aus und an
  await page.uncheck('#moebelZeigen');assert.equal(await page.evaluate(()=>V.teile.moebel.every(o=>!o.visible)),true);await page.check('#moebelZeigen');
  // in den Flur: Standpunkt an einer Tür, Weitwinkel, Decke wieder da, Grundriss und Leiste unten
  await page.locator('#lage g.raumname[data-raum="r3"]').click();
  await page.waitForFunction(()=>S.raumAktiv==='r3'&&!V.anim,null,{timeout:8000});
  assert.equal(await page.evaluate(()=>V.schnitt),null,'im Raum ist die Decke wieder da');
  assert.equal(await page.evaluate(()=>V.camera.fov),75);
  assert.match(await page.locator('#pInfo').textContent(),/Im Raum: Flur/);await anzahl('#lage g.raumname',0);
  assert.ok(await page.locator('#fuehrung').isVisible()&&await page.locator('#karte').isVisible());
  assert.match(await page.locator('#fName').textContent(),/Flur · 2 von 5/);
  assert.equal(await page.locator('#karteSvg .kr.akt').getAttribute('data-raum'),'r3');
  const dlr=page.waitForEvent('download');await page.click('#bFoto');assert.equal((await dlr).suggestedFilename(),'Beispiel - Flur - Ansicht 1.jpg');
  await shot('02a-im-raum');
  // gehen: Mausrad vor, Pfeiltaste drehen, Klick auf den Boden; nie durch die Wand
  const pos=()=>page.evaluate(()=>V.camera.position.toArray());
  let p0=await pos();const fl=await page.locator('#flaeche').boundingBox();
  await page.mouse.move(fl.x+fl.width/2,fl.y+fl.height/2);await page.mouse.wheel(0,-100);await page.waitForTimeout(200);
  let p1=await pos();assert.ok(Math.hypot(p1[0]-p0[0],p1[2]-p0[2])>.1,'Mausrad geht vor');assert.ok(Math.abs(p1[1]-p0[1])<.01,'Augenhöhe bleibt');
  for(let k=0;k<40;k++){await page.evaluate(()=>{S.radZeit=0;});await page.mouse.wheel(0,-100);}
  await page.waitForTimeout(200);assert.ok(await page.evaluate(()=>!!raumUnter(V.camera.position)),'durch eine Wand gegangen');
  const d0=await page.evaluate(()=>blickWaagerecht().toArray());await page.keyboard.press('ArrowLeft');const d1=await page.evaluate(()=>blickWaagerecht().toArray());
  assert.ok(Math.abs(d0[0]*d1[0]+d0[2]*d1[2]-Math.cos(.26))<.01,'Pfeiltaste dreht');
  await page.evaluate(()=>{const s=standpunkt(S.raeume.find(r=>r.id==='r3'));blick(s.auge.clone(),vorAuge(s.auge,s.richtung));});
  const ziel=await lage([-1,0,1.1]);await page.mouse.move(ziel[0],ziel[1]);await anzahl('#lage .ring',1);
  await page.mouse.click(ziel[0],ziel[1]);await page.waitForFunction(()=>!V.anim,null,{timeout:8000});
  p1=await pos();const zw=await page.evaluate(()=>zuWelt([-1,0,1.1]).toArray());assert.ok(Math.hypot(p1[0]-zw[0],p1[2]-zw[2])<.05,'Klick auf den Boden geht dorthin');
  // Leiste: weiter, Schieber, zurück zur Übersicht stellt den Schnitt wieder her
  await page.click('#fWeiter');await page.waitForFunction(()=>S.raumAktiv===S.reihe[2]&&!V.anim,null,{timeout:8000});
  assert.match(await page.locator('#fName').textContent(),/3 von 5/);
  await page.locator('#fSchieber').evaluate(e=>{e.value=4;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));});
  await page.waitForFunction(()=>S.raumAktiv===S.reihe[4]&&!V.anim,null,{timeout:8000});assert.ok(await page.locator('#fWeiter').isDisabled());
  await page.click('#fUebersicht');await page.waitForFunction(()=>!S.raumAktiv&&!V.anim,null,{timeout:8000});
  assert.ok(Math.abs(await page.evaluate(()=>V.schnitt)-1.4)<.01,'Schnitt nach dem Verlassen wieder da');assert.equal(await page.evaluate(()=>V.camera.fov),50);
  assert.equal(await page.locator('#fuehrung').isVisible(),false);
  // Rundflug: startet beim ersten Raum, Pause hält am Platz, Weiter geht vom aktuellen Raum aus weiter
  await page.click('#bTour');await page.waitForFunction(()=>S.tour&&S.raumAktiv===S.reihe[0],null,{timeout:8000});
  assert.match(await page.locator('#fPlay').textContent(),/Pause/);assert.ok(await page.locator('#fZurueck').isDisabled());
  await page.click('#fWeiter');await page.waitForFunction(()=>S.tour&&S.tour.i===1&&S.raumAktiv===S.reihe[1],null,{timeout:8000});
  await shot('02b-rundflug');
  await page.click('#fPlay');assert.equal(await page.evaluate(()=>S.tour),null);assert.match(await page.locator('#fPlay').textContent(),/Rundflug/);
  assert.equal(await page.evaluate(()=>S.raumAktiv),await page.evaluate(()=>S.reihe[1]),'nach Pause bleibt die Kamera im Raum');
  await page.click('#fPlay');assert.equal(await page.evaluate(()=>S.tour.i),1);
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>S.tour),null);
  await page.click('#fUebersicht');await page.waitForFunction(()=>!S.raumAktiv&&!V.anim,null,{timeout:8000});
  schritt('Räume: Decke ab, Wandfarben, Möbel, Hineingehen (Tür, 75°), Gehen (Rad, Pfeile, Klick), Grundriss, Leiste, Rundflug mit Pause');

  // ---- Archiv anlegen (nur ASCII-Dateinamen: die Test-Chromes können im OPFS keine Umlaute) ----
  const t=testScan('Raum'),t2=testScan('Zwei'),b64=b=>b.toString('base64');
  await page.evaluate(async([PROJ,LEER,ALT,d])=>{
    const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    const r=await navigator.storage.getDirectory();for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});
    const archiv=await r.getDirectoryHandle('Mosaik Archivordner',{create:true}),schreibe=async(d,n,t)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close();};
    const pj=await archiv.getDirectoryHandle(PROJ,{create:true}),sp=await pj.getDirectoryHandle('_Spektron',{create:true});
    await schreibe(sp,'_Projekt.json',JSON.stringify({nr:'26.0700'}));
    const sc=await pj.getDirectoryHandle('Scans',{create:true});
    await schreibe(sc,'Raum.glb',bytes(d.glb));await schreibe(sc,'Export.zip','keine echte ZIP-Datei');
    const u=await sc.getDirectoryHandle('Termin 2',{create:true});
    await schreibe(u,'Zwei.gltf',bytes(d.gltf));await schreibe(u,'Zwei.bin',bytes(d.bin));await schreibe(u,'Zwei_tex.png',bytes(d.png));
    await schreibe(await sc.getDirectoryHandle('_alt',{create:true}),'Versteckt.glb',bytes(d.glb));
    const lp=await archiv.getDirectoryHandle(LEER,{create:true});await schreibe(await lp.getDirectoryHandle('_Spektron',{create:true}),'_Projekt.json','{}');
    await archiv.getDirectoryHandle(ALT,{create:true});
  },[PROJ,LEER,ALT,{glb:b64(t.glb),gltf:b64(t2.gltf),bin:b64(t2.bin),png:b64(t2.png)}]);

  // ---- Projekt aus der Projektzentrale ----
  await page.goto(url+'#projekt='+encodeURIComponent(PROJ));await bereit();
  assert.ok((await page.evaluate(()=>window.__idb)).includes('mosaik-suite/kv/archiv'));
  assert.equal(await page.locator('#pName').textContent(),PROJ);
  assert.deepEqual(await page.locator('.scan .t b').allTextContents(),['Raum','Zwei']);       // „_alt“ zählt nicht
  assert.match(await page.locator('.scan.akt').textContent(),/Raum/);
  assert.match(await page.locator('#seite .gelb').first().textContent(),/Export\.zip/);
  assert.match(await page.locator('#modellInfo').textContent(),/^3,5 × 4,0 m, Höhe 2,5 m · 12 Dreiecke$/);
  assert.equal(await page.locator('#schnittText').textContent(),'ganzes Modell');
  assert.equal(await lies('_Spektron/ScanKit/_ScanKit.json'),null,'Nur Ansehen darf nichts schreiben');
  // das Farbbild des Bodens kam an (8 × 8 Bildpunkte = kein Foto → Licht bleibt an, wie bei Polycam-Grundrissen), die Wände haben Farben je Eckpunkt
  assert.deepEqual(await page.evaluate(()=>{const a=[];V.modell.traverse(o=>{if(o.isMesh)a.push([!!o.material.map,!!o.material.vertexColors,o.material.type]);});return a;}),[[true,false,'MeshStandardMaterial'],[false,true,'MeshBasicMaterial']]);
  await shot('02-projekt');
  schritt('Projekt aus der Projektzentrale: Scans gefunden, .glb geladen, Maße 3,5 × 4,0 × 2,5 m');

  // ---- Von oben schneidet die Decke ab ----
  await page.click('#bOben');await page.waitForTimeout(300);
  assert.match(await page.locator('#schnittText').textContent(),/Schnitt bei 1,5 m/);
  const mitteFarbe=async()=>page.evaluate(()=>{V.renderer.render(V.scene,V.camera);const g=V.renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,p=new Uint8Array(4);g.readPixels(w>>1,h>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,p);return [...p];});
  const boden=await mitteFarbe();assert.ok(boden[0]>120&&boden[0]<200&&boden[2]<boden[0]-30,'In der Mitte müsste der braune Boden zu sehen sein: '+boden);
  await page.evaluate(()=>speichernJetzt());
  assert.equal(JSON.parse((await lies('_Spektron/ScanKit/_ScanKit.json')).text).scans['Raum.glb'].schnitt,1.5);
  await shot('03-von-oben');
  schritt('„Von oben“ schneidet bei 1,5 m, der Boden ist zu sehen, der Schnitt wird gespeichert');

  // ---- Messen: zwei Punkte auf dem Boden, 2,50 m auseinander ----
  await page.click('#mMessen');
  assert.match(await page.locator('#hinweis').textContent(),/ersten Punkt/);
  const a=await lage([.5,0,1]),b=await lage([3,0,1]);
  await page.mouse.click(a[0],a[1]);
  assert.match(await page.locator('#hinweis').textContent(),/zweiten Punkt/);
  await anzahl('#ersterPunkt',1);
  await page.mouse.move(b[0],b[1]);await page.mouse.click(b[0],b[1]);
  await anzahl('#lage g[data-id]',1);
  assert.equal(await page.locator('#lage g[data-id] text').textContent(),'ca. 2,50 m');
  assert.equal(await page.locator('.mz b').textContent(),'ca. 2,50 m');
  // gleich umbenennen (das Feld hat den Fokus)
  await page.keyboard.type('Wand A bis Wand C');await page.keyboard.press('Tab');
  await page.waitForFunction(()=>/Gespeichert um/.test(document.getElementById('stand').textContent),null,{timeout:8000});
  let datei=JSON.parse((await lies('_Spektron/ScanKit/_ScanKit.json')).text);
  assert.equal(datei.format,'spektron-scankit');assert.equal(datei.projekt,'26.0700');
  const m=datei.scans['Raum.glb'].messungen;assert.equal(m.length,1);assert.equal(m[0].id,'m1');assert.equal(m[0].name,'Wand A bis Wand C');
  assert.ok(Math.abs(Math.hypot(m[0].a[0]-m[0].b[0],m[0].a[1]-m[0].b[1],m[0].a[2]-m[0].b[2])-2.5)<.01,'Abstand in der Datei');
  assert.ok(Math.abs(m[0].a[0]-.5)<.01&&Math.abs(m[0].a[2]-1)<.01&&Math.abs(m[0].a[1])<.01,'Punkt in Modell-Koordinaten (nicht verschoben): '+m[0].a);
  // Klick neben das Modell: keine Messung, Meldung
  await page.mouse.click(40,120);assert.match(await page.locator('#melden').textContent(),/kein Modell/);
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');
  assert.equal(await page.locator('#mAnsehen').getAttribute('aria-pressed'),'true');
  await shot('04-messung');
  schritt('Messen: zwei Klicks → „ca. 2,50 m“, umbenannt, in _ScanKit.json gespeichert');

  // ---- Ansicht als Foto ----
  await page.click('#bFoto');
  await page.waitForFunction(()=>/Gespeichert als/.test(document.getElementById('melden').textContent),null,{timeout:15000});
  assert.deepEqual(await liste('Fotos/Scan Ansichten'),['Raum - Ansicht 1.jpg']);
  const foto=await lies('Fotos/Scan Ansichten/Raum - Ansicht 1.jpg');assert.deepEqual(foto.kopf,[0xFF,0xD8,0xFF]);assert.ok(foto.size>20000,'Foto zu klein: '+foto.size);
  const bild=await page.evaluate(async PROJ=>{let d=await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(PROJ);d=await (await d.getDirectoryHandle('Fotos')).getDirectoryHandle('Scan Ansichten');
    const b=await createImageBitmap(await (await d.getFileHandle('Raum - Ansicht 1.jpg')).getFile()),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);
    const ecke=[...x.getImageData(5,5,1,1).data],px=x.getImageData(0,0,b.width,b.height).data;let gelb=0;for(let i=0;i<px.length;i+=4)if(px[i]>230&&px[i+1]>180&&px[i+1]<230&&px[i+2]<120)gelb++;return {w:b.width,h:b.height,ecke,gelb};},PROJ);
  assert.equal(bild.w,2400);assert.ok(bild.ecke[0]>245&&bild.ecke[1]>245&&bild.ecke[2]>245,'Foto-Hintergrund ist weiß');assert.ok(bild.gelb>300,'Maßlinie im Foto: '+bild.gelb);
  await page.uncheck('#imFoto');await page.click('#bFoto');
  await page.waitForFunction(()=>/Ansicht 2\.jpg/.test(document.getElementById('melden').textContent),null,{timeout:15000});
  assert.deepEqual(await liste('Fotos/Scan Ansichten'),['Raum - Ansicht 1.jpg','Raum - Ansicht 2.jpg']);
  assert.equal(await page.evaluate(()=>V.scene.background.getHexString()),'0b1522','Hintergrund der Anzeige wieder dunkel');
  await page.check('#imFoto');
  schritt('„Ansicht als Foto“: 2400 px breit, weißer Grund, mit Maßlinie; zweites Foto überschreibt nichts');

  // ---- zweiter Scan: .gltf mit .bin und Bild daneben, eigene Messungen ----
  await page.click('.scan[data-pfad="Termin 2/Zwei.gltf"]');await page.waitForFunction(()=>S.aktiv==='Termin 2/Zwei.gltf'&&!!V.modell&&!document.getElementById('arbeit').classList.contains('auf'));
  assert.match(await page.locator('#modellInfo').textContent(),/3,5 × 4,0 m/);
  await anzahl('#lage g[data-id]',0);assert.equal(await page.locator('.mz').count(),0);
  assert.equal(await page.locator('#schnittText').textContent(),'ganzes Modell');
  assert.ok(await page.evaluate(()=>{let da=false;V.modell.traverse(o=>{if(o.isMesh&&o.material.map&&o.material.map.image&&o.material.map.image.width===8)da=true;});return da;}),'Bild neben der .gltf geladen');
  schritt('.gltf mit .bin und Bild im Unterordner geladen, Messungen je Scan getrennt');

  // ---- neu laden: Messung und Schnitt sind wieder da ----
  await page.evaluate(()=>speichernJetzt());
  await page.close();page=await neueSeite();await page.goto(url+'#projekt='+encodeURIComponent(PROJ));await bereit();
  assert.equal(await page.locator('.mz input').inputValue(),'Wand A bis Wand C');
  await anzahl('#lage g[data-id]',1);
  assert.equal(await page.locator('#lage g[data-id] text').textContent(),'ca. 2,50 m');
  assert.match(await page.locator('#schnittText').textContent(),/Schnitt bei 1,5 m/);
  // Schieber ganz nach rechts → ganzes Modell, wird gespeichert
  await page.locator('#schnitt').evaluate(e=>{e.value=100;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));});
  assert.equal(await page.locator('#schnittText').textContent(),'ganzes Modell');
  await page.evaluate(()=>speichernJetzt());
  datei=JSON.parse((await lies('_Spektron/ScanKit/_ScanKit.json')).text);assert.equal('schnitt' in datei.scans['Raum.glb'],false);
  assert.ok(await lies('_Spektron/ScanKit/_ScanKit.vorher.json'),'Fassung davor fehlt');
  // mit Decke trifft ein Klick von oben die Decke (y = 2,5), nicht den Boden
  await page.click('#mMessen');const o1=await lage([1,2.5,1]),o2=await lage([1,2.5,3]);await page.mouse.click(o1[0],o1[1]);await anzahl('#ersterPunkt',1);await page.mouse.click(o2[0],o2[1]);
  await anzahl('.mz',2);
  assert.ok(Math.abs(await page.evaluate(()=>messungen()[1].a[1])-2.5)<.01,'Treffer auf der Decke');
  assert.equal(await page.evaluate(()=>messungen()[1].id),'m2');
  // löschen
  await page.locator('.mz').nth(1).locator('button').click();assert.equal(await page.locator('.mz').count(),1);
  await page.click('#mAnsehen');
  schritt('Neu geladen: Messung und Schnitt wieder da; Löschen; Kennungen werden nicht neu vergeben');

  // ---- jemand anderes hat gespeichert → nicht überschreiben ----
  await page.evaluate(()=>speichernJetzt());
  await page.evaluate(async PROJ=>{const d=await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(PROJ)).getDirectoryHandle('_Spektron')).getDirectoryHandle('ScanKit');
    await new Promise(r=>setTimeout(r,30));const fh=await d.getFileHandle('_ScanKit.json'),o=JSON.parse(await (await fh.getFile()).text());o.fremd='von woanders';const w=await fh.createWritable();await w.write(JSON.stringify(o));await w.close();},PROJ);
  await page.locator('.mz input').fill('Darf nicht ankommen');await page.keyboard.press('Tab');
  await page.waitForFunction(()=>/woanders geändert/.test(document.getElementById('sTitel').textContent),null,{timeout:8000});
  datei=JSON.parse((await lies('_Spektron/ScanKit/_ScanKit.json')).text);assert.equal(datei.fremd,'von woanders');assert.equal(datei.scans['Raum.glb'].messungen[0].name,'Wand A bis Wand C');
  schritt('Fremde Änderung an _ScanKit.json wird nicht überschrieben');

  // ---- Scans hinzufügen (kopiert nach „Scans“, überschreibt nie) ----
  await page.click('#sKnoepfe >> text=Projekt neu laden');await bereit();
  const anders=testScan('Neu').glb;
  await page.setInputFiles('#scanWahl',[{name:'Neu.glb',mimeType:'model/gltf-binary',buffer:anders},{name:'Raum.glb',mimeType:'model/gltf-binary',buffer:Buffer.concat([t.glb,Buffer.from('    ')])}]);
  await page.waitForFunction(()=>S.aktiv==='Neu.glb'&&!!V.modell&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  assert.deepEqual(await page.locator('.scan .t b').allTextContents(),['Neu','Raum','Zwei']);
  assert.equal((await lies('Scans/Raum.glb')).size,t.glb.length,'vorhandener Scan wurde überschrieben');
  assert.match(await page.locator('#seite').textContent(),/„Raum\.glb“ gibt es im Ordner „Scans“ schon mit anderem Inhalt/);
  assert.equal(await lies('_Spektron/ScanKit/_ScanKit.json').then(d=>JSON.parse(d.text).fremd),'von woanders');
  schritt('„Scans hinzufügen …“ kopiert nach „Scans“ und überschreibt nichts');

  // ---- sofort nach einer Änderung „Neu einlesen“: die Änderung ist gespeichert; Doppelklick liest nicht doppelt ----
  await page.locator('.scan',{hasText:'Raum'}).click();await page.waitForFunction(()=>S.aktiv==='Raum.glb'&&!!V.modell&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  await page.locator('.mz input').fill('Kurz vorher umbenannt');await page.evaluate(()=>{document.activeElement.blur();document.getElementById('bNeu').click();});
  await page.waitForTimeout(400);await bereit();
  assert.equal(await page.locator('.mz input').inputValue(),'Kurz vorher umbenannt','Änderung kurz vor „Neu einlesen“ ging verloren');
  assert.equal(JSON.parse((await lies('_Spektron/ScanKit/_ScanKit.json')).text).scans['Raum.glb'].messungen[0].name,'Kurz vorher umbenannt');
  await page.locator('#bNeu').dblclick();await page.waitForTimeout(400);await bereit();
  assert.deepEqual(await page.locator('.scan .t b').allTextContents(),['Neu','Raum','Zwei'],'Doppelklick auf „Neu einlesen“ zeigt Scans doppelt');
  schritt('„Neu einlesen“ direkt nach einer Änderung verliert nichts, Doppelklick zeigt keine Scans doppelt');

  // ---- Fotos der Aufnahme: ZIP mit Polycam-Rohdaten neben dem Scan (erfundene L-Wohnung, Aufnahme gedreht und verschoben) ----
  const jpegs=(await page.evaluate(()=>{const o=[];for(let i=0;i<6;i++){const c=document.createElement('canvas');c.width=320;c.height=240;const x=c.getContext('2d');
    x.fillStyle=`hsl(${i*60},60%,55%)`;x.fillRect(0,0,320,240);o.push(c.toDataURL('image/jpeg',.8).split(',')[1]);}return o;})).map(x=>Buffer.from(x,'base64'));
  const roh=rohdatenZip(jpegs),grund=glbBauen();
  await page.evaluate(async([FOTO,g,z])=>{const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),schreibe=async(d,n,t)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close();};
    const archiv=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'),pj=await archiv.getDirectoryHandle(FOTO,{create:true});
    await schreibe(await pj.getDirectoryHandle('_Spektron',{create:true}),'_Projekt.json','{}');const sc=await pj.getDirectoryHandle('Scans',{create:true});
    await schreibe(sc,'Grundriss.glb',bytes(g));await schreibe(sc,'Grundriss.zip',bytes(z));await schreibe(sc,'Anderes.zip','keine ZIP');},[FOTO,b64(grund),b64(roh.zip)]);
  await page.goto(url+'#projekt='+encodeURIComponent(FOTO));await page.reload();await bereit();
  assert.deepEqual(await page.evaluate(()=>[S.scans.map(s=>s.zipName),S.fremd]),[['Grundriss.zip'],['Anderes.zip']]);
  await page.waitForFunction(()=>S.fotos&&/fertig|fehler/.test(S.fotos.stand),null,{timeout:30000});
  const fx=await page.evaluate(()=>({...S.fotos.lage,n:S.fotos.frames.length,fehler:S.fotos.fehler}));
  assert.equal(fx.fehler,null);assert.equal(fx.n,roh.anzahl);
  const dw=Math.abs(((fx.a-roh.lage.a)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);
  assert.ok(dw<.005&&Math.abs(fx.tx-roh.lage.tx)<.03&&Math.abs(fx.tz-roh.lage.tz)<.03&&Math.abs(fx.dy-roh.lage.dy)<.03,'Lage der Fotos falsch: '+JSON.stringify(fx)+' statt '+JSON.stringify(roh.lage));
  assert.ok(fx.passung>.8);assert.match(await page.locator('#fotoPassung').textContent(),/liegen auf dem Grundriss/);
  // Foto zeigen: Kamera an der Stelle der Aufnahme, ← → blättern, Esc zurück
  const vorher=await page.evaluate(()=>V.camera.position.toArray());
  await page.click('#bFotos');await page.waitForFunction(()=>S.fotoNr===0);await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>S.fotoNr===3);assert.match(await page.locator('#fotoName').textContent(),/Foto 4 von 36 · Küche/);
  const kp=await page.evaluate(()=>V.camera.position.clone().sub(V.modell.position).toArray()),st=roh.standorte[3];
  assert.ok(Math.hypot(kp[0]-st[0],kp[1]-1.45,kp[2]-st[1])<.03,'Kamera nicht an der Aufnahmestelle: '+kp);
  assert.ok(await page.locator('#fotoBild').isVisible()&&await page.locator('#fotoLeiste').isVisible());
  assert.ok(Math.abs(await page.evaluate(()=>S.fotos.frames[3].kipp)-Math.PI/2)<.01,'hochkant nicht erkannt');
  await page.click('#bFoto');await page.waitForFunction(()=>/Aufnahme 4/.test(document.getElementById('melden').textContent),null,{timeout:8000});
  const gespeichert=await lies('Fotos/Scan Ansichten/Grundriss - Küche - Aufnahme 4.jpg',FOTO).catch(()=>null)||await liste('Fotos/Scan Ansichten',FOTO);
  assert.ok(gespeichert&&(gespeichert.size>1000||String(gespeichert).includes('Aufnahme 4')),'Foto nicht gespeichert: '+JSON.stringify(gespeichert));
  await shot('07-foto');
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>S.fotoNr),null);assert.equal(await page.locator('#fotoBild').isVisible(),false);
  const nachher=await page.evaluate(()=>V.camera.position.toArray());assert.ok(Math.hypot(...nachher.map((v,k)=>v-vorher[k]))<.01,'Blick nach dem Foto nicht zurück');
  // „Foto von hier“ im Flur nimmt eine Aufnahme aus dem Flur
  await page.click('.raum >> text=Flur');await page.waitForFunction(()=>S.raumAktiv&&!V.anim,null,{timeout:8000});
  await page.click('#fFoto');await page.waitForFunction(()=>S.fotoNr!=null);assert.ok(await page.evaluate(()=>S.fotos.frames[S.fotoNr].raum===S.raumAktiv),'Foto von hier aus einem anderen Raum');
  await page.click('#fotoZu');
  // Farbpunkte
  await page.check('#punkteZeigen');await page.waitForFunction(()=>V.punkte&&V.punkte.userData.fertig,null,{timeout:30000});
  assert.ok(await page.evaluate(()=>V.punkte.geometry.attributes.position.count)>5000);
  const naheWand=await page.evaluate(()=>{const a=V.punkte.geometry.attributes.position;let n=0,k=0;for(let i=0;i<a.count;i+=37){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);if(y<.3||y>2.2)continue;k++;
    if(Math.min(Math.abs(x),Math.abs(x-4),Math.abs(z),Math.abs(z-7),Math.abs(z-3)+(x<1.5?0:9),Math.abs(x-1.5)+(z>3?0:9))<.03)n++;}return n/k;});
  assert.ok(naheWand>.7,'Farbpunkte liegen nicht auf den Wänden: '+naheWand);
  await page.uncheck('#punkteZeigen');assert.equal(await page.evaluate(()=>V.punkte.visible),false);
  schritt('Fotos: ZIP neben dem Scan erkannt, Lage gefunden, Foto an der Aufnahmestelle, blättern, speichern, „Foto von hier“, Farbpunkte');

  // ---- Projekt ohne Scans, Projekt vor Spektron ----
  await page.goto(url+'#projekt='+encodeURIComponent(LEER));await page.reload();
  await page.waitForFunction(()=>/keinen Ordner „Scans“/.test(document.getElementById('sText').textContent),null,{timeout:8000});
  assert.match(await page.locator('#sText').textContent(),/GLTF/);assert.ok(await page.locator('#mMessen').isDisabled());
  assert.deepEqual(await liste('',LEER),['_Spektron']);
  await page.goto(url+'#projekt='+encodeURIComponent(ALT));await page.reload();
  await page.waitForFunction(()=>/vor Spektron/.test(document.getElementById('sText').textContent),null,{timeout:8000});
  assert.deepEqual(await liste('',ALT),[],'Altprojekt wurde verändert');
  schritt('Projekt ohne Scans und Projekt vor Spektron: klare Meldung, nichts geschrieben');

  // ---- einzelne Datei ohne Projekt; kaputte Datei; .gltf ohne Beidateien ----
  await page.goto(url);await page.reload();
  await page.setInputFiles('#dateiWahl',[{name:'Raum.glb',mimeType:'model/gltf-binary',buffer:t.glb}]);await bereit();
  assert.match(await page.locator('#pInfo').textContent(),/ohne Projekt/);assert.match(await page.locator('#stand').textContent(),/nicht gespeichert/);
  assert.equal(await page.locator('.scan').count(),0);
  const dl=page.waitForEvent('download');await page.click('#bFoto');assert.equal((await dl).suggestedFilename(),'Raum - Ansicht 1.jpg');
  await page.setInputFiles('#dateiWahl',[{name:'Kaputt.glb',mimeType:'model/gltf-binary',buffer:Buffer.from('das ist kein Scan')}]);
  await page.waitForFunction(()=>/kein lesbarer GLTF-Export/.test(document.getElementById('sText').textContent),null,{timeout:8000});
  await page.setInputFiles('#dateiWahl',[{name:'Zwei.gltf',mimeType:'model/gltf+json',buffer:t2.gltf}]);
  await page.waitForFunction(()=>/fehlen Dateien im selben Ordner: .*Zwei\.bin/.test(document.getElementById('sText').textContent),null,{timeout:8000});
  await page.setInputFiles('#dateiWahl',[{name:'Zwei.gltf',mimeType:'model/gltf+json',buffer:t2.gltf},{name:'Zwei.bin',mimeType:'application/octet-stream',buffer:t2.bin},{name:'Zwei_tex.png',mimeType:'image/png',buffer:t2.png}]);await bereit();
  assert.match(await page.locator('#modellInfo').textContent(),/3,5 × 4,0 m/);
  await shot('05-einzeldatei');
  schritt('„Scan-Datei öffnen …“: .glb und .gltf mit Beidateien; kaputte und unvollständige Dateien mit klarer Meldung');

  // ---- schmales Fenster ----
  await page.setViewportSize({width:700,height:900});await page.waitForTimeout(300);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Seite läuft bei 700 px seitlich über');
  await shot('06-schmal');
  schritt('Schmales Fenster ohne seitliches Überlaufen');

  assert.deepEqual(fremd,[],'Die App hat ins Internet gegriffen: '+fremd.join(', '));
  assert.deepEqual(fehler,[],'Fehler in der Konsole: '+fehler.join(' | '));
  schritt('Keine Anfrage ins Internet, keine Fehler in der Konsole');
  await browser.close();server.close();console.log('\nAlles in Ordnung.');
})().catch(e=>{console.error('\n✗ '+(e&&e.stack||e));process.exit(1);});

// Erfundene Polycam-Aufnahme für die Prüfung der Fotos: ein L-förmiger Grundriss (Küche + Flur) als .glb, aufgebaut wie ein
// Polycam-Grundriss-Export (Walls, Floors, Ceilings, Openings/Doors, Objects), und die „Rohdaten“ derselben Aufnahme als ZIP:
// keyframes/cameras/<id>.json (Kamera → Welt, ARKit), images/<id>.jpg, depth/<id>.png (16 Bit, mm), confidence/<id>.png.
// Die Aufnahme-Welt ist gegenüber dem Grundriss um WINKEL gedreht und um VERSCHIEBUNG verschoben – ScanKit muss das selbst finden.
// Die Fotos (JPEG) liefert der Aufrufer (im Test aus einem Browser-Canvas), damit hier kein JPEG-Kodierer nötig ist.
const zlib=require('node:zlib');
const H=2.5,WINKEL=25,VERSCHIEBUNG=[2.0,-1.4,-3.0];
// Wände als Strecken (x1,z1,x2,z2): L-Form, Durchgang Küche–Flur bei z=3 zwischen x=0,3 und 1,2
const WAENDE=[[0,0,4,0],[4,0,4,3],[4,3,1.5,3],[1.5,3,1.5,7],[1.5,7,0,7],[0,7,0,0],[0,3,.3,3],[1.2,3,1.5,3]];
const MOEBEL=[2.6,.3,3.8,1.0,.85];   // x1,z1,x2,z2,Höhe
const RAEUME=[['Kitchen',0,0,4,3],['Hallway',0,3,1.5,7]];

function glbBauen(){
  const meshes=[],nodes=[],materials=[],bin=[];let off=0;const views=[],accessors=[];
  const puffer=(buf,ziel)=>{const pad=(4-buf.length%4)%4;views.push({buffer:0,byteOffset:off,byteLength:buf.length,target:ziel});bin.push(buf,Buffer.alloc(pad));off+=buf.length+pad;return views.length-1;};
  const mesh=(name,pos,idx,farbe)=>{
    let mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(let i=0;i<pos.length;i+=3)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],pos[i+k]);mx[k]=Math.max(mx[k],pos[i+k]);}
    const pv=puffer(Buffer.from(new Float32Array(pos).buffer),34962),iv=puffer(Buffer.from(new Uint16Array(idx).buffer),34963);
    accessors.push({bufferView:pv,componentType:5126,count:pos.length/3,type:'VEC3',min:mn,max:mx},{bufferView:iv,componentType:5123,count:idx.length,type:'SCALAR'});
    materials.push({pbrMetallicRoughness:{baseColorFactor:[...farbe,1],metallicFactor:0,roughnessFactor:1},doubleSided:true});
    meshes.push({primitives:[{attributes:{POSITION:accessors.length-2},indices:accessors.length-1,material:materials.length-1}]});
    nodes.push({name,mesh:meshes.length-1});return nodes.length-1;};
  const gruppe=(name,kinder)=>{nodes.push({name,children:kinder});return nodes.length-1;};
  const viereck=(a,b,c,d)=>({pos:[...a,...b,...c,...d],idx:[0,1,2,0,2,3]});
  const kiste=(x1,y1,z1,x2,y2,z2)=>{const pos=[],idx=[];const f=(a,b,c,d)=>{const n=pos.length/3;pos.push(...a,...b,...c,...d);idx.push(n,n+1,n+2,n,n+2,n+3);};
    f([x1,y2,z1],[x2,y2,z1],[x2,y2,z2],[x1,y2,z2]);f([x1,y1,z1],[x2,y1,z1],[x2,y2,z1],[x1,y2,z1]);f([x2,y1,z1],[x2,y1,z2],[x2,y2,z2],[x2,y2,z1]);
    f([x2,y1,z2],[x1,y1,z2],[x1,y2,z2],[x2,y2,z2]);f([x1,y1,z2],[x1,y1,z1],[x1,y2,z1],[x1,y2,z2]);return {pos,idx};};
  const w=WAENDE.map((s,k)=>{const q=viereck([s[0],0,s[1]],[s[2],0,s[3]],[s[2],H,s[3]],[s[0],H,s[1]]);return mesh('Wall_'+k,q.pos,q.idx,[.9,.88,.85]);});
  const b=RAEUME.map(r=>{const q=viereck([r[1],0,r[2]],[r[3],0,r[2]],[r[3],0,r[4]],[r[1],0,r[4]]);return mesh('Floor_'+r[0],q.pos,q.idx,[.7,.6,.5]);});
  const d=RAEUME.map(r=>{const q=viereck([r[1],H,r[2]],[r[3],H,r[2]],[r[3],H,r[4]],[r[1],H,r[4]]);return mesh('Ceiling_'+r[0],q.pos,q.idx,[.95,.95,.95]);});
  const t=(()=>{const q=kiste(.3,2.05,2.97,1.2,H,3.03);return mesh('Door_0',q.pos,q.idx,[1,1,1]);})();
  const m=(()=>{const q=kiste(MOEBEL[0],0,MOEBEL[1],MOEBEL[2],MOEBEL[4],MOEBEL[3]);return mesh('Table_0',q.pos,q.idx,[.6,.5,.4]);})();
  const wurzel=gruppe('Polycam',[gruppe('Walls',w),gruppe('Floors',b),gruppe('Ceilings',d),gruppe('Openings',[gruppe('Doors',[t])]),gruppe('Objects',[gruppe('Furniture',[m])])]);
  const binBuf=Buffer.concat(bin),json={asset:{version:'2.0',generator:'ScanKit-Test'},scene:0,scenes:[{nodes:[wurzel]}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:binBuf.length}]};
  let jt=Buffer.from(JSON.stringify(json));jt=Buffer.concat([jt,Buffer.alloc((4-jt.length%4)%4,0x20)]);
  const kopf=Buffer.alloc(12);kopf.writeUInt32LE(0x46546C67,0);kopf.writeUInt32LE(2,4);kopf.writeUInt32LE(12+8+jt.length+8+binBuf.length,8);
  const jk=Buffer.alloc(8);jk.writeUInt32LE(jt.length,0);jk.writeUInt32LE(0x4E4F534A,4);const bk=Buffer.alloc(8);bk.writeUInt32LE(binBuf.length,0);bk.writeUInt32LE(0x004E4942,4);
  return Buffer.concat([kopf,jk,jt,bk,binBuf]);
}

/** Abstand entlang eines Strahls bis zur ersten Fläche des Grundrisses (Wände, Boden, Decke, Tisch). */
function strahl(o,d){
  let best=Infinity;
  for(const [x1,z1,x2,z2] of WAENDE){const ex=x2-x1,ez=z2-z1,den=d[0]*ez-d[2]*ex;if(Math.abs(den)<1e-9)continue;
    const t=((x1-o[0])*ez-(z1-o[2])*ex)/den,u=((x1-o[0])*d[2]-(z1-o[2])*d[0])/den,y=o[1]+t*d[1];if(t>1e-4&&u>=0&&u<=1&&y>=0&&y<=H&&t<best)best=t;}
  for(const yy of [0,H]){if(Math.abs(d[1])<1e-9)continue;const t=(yy-o[1])/d[1];if(t>1e-4&&t<best){const x=o[0]+t*d[0],z=o[2]+t*d[2];if(RAEUME.some(r=>x>=r[1]&&x<=r[3]&&z>=r[2]&&z<=r[4]))best=t;}}
  const [x1,z1,x2,z2,h]=MOEBEL;for(const [k,v] of [[0,x1],[0,x2],[1,0],[1,h],[2,z1],[2,z2]]){if(Math.abs(d[k])<1e-9)continue;const t=(v-o[k])/d[k];if(!(t>1e-4&&t<best))continue;
    const p=[o[0]+t*d[0],o[1]+t*d[1],o[2]+t*d[2]],e=1e-6;if(p[0]>=x1-e&&p[0]<=x2+e&&p[1]>=-e&&p[1]<=h+e&&p[2]>=z1-e&&p[2]<=z2+e)best=t;}
  return best;
}
function png(w,h,daten,tiefe){
  const bpp=tiefe/8,roh=Buffer.alloc((w*bpp+1)*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=daten[y*w+x],o=y*(w*bpp+1)+1+x*bpp;if(bpp===2)roh.writeUInt16BE(v,o);else roh[o]=v;}
  const stueck=(typ,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(typ),d]),c=Buffer.alloc(4);c.writeUInt32BE(zlib.crc32(td)>>>0);return Buffer.concat([l,td,c]);};
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=tiefe;ihdr[9]=0;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),stueck('IHDR',ihdr),stueck('IDAT',zlib.deflateSync(roh)),stueck('IEND',Buffer.alloc(0))]);
}
function zipBauen(dateien){   // [{name,daten,packen}] – „packen“: deflate, sonst gespeichert
  const lokal=[],zentral=[];let off=0;
  for(const f of dateien){const name=Buffer.from(f.name),crc=zlib.crc32(f.daten)>>>0,d=f.packen?zlib.deflateRawSync(f.daten):f.daten,m=f.packen?8:0;
    const k=Buffer.alloc(30);k.writeUInt32LE(0x04034b50,0);k.writeUInt16LE(20,4);k.writeUInt16LE(m,8);k.writeUInt32LE(crc,14);k.writeUInt32LE(d.length,18);k.writeUInt32LE(f.daten.length,22);k.writeUInt16LE(name.length,26);
    lokal.push(k,name,d);
    const z=Buffer.alloc(46);z.writeUInt32LE(0x02014b50,0);z.writeUInt16LE(20,4);z.writeUInt16LE(20,6);z.writeUInt16LE(m,10);z.writeUInt32LE(crc,16);z.writeUInt32LE(d.length,20);z.writeUInt32LE(f.daten.length,24);z.writeUInt16LE(name.length,28);z.writeUInt32LE(off,42);
    zentral.push(z,name);off+=30+name.length+d.length;}
  const cd=Buffer.concat(zentral),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(dateien.length,8);e.writeUInt16LE(dateien.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(off,16);
  return Buffer.concat([...lokal,cd,e]);
}
/** Standorte der Kamera im Grundriss: [x,z,Blickwinkel°]. Das Handy wird hochkant gehalten (wie bei Polycam üblich). */
const STANDORTE=[];
for(let i=0;i<24;i++)STANDORTE.push([1.2+i%3*.9,.8+Math.floor(i/12)*1.2,i*15]);
for(let i=0;i<12;i++)STANDORTE.push([.75,3.6+i*.25,i*30]);
const BILD={w:320,h:240,f:260,cx:160,cy:120},TIEFE={w:64,h:48};

/** Rohdaten-ZIP; jpegs: Liste von Buffern (eine je Standort). Liefert auch die wahre Lage zum Vergleich. */
function rohdatenZip(jpegs){
  const th=WINKEL*Math.PI/180,c=Math.cos(th),s=Math.sin(th),ry=v=>[c*v[0]+s*v[2],v[1],-s*v[0]+c*v[2]];   // Drehung um die Senkrechte (wie three.js)
  const dateien=[];
  STANDORTE.forEach(([x,z,psi],i)=>{
    const id=String(1000000+i*137),p=[x,1.45,z],ps=psi*Math.PI/180,f=[Math.sin(ps),0,-Math.cos(ps)],up=[0,1,0];
    const zc=f.map(v=>-v),xc=up.map(v=>-v),yc=[f[1]*up[2]-f[2]*up[1],f[2]*up[0]-f[0]*up[2],f[0]*up[1]-f[1]*up[0]];   // hochkant: x der Kamera zeigt nach unten
    const R=[xc,yc,zc];   // Spalten
    const tief=new Uint16Array(TIEFE.w*TIEFE.h),sk=BILD.w/TIEFE.w;
    for(let v=0;v<TIEFE.h;v++)for(let u=0;u<TIEFE.w;u++){const dc=[((u+.5)*sk-BILD.cx)/BILD.f,-((v+.5)*sk-BILD.cy)/BILD.f,-1];
      const dw=[0,1,2].map(k=>R[0][k]*dc[0]+R[1][k]*dc[1]+R[2][k]*dc[2]),t=strahl(p,dw);tief[v*TIEFE.w+u]=isFinite(t)?Math.min(65535,Math.round(t*1000)):0;}
    const Ra=R.map(ry),pa=ry(p).map((v,k)=>v+VERSCHIEBUNG[k]),j={timestamp:+id,width:BILD.w,height:BILD.h,fx:BILD.f,fy:BILD.f,cx:BILD.cx,cy:BILD.cy};
    for(let r=0;r<3;r++){for(let k=0;k<3;k++)j[`t_${r}${k}`]=Ra[k][r];j[`t_${r}3`]=pa[r];}
    dateien.push({name:`keyframes/cameras/${id}.json`,daten:Buffer.from(JSON.stringify(j)),packen:true},{name:`keyframes/images/${id}.jpg`,daten:jpegs[i%jpegs.length]},
      {name:`keyframes/depth/${id}.png`,daten:png(TIEFE.w,TIEFE.h,tief,16)},{name:`keyframes/confidence/${id}.png`,daten:png(TIEFE.w,TIEFE.h,new Uint8Array(TIEFE.w*TIEFE.h).fill(255),8),packen:true});
  });
  // wahre Lage in ScanKits Form: Modell = Drehung a + Verschiebung (tx,tz), Höhe + dy
  const a=th,ca=Math.cos(a),sa=Math.sin(a),t=VERSCHIEBUNG;
  return {zip:zipBauen(dateien),anzahl:STANDORTE.length,lage:{a,tx:-(t[0]*ca-t[2]*sa),tz:-(t[0]*sa+t[2]*ca),dy:-t[1]},standorte:STANDORTE};
}
module.exports={glbBauen,rohdatenZip};

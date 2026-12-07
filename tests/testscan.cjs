// Erfundener Test-Scan: ein Raum 3,5 × 4,0 m, 2,5 m hoch, Ecke im Ursprung (also nicht mittig – ScanKit muss ihn selbst hinstellen).
// Boden mit Farbbild (PNG), Wände und Decke mit Farben je Eckpunkt. Liefert .glb und dieselben Daten als .gltf + .bin + .png.
const zlib=require('node:zlib');
function png(w,h,rgb){
  const roh=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++){roh[y*(w*3+1)]=0;for(let x=0;x<w;x++){const o=y*(w*3+1)+1+x*3,k=(x+y)%2?1:.8;roh[o]=rgb[0]*k;roh[o+1]=rgb[1]*k;roh[o+2]=rgb[2]*k;}}
  const stueck=(typ,daten)=>{const l=Buffer.alloc(4);l.writeUInt32BE(daten.length);const td=Buffer.concat([Buffer.from(typ),daten]),c=Buffer.alloc(4);c.writeUInt32BE(zlib.crc32(td)>>>0);return Buffer.concat([l,td,c]);};
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),stueck('IHDR',ihdr),stueck('IDAT',zlib.deflateSync(roh)),stueck('IEND',Buffer.alloc(0))]);
}
function testScan(name='Raum'){
  const X=3.5,Y=2.5,Z=4,f32=a=>Buffer.from(new Float32Array(a).buffer),u16=a=>Buffer.from(new Uint16Array(a).buffer);
  const boden={pos:[0,0,0, X,0,0, X,0,Z, 0,0,Z],uv:[0,0, 1,0, 1,1, 0,1],idx:[0,2,1, 0,3,2]};
  const pos=[],col=[],idx=[],viereck=(p,c)=>{const n=pos.length/3;pos.push(...p);for(let i=0;i<4;i++)col.push(...c);idx.push(n,n+1,n+2,n,n+2,n+3);};
  viereck([0,0,0, X,0,0, X,Y,0, 0,Y,0],[.85,.82,.78]);viereck([X,0,0, X,0,Z, X,Y,Z, X,Y,0],[.7,.68,.64]);
  viereck([X,0,Z, 0,0,Z, 0,Y,Z, X,Y,Z],[.85,.82,.78]);viereck([0,0,Z, 0,0,0, 0,Y,0, 0,Y,Z],[.7,.68,.64]);
  viereck([0,Y,0, X,Y,0, X,Y,Z, 0,Y,Z],[.9,.9,.88]);
  const bild=png(8,8,[176,138,98]);
  const teile=[f32(boden.pos),f32(boden.uv),u16(boden.idx),f32(pos),f32(col),u16(idx)],views=[],bin=[];let off=0;
  for(const t of teile){const pad=(4-t.length%4)%4;views.push({buffer:0,byteOffset:off,byteLength:t.length});bin.push(t,Buffer.alloc(pad));off+=t.length+pad;}
  const acc=(v,typ,ct,count,extra)=>({bufferView:v,componentType:ct,count,type:typ,...extra});
  const json=(mitBild)=>({asset:{version:'2.0',generator:'ScanKit-Test'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name}],
    meshes:[{primitives:[{attributes:{POSITION:0,TEXCOORD_0:1},indices:2,material:0},{attributes:{POSITION:3,COLOR_0:4},indices:5,material:1}]}],
    materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1}},{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}],
    textures:[{source:0}],images:[mitBild],
    accessors:[acc(0,'VEC3',5126,4,{min:[0,0,0],max:[X,0,Z]}),acc(1,'VEC2',5126,4),acc(2,'SCALAR',5123,6),acc(3,'VEC3',5126,pos.length/3,{min:[0,0,0],max:[X,Y,Z]}),acc(4,'VEC3',5126,col.length/3),acc(5,'SCALAR',5123,idx.length)],
    bufferViews:views});
  // .glb: das Bild als weiterer bufferView im selben Binärblock
  const pad=(4-bild.length%4)%4,glbBin=Buffer.concat([...bin,bild,Buffer.alloc(pad)]);
  const jg=json({bufferView:views.length,mimeType:'image/png'});jg.bufferViews=[...views,{buffer:0,byteOffset:off,byteLength:bild.length}];jg.buffers=[{byteLength:glbBin.length}];
  let jt=Buffer.from(JSON.stringify(jg));jt=Buffer.concat([jt,Buffer.alloc((4-jt.length%4)%4,0x20)]);
  const kopf=Buffer.alloc(12);kopf.writeUInt32LE(0x46546C67,0);kopf.writeUInt32LE(2,4);kopf.writeUInt32LE(12+8+jt.length+8+glbBin.length,8);
  const jk=Buffer.alloc(8);jk.writeUInt32LE(jt.length,0);jk.writeUInt32LE(0x4E4F534A,4);const bk=Buffer.alloc(8);bk.writeUInt32LE(glbBin.length,0);bk.writeUInt32LE(0x004E4942,4);
  const glb=Buffer.concat([kopf,jk,jt,bk,glbBin]);
  const einzelBin=Buffer.concat(bin),jo=json({uri:name+'_tex.png'});jo.buffers=[{uri:name+'.bin',byteLength:einzelBin.length}];
  return {glb,gltf:Buffer.from(JSON.stringify(jo)),bin:einzelBin,png:bild,X,Y,Z};
}
module.exports={testScan};

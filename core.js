'use strict';
/* Booth v1.0.0 STABLE — local data and composition. No external dependencies. */
const Core=(()=>{
 const layouts=[['1×1',1,1],['1×3',1,3],['1×4',1,4],['2×2',2,2],['2×3',2,3],['2×4',2,4],['1×2',1,2],['2×1',2,1],['3×2',3,2]];
 const filters={Original:'none','Black & white':'grayscale(1)',Noir:'grayscale(1) contrast(1.4)',Sepia:'sepia(1)',Vintage:'sepia(.42) contrast(.87) saturate(.8)',Warm:'sepia(.18) saturate(1.25)',Cool:'hue-rotate(12deg) saturate(.8)',Vivid:'saturate(1.4) contrast(1.12)',Fade:'saturate(.75) contrast(.78) brightness(1.04)'};
 const base={layout:2,frame:'#ffffff',ink:'#222222',padding:60,gap:20,caption:'',date:false,dateFormat:'system',font:'Sans',fontSize:32,filter:'Original',filterStrengths:{},crops:[],ratio:'4:3',frameImage:null,frameMode:'color',gradientStart:'#f2b6ca',gradientEnd:'#a9b9e8',gradientAngle:90,preset:'film',corner:0,stickers:[]};
 const borderSteps=Array.from({length:11},(_,i)=>i*10),spacingSteps=Array.from({length:7},(_,i)=>i*10);
 const cornerSteps=Array.from({length:11},(_,i)=>i*5),angleSteps=Array.from({length:25},(_,i)=>i*15);
 const presets={film:'Classic Film',polaroid:'Polaroid',kraft:'Kraft Paper',wedding:'Wedding',birthday:'Birthday',christmas:'Christmas',valentine:'Valentine',minimal:'Minimalist',noir:'Midnight',lavender:'Lavender',ocean:'Ocean',garden:'Garden',sunset:'Sunset',checker:'Checker',confetti:'Confetti',stars:'Starry Night',retro:'Retro Arcade',cloud:'Cloud Nine'};
 // Curated designs have immutable new IDs; R1–R11 IDs are retained for rendering saved sessions.
 // name, background, ink, typeface, size, caption placement
 const curated={
  'r12-film':['35mm Film','#181b20','#f3e6c8','Mono',40,'bottom'],
  'r12-instant':['Instant Film','#f4eee2','#524536','Sans',48,'each'],
  'r12-receipt':['Receipt','#faf8ef','#333331','Mono',40,'top'],
  'r12-coquette':['Coquette','#f9e2e7','#842850','Serif',48,'each'],
  'r12-chrome':['Y2K Chrome','#d8d9f0','#303050','Rounded',48,'top'],
  'r12-comic':['Comic Book','#ffcf43','#22242a','Sans',48,'each'],
  'r12-botanical':['Botanical','#e9efe3','#38513a','Serif',48,'split'],
  'r12-deco':['Art Deco','#123b36','#f4d48b','Serif',48,'top'],
  'r12-scrap':['Scrapbook','#dfc9a4','#543c2e','Serif',48,'each'],
  'r12-arcade':['Pixel Arcade','#222b43','#d3ffce','Mono',40,'top'],
  'r12-celestial':['Celestial','#17213d','#e9d7a4','Serif',48,'split'],
  'r12-doodle':['Doodle','#fff8df','#362b3b','Rounded',48,'each'],
  'r12-seventies':["Retro ’70s",'#f1d9a5','#833d27','Rounded',48,'side'],
  'r12-holiday':['Christmas','#214a3e','#f6e6bf','Serif',48,'bottom'],
  'r12-party':['Celebration','#fdf0dc','#57344e','Rounded',48,'each'],
  'r12-editorial':['Editorial','#f0efec','#25252c','Serif',56,'side'],
  'r12-postcard':['Air Mail','#f8f1db','#324559','Mono',40,'split'],
  'r12-ocean':['Ocean Lines','#d6eced','#21576a','Sans',48,'bottom'],
  'r12-ceramic':['Blue Porcelain','#f2f1e6','#244785','Serif',48,'top'],
  'r12-cafe':['Café Notes','#e8d5bd','#5b382b','Mono',40,'each'],
  'r12-neon':['Neon Nights','#101427','#e8a4f6','Rounded',48,'side'],
  'r12-tartan':['Tartan','#d6bdb0','#292e38','Serif',48,'bottom'],
  'r12-sakura':['Sakura','#f7e6e9','#893b60','Serif',48,'split'],
  'r12-gallery':['Gallery Wall','#f4f4f1','#34373b','Sans',48,'each']
 };
 const activePresets=Object.fromEntries(Object.entries(curated).map(([k,v])=>[k,v[0]]));Object.assign(presets,activePresets);
 function drawCurated(ctx,key,w,h){
  const [name,bg,ink]=curated[key];ctx.save();ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const u=Math.min(w,h)/900;ctx.scale(u,u);const W=w/u,H=h/u;
  const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)};
  const line=(pts,c,width=3)=>{ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()};
  const dot=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
  const poly=(pts,c)=>{ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=c;ctx.fill()};
  const star=(x,y,r,c,n=4)=>poly(Array.from({length:n*2},(_,i)=>{const a=i*Math.PI/n-Math.PI/2,v=i%2?r*.28:r;return [x+Math.cos(a)*v,y+Math.sin(a)*v]}),c);
  const heart=(x,y,r,c)=>{ctx.beginPath();ctx.moveTo(x,y+r);ctx.bezierCurveTo(x-r*2,y-r*.4,x-r,y-r*1.6,x,y-r*.4);ctx.bezierCurveTo(x+r,y-r*1.6,x+r*2,y-r*.4,x,y+r);ctx.fillStyle=c;ctx.fill()};
  const ellipse=(x,y,a,b,rot,c)=>{ctx.beginPath();ctx.ellipse(x,y,a,b,rot,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
  const edge=(space,fn)=>{for(let y=space/2,i=0;y<H;y+=space,i++){fn(36,y,i,1);fn(W-36,y,i,-1)}for(let x=space/2,i=0;x<W;x+=space,i++){fn(x,36,i,1);fn(x,H-36,i,-1)}};
  const outline=(inset,c,width=2)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.strokeRect(inset,inset,W-2*inset,H-2*inset)};
  const seed=(i,j)=>((i*7919+j*3571+773)%10007)/10007;
  const texture=(c,n=1800)=>{for(let i=0;i<n;i++)rect(seed(i,1)*W,seed(i,2)*H,2,1,c)};
  const leaf=(x,y,i,dir,col='#62845d')=>{line([[x,y-45],[x,y+45]],col,2);ellipse(x-13*dir,y-16,10,25,-dir*.65,col);ellipse(x+13*dir,y+15,10,25,dir*.65,col)};
  const flower=(x,y,c,r=15)=>{for(let j=0;j<5;j++){const a=j*2*Math.PI/5;ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r,r*.8,r*.5,a,c)}dot(x,y,r*.45,'#d7a65f')};
  switch(key){
  case 'r12-film':edge(82,(x,y,i)=>{rect(x-13,y-21,26,42,'#efdcb4');rect(x-7,y-15,14,30,'#38332c')});outline(62,'#675b44',2);break;
  case 'r12-instant':texture('#b9a88c25');outline(13,'#d1c7b7',2);outline(22,'#fffaf3',3);break;
  case 'r12-receipt':for(let i=0,x=W/2-180;i<60;i++,x+=6){const bar=2+(i*7)%5;rect(x,H-38,bar,22,'#4a4944')}for(let x=0;x<W;x+=23){poly([[x,0],[x+12,13],[x+23,0]],'#d0cfc5');poly([[x,H],[x+12,H-13],[x+23,H]],'#d0cfc5')}for(let y=40;y<H-40;y+=20){rect(26,y,25,2,'#989891');rect(W-51,y,25,2,'#989891')}break;
  case 'r12-coquette':outline(12,'#fff9f7',8);edge(95,(x,y,i)=>{dot(x,y,29,'#fff7f2');dot(x,y,22,bg);heart(x,y,i%2?14:20,'#c77992');if(i%3===0){ellipse(x-18,y,18,9,-.4,'#b54f76');ellipse(x+18,y,18,9,.4,'#b54f76')}});break;
  case 'r12-chrome':{const g=ctx.createLinearGradient(0,0,W,H);['#d0caff','#f2eff8','#a4bedf','#f5cfeb','#a9b1dd'].forEach((c,i)=>g.addColorStop(i/4,c));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);edge(120,(x,y,i)=>{star(x,y,32,'#666b9b');star(x,y,25,'#fff')});outline(16,'#fff',4);break}
  case 'r12-comic':for(let y=0;y<H;y+=18)for(let x=0;x<W;x+=18)dot(x,y,3+(x+y)%5,'#ad623c');edge(135,(x,y,i)=>star(x,y,40,i%2?'#e54b50':'#1a7697',9));outline(14,'#212329',9);break;
  case 'r12-botanical':edge(108,(x,y,i,d)=>{leaf(x,y,i,d);if(i%2===0)flower(x,y,'#fff7d9',12)});outline(15,'#9aac8f');break;
  case 'r12-deco':outline(10,'#d1aa64',5);outline(22,'#d1aa64',2);edge(130,(x,y,i,d)=>{line([[x-25,y+30],[x,y-40],[x+25,y+30],[x,y+8],[x-25,y+30]],'#e3c47e',3)});break;
  case 'r12-scrap':texture('#83644132');edge(150,(x,y,i)=>{ctx.save();ctx.translate(x,y);ctx.rotate(i%2?.27:-.27);rect(-30,-45,60,90,i%2?'#c5b5cf':'#f4eed1');for(let n=-38;n<40;n+=12)line([[-29,n],[29,n]],'#8c786a55',2);ctx.restore()});break;
  case 'r12-arcade':edge(100,(x,y,i)=>{const c=i%2?'#f3a5dc':'#7de5cf';for(let r=0;r<5;r++)for(let q=0;q<5;q++)if((r===1||r===3||q===2)&&!(r===0&&q===2))rect(x-25+q*10,y-25+r*10,9,9,c)});outline(12,'#576e99',5);break;
  case 'r12-celestial':edge(105,(x,y,i)=>{star(x,y,20,'#eacb86');dot(x+15,y+25,3,'#d6dbe6');if(i%3===0){dot(x,y,25,'#e3cd93');dot(x+9,y-6,22,bg)}});for(let i=0;i<140;i++)dot(seed(i,3)*W,seed(i,5)*H,1.5,'#bac4de');break;
  case 'r12-doodle':edge(110,(x,y,i)=>{if(i%3===0){dot(x,y,22,'#f3c55b');dot(x-7,y-4,2,ink);dot(x+7,y-4,2,ink);line([[x-9,y+5],[x,y+10],[x+9,y+5]],ink,2)}else if(i%3===1)flower(x,y,'#ed9ca2',14);else star(x,y,24,'#7caabb',5)});break;
  case 'r12-seventies':for(let y=-100;y<H+100;y+=120){for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(0,y+i*13);ctx.bezierCurveTo(W*.26,y-80+i*13,W*.64,y+125+i*13,W,y+i*13);ctx.strokeStyle=['#aa4f32','#dc8d4c','#71917d'][i];ctx.lineWidth=13;ctx.stroke()}}break;
  case 'r12-holiday':edge(108,(x,y,i,d)=>{leaf(x,y,i,d,'#83a46e');dot(x-9,y,8,'#b94742');dot(x+8,y+5,7,'#e46558');if(i%3===0)star(x,y-26,16,'#efda9a')});outline(12,'#b18a53',3);break;
  case 'r12-party':edge(118,(x,y,i)=>{ellipse(x,y-10,19,25,i%2?.2:-.2,['#d97c9e','#7ab8b7','#efb658'][i%3]);line([[x,y+14],[x+7,y+30],[x-4,y+45]],'#866b78',2);rect(x+25,y-32,8,15,'#9d87ca')});break;
  case 'r12-editorial':rect(0,0,22,H,'#25252c');rect(W-8,0,8,H,'#25252c');outline(36,'#b7b3aa',1);for(let y=55;y<H;y+=135)line([[45,y],[65,y]],'#25252c',2);break;
  case 'r12-postcard':for(let y=0,i=0;y<H;y+=56,i++){poly([[0,y],[32,y+15],[32,y+43],[0,y+28]],i%2?'#bf5d52':'#5680a4');poly([[W-32,y],[W,y+15],[W,y+43],[W-32,y+28]],i%2?'#bf5d52':'#5680a4')}for(let x=0,i=0;x<W;x+=56,i++){poly([[x,0],[x+28,0],[x+43,32],[x+15,32]],i%2?'#bf5d52':'#5680a4');poly([[x,H-32],[x+28,H-32],[x+43,H],[x+15,H]],i%2?'#bf5d52':'#5680a4')}texture('#bb9d7024');break;
  case 'r12-ocean':for(let y=-70;y<H+100;y+=62){ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<W;x+=70)ctx.quadraticCurveTo(x+35,y-36,x+70,y);ctx.strokeStyle='#5797a7';ctx.lineWidth=5;ctx.stroke()}break;
  case 'r12-ceramic':outline(12,'#254888',5);edge(105,(x,y,i)=>{flower(x,y,'#5274a8',23);dot(x,y,6,'#243c72');line([[x-17,y+30],[x,y+42],[x+17,y+30]],'#5274a8',2)});break;
  case 'r12-cafe':texture('#64492f22');for(let y=0;y<H;y+=44)line([[0,y],[W,y]],'#b89b7f70',2);edge(140,(x,y,i)=>{ellipse(x,y,15,25,.55,'#785443');line([[x-5,y-18],[x+5,y+18]],'#c6a68a',3)});break;
  case 'r12-neon':for(let i=0;i<4;i++)outline(8+i*12,['#5478e4','#f263d6','#6ed6e4','#544187'][i],3);edge(125,(x,y,i)=>{line([[x-20,y+22],[x,y-23],[x+20,y+22],[x-20,y+22]],i%2?'#f86ccc':'#75e6ed',4)});break;
  case 'r12-tartan':for(let x=0;x<W;x+=88){rect(x,0,24,H,'#52666a88');rect(x+34,0,7,H,'#a4484d')}for(let y=0;y<H;y+=88){rect(0,y,W,24,'#52666a88');rect(0,y+34,W,7,'#a4484d')}break;
  case 'r12-sakura':edge(118,(x,y,i,d)=>{line([[x-24*d,y+45],[x,y],[x+21*d,y-48]],'#997d79',2);flower(x,y,'#e8a4bc',20);flower(x+17*d,y-32,'#f9c9d2',11)});break;
  case 'r12-gallery':outline(10,'#c8c8c0',2);outline(30,'#deded6',2);break;
  }
  ctx.restore()
 }
 const frameModes=['color','gradient','preset','image'];
 function frameMode(v){const art=v&&(Object.hasOwn(v,'frameImage')?v.frameImage:v.overlay);return ['color','gradient','preset'].includes(v?.frameMode)?v.frameMode:art?'image':'color'}
 function normalizeSticker(v){return {text:typeof v?.text==='string'?v.text:'',x:bounded(v?.x,0,1,.5),y:bounded(v?.y,0,1,.5),size:bounded(v?.size,.025,.6,.15),angle:typeof v?.angle==='number'&&Number.isFinite(v.angle)?((v.angle%360)+360)%360:0}}
 function normalizeStickers(v){return Array.isArray(v)?v.map(normalizeSticker).filter(a=>a.text.trim()):[]}
 function stickerMetrics(ctx,v,w,h){const a=normalizeSticker(v),size=Math.min(w,h)*a.size;ctx.font='600 '+size+'px Arial, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';return {a,size,width:Math.max(size,Math.min(w*.96,ctx.measureText(a.text).width)),height:size*1.3}}
 function drawStickers(ctx,stickers,w,h){for(const v of normalizeStickers(stickers)){ctx.save();const {a,size}=stickerMetrics(ctx,v,w,h);ctx.translate(a.x*w,a.y*h);ctx.rotate(a.angle*Math.PI/180);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=Math.max(1,size*.035);ctx.strokeStyle='#00000090';ctx.fillStyle='#ffffff';ctx.strokeText(a.text,0,0,w*.96);ctx.fillText(a.text,0,0,w*.96);ctx.restore()}}
 function drawFrame(ctx,c,w,h){const mode=frameMode(c);if(mode==='preset'&&curated[c.preset])return drawCurated(ctx,c.preset,w,h);ctx.fillStyle=mode==='image'?'#fff':c.frame||'#fff';
  if(mode==='gradient'){const angle=(c.gradientAngle??90)*Math.PI/180,dx=Math.cos(angle),dy=Math.sin(angle),r=(Math.abs(dx)*w+Math.abs(dy)*h)/2,g=ctx.createLinearGradient(w/2-dx*r,h/2-dy*r,w/2+dx*r,h/2+dy*r);g.addColorStop(0,c.gradientStart||base.gradientStart);g.addColorStop(1,c.gradientEnd||base.gradientEnd);ctx.fillStyle=g}
  if(mode==='preset')ctx.fillStyle=({film:'#202329',polaroid:'#f4f0e8',kraft:'#c7a57b',wedding:'#f6eee5',birthday:'#fadce6',christmas:'#254738',valentine:'#f3b7c9',minimal:'#d5dce4',noir:'#141922',lavender:'#e8dff7',ocean:'#c5e9ed',garden:'#d6e7cc',sunset:'#f7c7a3',checker:'#eee8dc',confetti:'#fff3d0',stars:'#202944',retro:'#392a53',cloud:'#deebf6'})[c.preset]||'#202329';
  ctx.fillRect(0,0,w,h);if(mode!=='preset')return;
  const unit=Math.min(w,h)/900,step=52*unit;ctx.save();
  if(c.preset==='film'){ctx.fillStyle='#e1e4e7';for(let y=step/2;y<h;y+=step){ctx.fillRect(12*unit,y,18*unit,27*unit);ctx.fillRect(w-30*unit,y,18*unit,27*unit)}}
  else if(c.preset==='kraft'){ctx.fillStyle='#96784e20';for(let i=0;i<2800;i++){const x=((i*7919)%10007)/10007*w,y=((i*3571)%10009)/10009*h;ctx.fillRect(x,y,2*unit,1*unit)}}
  else if(c.preset==='polaroid'||c.preset==='minimal'||c.preset==='wedding'){ctx.lineWidth=3*unit;ctx.strokeStyle=c.preset==='wedding'?'#bc996b':c.preset==='minimal'?'#8b99aa':'#ded8cc';ctx.strokeRect(12*unit,12*unit,w-24*unit,h-24*unit);if(c.preset==='wedding')ctx.strokeRect(20*unit,20*unit,w-40*unit,h-40*unit)}
  else if(['noir','lavender','ocean','garden','sunset','checker','confetti','stars','retro','cloud'].includes(c.preset)){
   const palette=({noir:['#aab5c4','#414c5d'],lavender:['#b195d2','#f8f2ff'],ocean:['#408eaa','#edfaff'],garden:['#779d62','#f5edcb'],sunset:['#d77c70','#ffebbd'],checker:['#3b4651','#eee8dc'],confetti:['#e58e9c','#7ba9b8','#dcac48'],stars:['#f4db98','#abb9dc'],retro:['#f39bc2','#79d7cb','#f9c562'],cloud:['#ffffff','#b3d2e8']})[c.preset];
   const step=35*unit;for(let i=0;i<Math.ceil(w/step);i++)for(const y of [0,h-22*unit]){ctx.fillStyle=palette[i%palette.length];if(c.preset==='checker')ctx.fillRect(i*step,y,step,22*unit);else if(c.preset==='stars'){ctx.fillRect(i*step+12*unit,y+10*unit,12*unit,2*unit);ctx.fillRect(i*step+17*unit,y+5*unit,2*unit,12*unit)}else{ctx.beginPath();ctx.arc(i*step+step/2,y+11*unit,c.preset==='cloud'?10*unit:5*unit,0,Math.PI*2);ctx.fill()}}
   for(let i=0;i<Math.ceil(h/step);i++)for(const x of [0,w-22*unit]){ctx.fillStyle=palette[(i+1)%palette.length];if(c.preset==='checker')ctx.fillRect(x,i*step,22*unit,step);else{ctx.beginPath();ctx.arc(x+11*unit,i*step+step/2,5*unit,0,Math.PI*2);ctx.fill()}}
   if(c.preset==='noir'||c.preset==='retro'){ctx.strokeStyle=palette[0];ctx.lineWidth=2*unit;ctx.strokeRect(26*unit,26*unit,w-52*unit,h-52*unit)}
  }
  else {const tones=c.preset==='christmas'?['#ca5a54','#e5d5a1']:c.preset==='birthday'?['#d17a96','#9a94da','#e6b65c']:['#a83259','#fff1f5'];for(let i=0;i<Math.ceil((w+h)/step)*2;i++){const side=i%4,t=((i*37)%101)/101,x=side===0?13*unit:side===1?w-13*unit:t*w,y=side===2?13*unit:side===3?h-13*unit:t*h;ctx.fillStyle=tones[i%tones.length];ctx.beginPath();ctx.arc(x,y,(3+i%4)*unit,0,2*Math.PI);ctx.fill()}}
  ctx.restore()
 }
 const fonts={Sans:'Arial, sans-serif',Serif:'Georgia, serif',Mono:'"Courier New", monospace',Rounded:'"Trebuchet MS", Arial, sans-serif'};
 const fontSizes=Array.from({length:13},(_,i)=>24+i*8),legacyFontSizes=Array.from({length:28},(_,i)=>24+i*8);
 const strengthSteps=Array.from({length:11},(_,i)=>i*10);
 const filterStrength=(c,name=c.filter)=>name==='Original'?0:strengthSteps.includes(c.filterStrengths?.[name])?c.filterStrengths[name]:100;
 function normalizeStrengths(v){const result={};for(const name of Object.keys(filters)){if(name!=='Original'&&strengthSteps.includes(v?.[name]))result[name]=v[name]}return result}
 function filterCSS(c){const amount=filterStrength(c)/100;if(!amount||!Object.hasOwn(filters,c.filter))return 'none';const f=filters[c.filter];if(amount===1)return f;return f.replace(/([a-z-]+)\(([-.\d]+)(deg)?\)/g,(_,name,value,unit='')=>{const neutral=['contrast','brightness','saturate'].includes(name)?1:0;return name+'('+Number((neutral+(Number(value)-neutral)*amount).toFixed(3))+unit+')'})}

 const captionLimit=40; // Legacy backups may retain their previous 80-unit captions.
 const limitCaption=v=>typeof v==='string'?v.slice(0,captionLimit).replace(/[\uD800-\uDBFF]$/,''):'';
 const themes={Slate:['#171b20','#232a32','#1e242b','#47515d','#e8eef7','#aeb8c5','#dce7f6','#121820','#ffb8bf','#9fdfbb'],Obsidian:['#101114','#1b1d22','#16181c','#42454e','#f2f3f5','#a8aab4','#f3f3f3','#17181b','#ffb8bf','#9fdfbb'],Light:['#f1f3f6','#ffffff','#fafbfc','#b5bfca','#1f2935','#526174','#293f56','#ffffff','#a62b36','#246a45'],Rose:['#251e26','#382c36','#302530','#694d62','#f9e9f3','#cdb5c7','#f5c9df','#33202f','#ffb8bf','#9fdfbb']};
 const colorSchemes={default:['#dce7f6','#263b57'],crimson:['#ef5967','#ba304a'],violet:['#aa8af5','#7452b8'],ocean:['#49b4e5','#167ba8'],emerald:['#4ec9a2','#168665'],amber:['#edb85d','#a96c12'],rose:['#e98ab6','#b94880'],copper:['#cb865d','#a65b31'],slate:['#6b8299','#3d5266']};
 const defaults={theme:'Slate',colorScheme:'default',accent:'#dce7f6',custom:false,timer:3,interval:3,mirror:true,format:'png',dateFormat:'system',shutterSound:true,countdownSound:true};
 const dateFormats={system:'System default',dmy:'DD/MM/YYYY',mdy:'MM/DD/YYYY',iso:'YYYY-MM-DD',dayMonth:'DD MMM YYYY',monthDay:'MMM DD, YYYY'};
 const validDateFormat=v=>typeof v==='string'&&Object.hasOwn(dateFormats,v)?v:'system';
 const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 function formatDate(value,fmt='system',caption=false){
  const d=new Date(value),format=validDateFormat(fmt);if(!Number.isFinite(d.getTime()))return '—';
  if(format==='system')return caption?d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):d.toLocaleDateString();
  const dd=String(d.getDate()).padStart(2,'0'),mm=String(d.getMonth()+1).padStart(2,'0'),yyyy=String(d.getFullYear()).padStart(4,'0'),mon=monthNames[d.getMonth()];
  switch(format){case 'dmy':return dd+'/'+mm+'/'+yyyy;case 'mdy':return mm+'/'+dd+'/'+yyyy;case 'iso':return yyyy+'-'+mm+'-'+dd;case 'dayMonth':return dd+' '+mon+' '+yyyy;case 'monthDay':return mon+' '+dd+', '+yyyy}
 }
 function formatDateTime(value,fmt='system'){const d=new Date(value);if(!Number.isFinite(d.getTime()))return '—';return validDateFormat(fmt)==='system'?d.toLocaleString():formatDate(d,fmt)+' · '+d.toLocaleTimeString()}
 const dbp=new Promise((resolve,reject)=>{let r=indexedDB.open('noelgato-booth-v1',1);r.onupgradeneeded=()=>{for(const s of ['gallery','templates','settings'])r.result.createObjectStore(s,{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 async function tx(stores,mode,work){const db=await dbp;return new Promise((resolve,reject)=>{const t=db.transaction(stores,mode);let result; t.oncomplete=()=>resolve(result?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||new Error('Storage transaction aborted'));try{result=work(t)}catch(e){t.abort();reject(e)}})}
 const all=s=>tx([s],'readonly',t=>t.objectStore(s).getAll());
 const put=(s,v)=>tx([s],'readwrite',t=>t.objectStore(s).put(v));
 const del=(s,id)=>tx([s],'readwrite',t=>t.objectStore(s).delete(id));
 const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 const clamp=(n,min,max,fallback)=>Number.isFinite(+n)?Math.min(max,Math.max(min,Math.round(+n))):fallback;
 const color=(v,f)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
 const str=(v,n=100)=>typeof v==='string'?v.slice(0,n):'';
 // Crop centers are normalized source-image coordinates, zoom is relative to cover.
 const cropMaxZoom=4,defaultCrop=()=>({zoom:1,x:.5,y:.5});
 const bounded=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
 function normalizeCrop(v){return {zoom:bounded(v?.zoom,1,cropMaxZoom,1),x:bounded(v?.x,0,1,.5),y:bounded(v?.y,0,1,.5)}}
 function normalizeCrops(v){return Array.from({length:8},(_,i)=>normalizeCrop(Array.isArray(v)?v[i]:null))}
 function cropChanged(v){const c=normalizeCrop(v);return Math.abs(c.zoom-1)>1e-5||Math.abs(c.x-.5)>1e-5||Math.abs(c.y-.5)>1e-5}
 function cropGeometry(iw,ih,w,h,raw){
  const c=normalizeCrop(raw),scale=Math.max(w/iw,h/ih)*c.zoom,sw=Math.min(iw,w/scale),sh=Math.min(ih,h/scale);
  const sx=Math.min(iw-sw,Math.max(0,c.x*iw-sw/2)),sy=Math.min(ih-sh,Math.max(0,c.y*ih-sh/2));
  return {sx,sy,sw,sh,crop:{zoom:c.zoom,x:(sx+sw/2)/iw,y:(sy+sh/2)/ih}};
 }
 function adjustCrop(raw,iw,ih,w,h,from,to,zoom){
  const old=cropGeometry(iw,ih,w,h,raw),next=cropGeometry(iw,ih,w,h,{...old.crop,zoom:bounded(zoom,1,cropMaxZoom,old.crop.zoom)}),anchorX=old.sx+from.x*old.sw,anchorY=old.sy+from.y*old.sh;
  const result=cropGeometry(iw,ih,w,h,{zoom:next.crop.zoom,x:(anchorX+(.5-to.x)*next.sw)/iw,y:(anchorY+(.5-to.y)*next.sh)/ih}).crop;
  return cropChanged(result)?result:defaultCrop();
 }
 function photoCells(c,d,s=1){return Array.from({length:d.cols*d.rows},(_,i)=>{const px=d.cells?.[i]?.x??(c.padding+(i%d.cols)*(d.cellW+c.gap)),py=d.cells?.[i]?.y??(c.padding+Math.floor(i/d.cols)*(d.cellH+c.gap)),x=Math.round(px*s),y=Math.round(py*s);return {x,y,w:Math.max(1,Math.round((px+d.cellW)*s)-x),h:Math.max(1,Math.round((py+d.cellH)*s)-y),logicalW:d.cellW,logicalH:d.cellH}})}
 function drawPhotoSlot(ctx,c,img,cell,index,scratch=null){const iw=img.videoWidth||img.naturalWidth||img.width,ih=img.videoHeight||img.naturalHeight||img.height;const {sx,sy,sw,sh}=cropGeometry(iw,ih,cell.logicalW,cell.logicalH,c.crops?.[index]);const radius=Math.min(cell.w,cell.h)*(c.corner||0)/100;if(!radius){ctx.drawImage(img,sx,sy,sw,sh,cell.x,cell.y,cell.w,cell.h);applyFilter(ctx,cell.x,cell.y,cell.w,cell.h,c.filter,filterStrength(c));return}const off=scratch||document.createElement('canvas');if(off.width!==cell.w)off.width=cell.w;if(off.height!==cell.h)off.height=cell.h;const oc=off.getContext('2d');oc.drawImage(img,sx,sy,sw,sh,0,0,cell.w,cell.h);applyFilter(oc,0,0,cell.w,cell.h,c.filter,filterStrength(c));ctx.save();ctx.beginPath();ctx.roundRect(cell.x,cell.y,cell.w,cell.h,radius);ctx.clip();ctx.drawImage(off,cell.x,cell.y);ctx.restore()}
 function config(v={}){return {layout:clamp(v.layout,0,layouts.length-1,2),frame:color(v.frame,base.frame),ink:color(v.ink,base.ink),padding:clamp(v.padding,0,100,base.padding),gap:clamp(v.gap,0,60,base.gap),caption:str(v.caption,80),extraCaptions:Array.from({length:7},(_,i)=>str(v.extraCaptions?.[i],80)),individualCaptions:v.individualCaptions===true,captionFormats:Array.from({length:8},(_,i)=>normalizeCaptionFormat(v.captionFormats?.[i])),captionFlip:v.captionFlip===true,dateFlip:v.dateFlip===true,captionAnchor:captionAnchors.includes(v.captionAnchor)?v.captionAnchor:'auto',dateAnchor:dateAnchors.includes(v.dateAnchor)?v.dateAnchor:'auto',datePosition:normalizeCaptionPosition(v.datePosition),captionPlacement:v.captionPlacement==='manual'?'manual':'auto',captionPositions:Array.from({length:8},(_,i)=>normalizeCaptionPosition(v.captionPositions?.[i])),date:v.date===true,dateFormat:validDateFormat(v.dateFormat),font:Object.hasOwn(fonts,v.font)?v.font:base.font,fontSize:legacyFontSizes.includes(v.fontSize)?v.fontSize:base.fontSize,filter:Object.hasOwn(filters,v.filter)?v.filter:'Original',filterStrengths:normalizeStrengths(v.filterStrengths),crops:normalizeCrops(v.crops),ratio:['4:3','3:4','1:1','16:9'].includes(v.ratio)?v.ratio:'4:3',corner:cornerSteps.includes(v.corner)?v.corner:0,frameMode:frameMode(v),gradientStart:color(v.gradientStart,base.gradientStart),gradientEnd:color(v.gradientEnd,base.gradientEnd),gradientAngle:angleSteps.includes(v.gradientAngle)?v.gradientAngle:base.gradientAngle,preset:Object.hasOwn(presets,v.preset)?v.preset:base.preset,stickers:normalizeStickers(v.stickers),frameImage:v.frameImage instanceof Blob?v.frameImage:(!Object.hasOwn(v,'frameImage')&&v.overlay instanceof Blob?v.overlay:null)}}
 function editableConfig(v={}){const c=config(v);c.fontSize=Math.min(c.fontSize,fontSizes.at(-1));return c}
 const clipDurations=[3,5,7];const videoDuration=v=>clipDurations.includes(Number(v))?Number(v):5;
 function cameraZoom(value){return Number.isFinite(Number(value))?Math.max(1,Math.min(3,Number(value))):1}
 function cameraCrop(width,height,zoom=1){const z=cameraZoom(zoom),w=width/z,h=height/z;return {x:(width-w)/2,y:(height-h)/2,w,h}}
 function prefs(v={}){return {theme:Object.hasOwn(themes,v.theme)?v.theme:'Slate',colorScheme:Object.hasOwn(colorSchemes,v.colorScheme)?v.colorScheme:(v.theme==='Rose'?'rose':'default'),accent:color(v.accent,defaults.accent),custom:v.custom===true,timer:[0,3,5,10].includes(v.timer)?v.timer:3,interval:clamp(v.interval,1,10,3),mirror:v.mirror!==false,format:v.format==='jpeg'?'jpeg':'png',dateFormat:validDateFormat(v.dateFormat),shutterSound:v.shutterSound!==false,countdownSound:v.countdownSound!==false}}
 // Use full-resolution font metrics to wrap captions before drawing either preview or export.
 let textMeasure;
 function captionLayout(c,w,created){
  const size=legacyFontSizes.includes(c.fontSize)?c.fontSize:base.fontSize;
  if(!c.caption&&!c.date)return {size,dateSize:size,lineHeight:0,foot:0,captionLines:[],dateText:'',captionLineHeight:0,dateLineHeight:0,textWidth:w};
  const family=fonts[c.font]||fonts[base.font],ctx=textMeasure||(textMeasure=document.createElement('canvas').getContext('2d')),textWidth=Math.max(1,w-2*Math.max(12,c.padding));
  ctx.font='600 '+size+'px '+family;
  const captionLines=[];let line='';
  const fits=text=>ctx.measureText(text).width<=textWidth;
  const push=()=>{if(line){captionLines.push(line);line=''}};
  for(const word of String(c.caption||'').trim().split(/\s+/).filter(Boolean)){
   if(fits(line?line+' '+word:word)){line=line?line+' '+word:word;continue}
   push();
   if(fits(word)){line=word;continue}
   // Preserve long unbroken strings and emoji instead of horizontally squashing them.
   const parts=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word),v=>v.segment):Array.from(word);
   for(const part of parts){if(line&&!fits(line+part))push();line+=part}
  }
  push();
  const dateText=c.date?formatDate(created,c.dateFormat,true):'';
  let dateSize=captionLines.length?Math.round(size*.75):size;
  if(dateText){ctx.font='600 '+dateSize+'px '+family;const measured=ctx.measureText(dateText).width;if(measured>textWidth)dateSize=Math.max(1,Math.floor(dateSize*textWidth/measured))}
  const captionLineHeight=Math.ceil(size*1.15),dateLineHeight=Math.ceil(dateSize*1.15),lineHeight=captionLines.length*captionLineHeight+(dateText?dateLineHeight:0)+(captionLines.length&&dateText?8:0),foot=lineHeight?Math.max(100,lineHeight+24):0;
  return {size,dateSize,lineHeight,foot,captionLines,dateText,captionLineHeight,dateLineHeight,textWidth};
 }
 const templateFor=c=>frameMode(c)==='preset'?curated[c.preset]:null;
 const captionAnchors=['auto','top','bottom','left','right','each','between'];
 const dateAnchors=['auto','top','bottom','left','right','manual'];
 const explicitText=c=>!!((c.captionAnchor&&c.captionAnchor!=='auto')||(c.dateAnchor&&c.dateAnchor!=='auto'));
 const modernCaption=c=>explicitText(c)||!!templateFor(c)||c.captionPlacement==='manual';
 const captionCount=c=>autoPlacement(c)==='each'?layouts[c.layout][1]*layouts[c.layout][2]:autoPlacement(c)==='between'?Math.max(1,layouts[c.layout][2]-1):1;
 const autoPlacement=c=>c.captionAnchor&&c.captionAnchor!=='auto'?c.captionAnchor:templateFor(c)?.[5]||'bottom';
 const captionText=(c,i)=>i===0?c.caption||'':c.extraCaptions?.[i-1]||'';
 const captionFormat=(c,i)=>({font:c.font,fontSize:c.fontSize,ink:c.ink,...(c.individualCaptions&&captionCount(c)>1?c.captionFormats?.[i]:null)});
 const captionInputLimit=(c,i)=>{if(!templateFor(c))return captionLimit;const f=captionFormat(c,i),width=autoPlacement(c)==='each'?900: ['side','left','right'].includes(autoPlacement(c))?Math.min(1500,layouts[c.layout][2]*675):layouts[c.layout][1]*900;return Math.max(12,Math.min(40,Math.floor(width/Math.max(24,f.fontSize)*2)))};
 function normalizeCaptionFormat(v){const result={};if(Object.hasOwn(fonts,v?.font))result.font=v.font;if(fontSizes.includes(v?.fontSize))result.fontSize=v.fontSize;if(/^#[0-9a-f]{6}$/i.test(v?.ink||''))result.ink=v.ink;return result}
 function normalizeCaptionPosition(v){if(!v||typeof v.x!=='number'||!Number.isFinite(v.x)||typeof v.y!=='number'||!Number.isFinite(v.y))return null;return {x:bounded(v.x,0,1,.5),y:bounded(v.y,0,1,.5),angle:typeof v.angle==='number'&&Number.isFinite(v.angle)?((v.angle%360)+360)%360:0}}
 function selectPreset(c,key){if(!Object.hasOwn(activePresets,key))return;c.preset=key;c.frameMode='preset';c.frameImage=null;c.padding=100;c.gap=({ 'r12-instant':60,'r12-gallery':60,'r12-scrap':50,'r12-doodle':40,'r12-film':20,'r12-receipt':20,'r12-deco':40,'r12-editorial':50,'r12-arcade':40})[key]||30;c.corner=({'r12-coquette':5,'r12-chrome':10,'r12-doodle':10,'r12-celestial':5,'r12-party':5,'r12-ocean':10,'r12-sakura':5,'r12-neon':5})[key]||0;c.ink=curated[key][2];c.font=curated[key][3];c.fontSize=curated[key][4];if(!c.captionAnchor||c.captionAnchor==='auto'){c.captionPlacement='auto';c.captionPositions=[]}c.captionFormats=[]}
 function modernDimensions(c,created,cols,rows,cellW,cellH){
  if(explicitText(c))return positionedDimensions(c,created,cols,rows,cellW,cellH);
  const placement=autoPlacement(c),count=captionCount(c),items=[],bands=Array(rows).fill(0);
  const pad=c.padding,baseW=cols*cellW+(cols-1)*c.gap+2*pad,baseH=rows*cellH+(rows-1)*c.gap+2*pad;
  let top=0,bottom=0,side=0;
  const add=(text,idx,f,width)=>{if(!text.trim())return null;const lay=captionLayout({...c,...f,caption:text,date:false,padding:0},width,created);const item={idx,lines:lay.captionLines,size:lay.size,lineHeight:lay.captionLineHeight,ink:f.ink,font:f.font,boxW:width,boxH:lay.lineHeight+20,angle:0};item.inkWidth=Math.min(width,Math.max(40,...lay.captionLines.map(t=>textMeasure.measureText(t).width))+24);items.push(item);return item};
  for(let i=0;i<count;i++){
   const item=add(captionText(c,i),i,captionFormat(c,i),placement==='each'?cellW:placement==='side'?Math.max(200,baseH-2*pad):Math.max(200,baseW-2*pad));
   if(!item)continue;
   if(placement==='each')bands[Math.floor(i/cols)]=Math.max(bands[Math.floor(i/cols)],item.boxH);
   else if(placement==='side')side=Math.max(side,item.boxH);
   else if(placement==='top'||placement==='split')top+=item.boxH;
   else bottom+=item.boxH;
  }
  const dateText=c.date?formatDate(created,c.dateFormat,true):'';
  const dateItem=dateText?add(dateText,8,{...captionFormat(c,0),fontSize:Math.max(24,Math.round(c.fontSize*.7/8)*8)},Math.max(200,baseW-2*pad)):null;
  if(dateItem){if(placement==='top')top+=dateItem.boxH;else bottom+=dateItem.boxH}
  const h=baseH+top+bottom+bands.reduce((a,b)=>a+b,0),w=baseW+side;
  const cells=Array.from({length:cols*rows},(_,i)=>({x:pad+side+(i%cols)*(cellW+c.gap),y:pad+top+Math.floor(i/cols)*(cellH+c.gap)+bands.slice(0,Math.floor(i/cols)).reduce((a,b)=>a+b,0),w:cellW,h:cellH}));
  for(const item of items){
   if(item===dateItem){item.x=side+baseW/2;item.y=placement==='top'?pad+top-item.boxH/2:h-pad-item.boxH/2}
   else if(placement==='each'){const cell=cells[item.idx];item.x=cell.x+cellW/2;item.y=cell.y+cellH+bands[Math.floor(item.idx/cols)]/2}
   else if(placement==='side'){item.x=pad+side/2;item.y=baseH/2;item.angle=270}
   else if(placement==='top'||placement==='split'){item.x=side+baseW/2;item.y=pad+item.boxH/2}
   else{item.x=side+baseW/2;item.y=h-pad-bottom+item.boxH/2}
   if(c.captionPlacement==='manual'&&item.idx!==8){const pos=normalizeCaptionPosition(c.captionPositions?.[item.idx]);if(pos){item.angle=pos.angle;const a=pos.angle*Math.PI/180,halfW=Math.min(w/2,(Math.abs(Math.cos(a))*item.inkWidth+Math.abs(Math.sin(a))*item.boxH)/2),halfH=Math.min(h/2,(Math.abs(Math.sin(a))*item.inkWidth+Math.abs(Math.cos(a))*item.boxH)/2);item.x=Math.max(halfW,Math.min(w-halfW,pos.x*w));item.y=Math.max(halfH,Math.min(h-halfH,pos.y*h))}}
  }
  return {cols,rows,cellW,cellH,w,h,modern:true,items,cells,dateText,foot:bottom}
 }
 function positionedDimensions(c,created,cols,rows,cellW,cellH){
  const pad=c.padding,baseW=cols*cellW+(cols-1)*c.gap+2*pad,baseH=rows*cellH+(rows-1)*c.gap+2*pad,items=[],bands=Array(rows).fill(0),edges={top:0,bottom:0,left:0,right:0};
  const place=p=>p==='side'?'left':p==='split'?'top':p;
  let anchor=place(autoPlacement(c));if(anchor==='between'&&rows===1)anchor='bottom';
  const dateAnchor=c.dateAnchor==='manual'?'bottom':c.dateAnchor&&c.dateAnchor!=='auto'?c.dateAnchor:anchor==='top'&&autoPlacement(c)!=='split'?'top':'bottom';
  const add=(text,idx,f,where)=>{if(!text.trim())return;const vertical=['left','right'].includes(where),width=where==='each'?cellW:vertical?Math.max(200,baseH-2*pad):Math.max(200,baseW-2*pad),lay=captionLayout({...c,...f,caption:text,date:false,padding:0},width,created),item={idx,where,lines:lay.captionLines,size:lay.size,lineHeight:lay.captionLineHeight,ink:f.ink,font:f.font,boxW:width,boxH:lay.lineHeight+20,angle:vertical?((where==='left'?270:90)+((idx===8?c.dateFlip:c.captionFlip)?180:0))%360:0};
   item.inkWidth=Math.min(width,Math.max(40,...lay.captionLines.map(t=>textMeasure.measureText(t).width))+24);items.push(item);
   if(where==='each'||where==='between'){item.row=where==='each'?Math.floor(idx/cols):idx;bands[item.row]=Math.max(bands[item.row],item.boxH)}else{item.offset=edges[where];edges[where]+=item.boxH}
  };
  for(let i=0;i<captionCount(c);i++)add(captionText(c,i),i,captionFormat(c,i),anchor);
  const dateText=c.date?formatDate(created,c.dateFormat,true):'';if(dateText)add(dateText,8,{...captionFormat(c,0),fontSize:Math.max(24,Math.round(c.fontSize*.7/8)*8)},dateAnchor);
  const w=baseW+edges.left+edges.right,h=baseH+edges.top+edges.bottom+bands.reduce((a,b)=>a+b,0),cells=Array.from({length:cols*rows},(_,i)=>({x:pad+edges.left+(i%cols)*(cellW+c.gap),y:pad+edges.top+Math.floor(i/cols)*(cellH+c.gap)+bands.slice(0,Math.floor(i/cols)).reduce((a,b)=>a+b,0),w:cellW,h:cellH}));
  for(const item of items){
   const {where,offset=0}=item;item.x=edges.left+baseW/2;item.y=edges.top+(h-edges.top-edges.bottom)/2;
   if(where==='top')item.y=pad+offset+item.boxH/2;
   if(where==='bottom')item.y=h-pad-edges.bottom+offset+item.boxH/2;
   if(where==='left')item.x=pad+offset+item.boxH/2;
   if(where==='right')item.x=w-pad-edges.right+offset+item.boxH/2;
   if(where==='each'||where==='between'){const cell=cells[where==='each'?item.idx:item.row*cols];if(where==='each')item.x=cell.x+cellW/2;item.y=cell.y+cellH+bands[item.row]/2}
   const pos=item.idx===8?(c.dateAnchor==='manual'?normalizeCaptionPosition(c.datePosition):null):c.captionPlacement==='manual'?normalizeCaptionPosition(c.captionPositions?.[item.idx]):null;
   if(pos){item.angle=pos.angle;const a=pos.angle*Math.PI/180,halfW=Math.min(w/2,(Math.abs(Math.cos(a))*item.inkWidth+Math.abs(Math.sin(a))*item.boxH)/2),halfH=Math.min(h/2,(Math.abs(Math.sin(a))*item.inkWidth+Math.abs(Math.cos(a))*item.boxH)/2);item.x=Math.max(halfW,Math.min(w-halfW,pos.x*w));item.y=Math.max(halfH,Math.min(h-halfH,pos.y*h))}
  }
  return {cols,rows,cellW,cellH,w,h,modern:true,items,cells,dateText,foot:edges.bottom}
 }
 function drawCellDecor(ctx,c,cell,s){const tpl=templateFor(c);if(!tpl)return;const {x,y,w,h}=cell,edge=Math.min(c.padding,c.gap/2||0)*s;if(edge<1)return;ctx.save();const frame=(color,weight,inset=0)=>{ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,weight*s);ctx.strokeRect(x-inset*s,y-inset*s,w+inset*2*s,h+inset*2*s)};
 switch(c.preset){
 case 'r12-film':frame('#ae9568',2,3);break;
 case 'r12-instant':frame('#bdb19e',2,2);break;
 case 'r12-deco':frame('#d5b66d',4,7);frame('#e9cf91',2,13);break;
 case 'r12-comic':frame('#25242a',8,3);break;
 case 'r12-scrap':frame('#f7eed7',12,5);break;
 case 'r12-arcade':frame('#66cbbb',4,4);frame('#a1c6ed',2,9);break;
 case 'r12-gallery':frame('#d7d6cf',2,5);frame('#fff',9,10);break;
 case 'r12-editorial':frame('#25252c',2,4);break;
 case 'r12-neon':frame('#ba67e6',5,5);frame('#72d7df',2,10);break;
 case 'r12-ceramic':frame('#5779ad',3,5);break;
 }ctx.restore()}
 function drawModernCaptions(ctx,c,d,s){if(!d.modern)return;for(const item of d.items){ctx.save();ctx.translate(item.x*s,item.y*s);ctx.rotate(item.angle*Math.PI/180);ctx.font='600 '+Math.max(1,item.size*s)+'px '+fonts[item.font];ctx.textAlign='center';ctx.textBaseline='middle';const bg=templateFor(c)?.[1];if(bg){const plate=(item.idx===8?c.dateAnchor==='manual':c.captionPlacement==='manual')?item.inkWidth:item.boxW;ctx.globalAlpha=.96;ctx.fillStyle=bg;ctx.fillRect(-plate*s/2,-item.boxH*s/2,plate*s,item.boxH*s);ctx.globalAlpha=1}ctx.fillStyle=item.ink;for(let i=0;i<item.lines.length;i++)ctx.fillText(item.lines[i],0,(i-(item.lines.length-1)/2)*item.lineHeight*s,item.boxW*s);ctx.restore()}}
 function captionTargets(c,d){return d.modern?d.items.filter(i=>i.idx!==8||c.dateAnchor==='manual').map(i=>({...i,x:i.x/d.w,y:i.y/d.h,width:i.inkWidth/d.w,height:i.boxH/d.h})):[]}
 function dimensions(c,created=Date.now()){const [_,cols,rows]=layouts[c.layout];const [rw,rh]=c.ratio.split(':').map(Number);const cellW=900,cellH=Math.round(cellW*rh/rw);if(modernCaption(c))return modernDimensions(c,created,cols,rows,cellW,cellH);const w=cols*cellW+(cols-1)*c.gap+c.padding*2,caption=captionLayout(c,w,created);return {cols,rows,cellW,cellH,w,h:rows*cellH+(rows-1)*c.gap+c.padding*2+caption.foot,...caption}}
 function blobFromCanvas(canvas,type='image/png',quality=.92){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Image export failed')),type,quality));}
 async function image(blob){const url=URL.createObjectURL(blob);return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Unsupported or unreadable image'))};im.src=url})}
 function cover(ctx,img,x,y,w,h){const iw=img.videoWidth||img.naturalWidth||img.width,ih=img.videoHeight||img.naturalHeight||img.height;if(!iw||!ih)throw new Error('Image is not ready');const s=Math.max(w/iw,h/ih),sw=w/s,sh=h/s;ctx.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h)}
 async function normalize(file){if(!file||file.size>32*1024*1024)throw new Error('Use a readable image under 32 MiB.');const im=await image(file);const s=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);return blobFromCanvas(c,'image/jpeg',.94)}
 async function frameImage(file){if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw new Error('Select a PNG, JPEG or WebP frame under 12 MiB.');const im=await image(file);let s=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');for(let i=0;i<4;i++){c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const b=await blobFromCanvas(c);if(b.size<=12*1024*1024)return b;s*=.7}throw new Error('Frame could not be resized below 12 MiB.')}
 // Pixel implementation works in Safari versions without CanvasRenderingContext2D.filter.
 function applyFilter(ctx,x,y,w,h,name,strength=100){if(name==='Original'||strength===0)return;const mix=strength/100,channel=v=>Math.max(0,Math.min(255,v));const d=ctx.getImageData(x,y,w,h),a=d.data;for(let i=0;i<a.length;i+=4){let r=a[i],g=a[i+1],b=a[i+2],l=.299*r+.587*g+.114*b,sr=.393*r+.769*g+.189*b,sg=.349*r+.686*g+.168*b,sb=.272*r+.534*g+.131*b;switch(name){case 'Black & white':r=g=b=l;break;case 'Noir':r=g=b=(l-128)*1.4+128;break;case 'Sepia':r=sr;g=sg;b=sb;break;case 'Vintage':r=(r*.58+sr*.42-128)*.87+128;g=(g*.58+sg*.42-128)*.87+128;b=(b*.58+sb*.42-128)*.87+128;break;case 'Warm':r=r*1.07+6;g=g*1.02;b=b*.91;break;case 'Cool':r=r*.88;g=g*1.02;b=b*1.09+5;break;case 'Fade':r=(l+(r-l)*.75-128)*.78+133;g=(l+(g-l)*.75-128)*.78+133;b=(l+(b-l)*.75-128)*.78+133;break;case 'Vivid':r=(l+(r-l)*1.4-128)*1.12+128;g=(l+(g-l)*1.4-128)*1.12+128;b=(l+(b-l)*1.4-128)*1.12+128;break}if(mix===1){a[i]=r;a[i+1]=g;a[i+2]=b}else{a[i]=a[i]+(channel(r)-a[i])*mix;a[i+1]=a[i+1]+(channel(g)-a[i+1])*mix;a[i+2]=a[i+2]+(channel(b)-a[i+2])*mix;}}ctx.putImageData(d,x,y)}
 async function compose(c,shots,{preview=false,previewMax=1250,samplePhoto=null,created=Date.now(),onSlot=null,omitStickers=false,omitCaptions=false}={}){const d=dimensions(c,created),s=preview?Math.min(1,previewMax/Math.max(d.w,d.h)):1,cv=document.createElement('canvas');cv.width=Math.round(d.w*s);cv.height=Math.round(d.h*s);let ctx=cv.getContext('2d',{willReadFrequently:filterStrength(c)>0});const art=c.frameImage??(!Object.hasOwn(c,'frameImage')?c.overlay:null);drawFrame(ctx,c,cv.width,cv.height);const decoded=new Map(),decode=b=>{if(!decoded.has(b))decoded.set(b,image(b));return decoded.get(b)};if(art&&frameMode(c)==='image')cover(ctx,await decode(art),0,0,cv.width,cv.height);const cells=photoCells(c,d,s);for(const cell of cells)drawCellDecor(ctx,c,cell,s);for(let i=0;i<cells.length;i++){const cell=cells[i],{x,y,w,h}=cell,photo=shots[i]||(preview?samplePhoto:null);if(photo){const im=await decode(photo),background=shots[i]&&onSlot&&c.corner?ctx.getImageData(x,y,w,h):null;drawPhotoSlot(ctx,c,im,cell,i);if(shots[i]&&onSlot)onSlot(i,im,cell,background)}else{ctx.fillStyle='#85909a';if(c.corner){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(w,h)*c.corner/100);ctx.fill()}else ctx.fillRect(x,y,w,h);ctx.fillStyle='#e8eef7';ctx.font=Math.round(48*s)+'px sans-serif';ctx.textAlign='center';ctx.fillText(String(i+1),x+w/2,y+h/2)}}if(d.modern){if(!omitCaptions)drawModernCaptions(ctx,c,d,s)}else if(d.foot){ctx.fillStyle=c.ink;ctx.textAlign='center';ctx.textBaseline='middle';const family=fonts[c.font]||fonts[base.font],maxWidth=Math.max(1,d.textWidth*s);let y=cv.height-(c.padding+(d.foot+d.lineHeight)/2)*s;const line=(value,size,height)=>{ctx.font='600 '+Math.max(1,Math.round(size*s))+'px '+family;ctx.fillText(value,cv.width/2,y+height*s/2,maxWidth);y+=height*s};for(const value of d.captionLines)line(value,d.size,d.captionLineHeight);if(d.dateText){if(d.captionLines.length)y+=8*s;line(d.dateText,d.dateSize,d.dateLineHeight)}}if(!omitStickers&&c.stickers?.length){const layer=document.createElement('canvas');layer.width=cv.width;layer.height=cv.height;drawStickers(layer.getContext('2d'),c.stickers,cv.width,cv.height);ctx.drawImage(layer,0,0)}return cv}
 const toData=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
 async function fromData(v,limit=32*1024*1024){if(typeof v!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(v)||v.length>limit*1.4+100)throw new Error('Invalid backup image');const b=await (await fetch(v)).blob();if(b.size>limit)throw new Error('Backup image exceeds size limit');await image(b);return b}
 async function fromVideoData(v){const limit=24*1024*1024;if(typeof v!=='string'||!/^data:video\/(webm|mp4);base64,/i.test(v)||v.length>limit*1.4+100)throw new Error('Invalid backup video');const b=await (await fetch(v)).blob();if(!b.size||b.size>limit)throw new Error('Invalid backup clip size');const header=new Uint8Array(await b.slice(0,12).arrayBuffer());if(b.type==='video/webm'?!(header[0]===26&&header[1]===69&&header[2]===223&&header[3]===163):String.fromCharCode(...header.slice(4,8))!=='ftyp')throw new Error('Invalid backup clip signature');return b}
 async function encodeConfig(v){const c=config(v);return {...c,frameImage:c.frameImage?await toData(c.frameImage):null}}
 async function decodeConfig(v){const c=config(v);const art=Object.hasOwn(v??{},'frameImage')?v.frameImage:v?.overlay;if(art)c.frameImage=await fromData(art,12*1024*1024);return c}
 async function encodeMode(v){const p=BoothPolicy.normalize(v);return {captionColorPermissionVersion:1,allowed:p.allowed,limits:p.limits,flags:p.flags,defaults:{...await encodeConfig({...p.defaults,frameImage:null})},artworks:await Promise.all(p.artworks.map(async a=>({id:a.id,name:a.name,image:await toData(a.image)}))),defaultArtwork:p.defaultArtwork,defaultSource:p.defaultSource,defaultLayout:p.defaultLayout,defaultDuration:p.defaultDuration,mirror:p.mirror,cameraDefault:p.cameraDefault,stickerMax:p.stickerMax,stickerCustom:p.stickerCustom,stickerChoices:p.stickerChoices}}
 async function decodeMode(v){if(!v||typeof v!=='object'||!Array.isArray(v.artworks)||v.artworks.length>24||!v.defaults||typeof v.defaults!=='object')throw Error('Invalid Photobooth Mode configuration');const artworks=[],ids=new Set();for(const a of v.artworks){if(typeof a?.id!=='string'||!a.id||ids.has(a.id))throw Error('Invalid backup frame ID');ids.add(a.id);artworks.push({id:a.id,name:a.name,image:await fromData(a.image,12*1024*1024)})}return BoothPolicy.normalize({...v,captionColorPermissionVersion:1,defaults:config({...v.defaults,frameImage:null}),artworks,enabled:false,salt:'',hash:'',failed:0,until:0})}
 async function backup(){const [gallery,templates,settings]=await Promise.all([all('gallery'),all('templates'),all('settings')]);const mode=settings.find(x=>x.id==='photobooth-mode');const includeMode=mode&&typeof BoothPolicy!=='undefined';return {format:'booth-backup',version:includeMode?4:gallery.some(g=>g.mode==='video')?3:2,...(includeMode?{photoboothMode:await encodeMode(mode)}:{}),created:new Date().toISOString(),settings:prefs(settings.find(x=>x.id==='preferences')),templates:await Promise.all(templates.map(async t=>({id:t.id,name:t.name,...await encodeConfig(t)}))),gallery:await Promise.all(gallery.map(async g=>({...g,output:await toData(g.output),thumb:await toData(g.thumb),shots:await Promise.all(g.shots.map(toData)),...(g.mode==='video'?{mode:'video',duration:videoDuration(g.duration),clips:await Promise.all(g.clips.map(toData))}:{}),config:await encodeConfig(g.config)})))}}
 async function restore(file){if(file.size>300*1024*1024)throw new Error('Backup exceeds 300 MiB.');let p=JSON.parse(await file.text());if(p?.format!=='booth-backup'||![1,2,3,4].includes(p.version)||!Array.isArray(p.gallery)||!Array.isArray(p.templates)||p.gallery.length>1000||p.templates.length>1000)throw new Error('Unrecognized Booth backup');let mode=null;if(p.version===4){if(typeof BoothPolicy==='undefined')throw Error('Photobooth Mode support is unavailable');if((await all('settings')).find(x=>x.id==='photobooth-mode')?.enabled)throw Error('Disable Photobooth Mode before restoring its configuration');mode=await decodeMode(p.photoboothMode)}let templates=[],gallery=[];for(const t of p.templates){const c=await decodeConfig(t);templates.push({id:uid(),name:str(t.name)||'Restored template',...c})}for(const g of p.gallery){let c=await decodeConfig(g.config);if(!Array.isArray(g.shots)||g.shots.length!==layouts[c.layout][1]*layouts[c.layout][2])throw new Error('Backup photograph count mismatch');if(g.mode==='video'&&(![3,4].includes(p.version)||!clipDurations.includes(g.duration)||!Array.isArray(g.clips)||g.clips.length!==g.shots.length))throw new Error('Backup video clip count or duration is invalid');gallery.push({id:uid(),name:str(g.name)||'Restored session',created:Number.isFinite(g.created)?g.created:Date.now(),config:c,shots:await Promise.all(g.shots.map(v=>fromData(v))),output:await fromData(g.output),thumb:await fromData(g.thumb),...(g.mode==='video'?{mode:'video',duration:g.duration,clips:await Promise.all(g.clips.map(fromVideoData))}:{})})}const settings=prefs(p.settings);await tx(['gallery','templates','settings'],'readwrite',t=>{for(const g of gallery)t.objectStore('gallery').put(g);for(const v of templates)t.objectStore('templates').put(v);t.objectStore('settings').put({id:'preferences',...settings});if(mode)t.objectStore('settings').put(mode)});return {gallery:gallery.length,templates:templates.length,settings}}

 // Row-major reordering. Shared decorations stay on the composition, individual captions follow the media.
 function reorder(s,from,to){
  const c=s.config,n=layouts[c.layout][1]*layouts[c.layout][2];
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=n||to>=n||from===to||!s.shots?.[from]||!s.shots?.[to])return false;
  const swap=a=>{const result=[...a];[result[from],result[to]]=[result[to],result[from]];return result};
  if(s.mode==='video'&&(!s.clips?.[from]||!s.clips?.[to]))return false;
  s.shots=swap(s.shots);if(s.mode==='video')s.clips=swap(s.clips);c.crops=swap(normalizeCrops(c.crops));
  if(autoPlacement(c)==='each'){
   const auto={...c,captionPlacement:'auto'},before=captionTargets(auto,dimensions(auto,s.created)),texts=swap(Array.from({length:8},(_,i)=>captionText(c,i)));
   c.caption=texts[0];c.extraCaptions=texts.slice(1);c.captionFormats=swap(Array.from({length:8},(_,i)=>c.captionFormats?.[i]||{}));
   const positions=swap(Array.from({length:8},(_,i)=>c.captionPositions?.[i]||null)),after=captionTargets({...c,captionPlacement:'auto'},dimensions({...c,captionPlacement:'auto'},s.created));
   for(const [dest,src] of [[from,to],[to,from]]){const pos=positions[dest],a=before.find(x=>x.idx===src),b=after.find(x=>x.idx===dest);if(pos&&a&&b)positions[dest]=normalizeCaptionPosition({...pos,x:pos.x+b.x-a.x,y:pos.y+b.y-a.y})}
   c.captionPositions=positions;
  }
  return true
 }
 return {reorder,layouts,filters,base,clipDurations,videoDuration,cameraZoom,cameraCrop,cornerSteps,angleSteps,presets,activePresets,curated,frameModes,frameMode,normalizeSticker,normalizeStickers,stickerMetrics,drawStickers,drawFrame,borderSteps,spacingSteps,fonts,fontSizes,strengthSteps,filterStrength,filterCSS,editableConfig,cropMaxZoom,defaultCrop,normalizeCrop,normalizeCrops,cropChanged,cropGeometry,adjustCrop,photoCells,drawPhotoSlot,captionLimit,limitCaption,captionAnchors,dateAnchors,captionCount,captionText,captionFormat,captionInputLimit,autoPlacement,modernCaption,selectPreset,normalizeCaptionPosition,captionTargets,drawModernCaptions,themes,colorSchemes,defaults,dateFormats,validDateFormat,formatDate,formatDateTime,all,put,del,uid,config,prefs,dimensions,blobFromCanvas,image,cover,normalize,frameImage,compose,backup,restore};
})();

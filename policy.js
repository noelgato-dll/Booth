'use strict';
// Local guest workflow policy. Not an OS kiosk or authentication boundary.
const BoothPolicy=(()=>{
 const lists={source:['camera','video','import'],layout:Core.layouts.map((_,i)=>i),filter:Object.keys(Core.filters),frameMode:['color','gradient','preset','image'],preset:Object.keys(Core.activePresets),font:Object.keys(Core.fonts),duration:Core.clipDurations,export:['png','jpeg','gif','video','share']};
 const ranges={padding:Core.borderSteps,gap:Core.spacingSteps,corner:Core.cornerSteps,fontSize:Core.fontSizes,filterStrength:Core.strengthSteps,gradientAngle:Core.angleSteps,timer:[0,3,5,10],interval:Array.from({length:10},(_,i)=>i+1),zoom:Array.from({length:21},(_,i)=>1+i/10)};
 const flagLabels={frame:'Frame color',gradient:'Gradient colors',caption:'Caption text',date:'Session date',ink:'Caption color',placement:'Caption placement and rotation',datePlacement:'Date placement and rotation',individual:'Individual caption formatting',stickers:'Add and edit stickers',stickerMove:'Move, resize and rotate stickers',stickerDelete:'Remove stickers',crop:'Photo / clip cropping',reorder:'Photo / clip reordering',retake:'Retake or replace photos / clips',remove:'Remove captured slots',camera:'Switch cameras',mirror:'Mirror camera',manual:'Manual capture',auto:'Automatic capture',save:'Save session',view:'View previous sessions',delete:'Delete previous sessions'};
 const nearest=(a,v)=>a.reduce((x,y)=>Math.abs(y-v)<Math.abs(x-v)?y:x,a[0]);
 function normalize(v={}){
  const allowed={};for(const [k,a] of Object.entries(lists)){const selected=a.filter(x=>v.allowed?.[k]?.includes(x));allowed[k]=Array.isArray(v.allowed?.[k])&&(selected.length||k==='export'||k==='preset')?selected:[...a]}
  const limits={};for(const [k,a] of Object.entries(ranges)){const r=v.limits?.[k]||{},lo=nearest(a,Number(r.min??a[0])),hi=nearest(a,Number(r.max??a.at(-1)));const options=a.filter(x=>x>=Math.min(lo,hi)&&x<=Math.max(lo,hi));limits[k]={min:options[0],max:options.at(-1),value:nearest(options,Number(r.value??({timer:3,interval:3,zoom:1,filterStrength:100}[k]??Core.base[k])))}}
  const flags={};for(const k of Object.keys(flagLabels))flags[k]=typeof v.flags?.[k]==='boolean'?v.flags[k]:!['view','delete','ink'].includes(k);
  // R14.2 changes the previous implicit opt-in to an explicit caption-color permission.
  if(v.id==='photobooth-mode'&&v.captionColorPermissionVersion!==1)flags.ink=false;
  const defaults=Core.config(v.defaults||{});
  // Explicit artwork arrays supersede the legacy single fixed-image field.
  const raw=Array.isArray(v.artworks)?v.artworks:(defaults.frameImage?[{id:'legacy-artwork',name:'Existing frame',image:defaults.frameImage}]:[]);
  const artworks=[],ids=new Set();for(const a of raw){if(artworks.length>=24)break;if(!(a?.image instanceof Blob)||a.image.size>12*1024*1024||typeof a.id!=='string'||!a.id||ids.has(a.id))continue;ids.add(a.id);artworks.push({id:a.id,name:String(a.name||'Frame').slice(0,120),image:a.image})}
  const defaultArtwork=artworks.some(a=>a.id===v.defaultArtwork)?v.defaultArtwork:artworks[0]?.id||null;
  defaults.frameImage=artworks.find(a=>a.id===defaultArtwork)?.image||null;
  if(!artworks.length)allowed.frameMode=allowed.frameMode.filter(x=>x!=='image');
  if(!allowed.preset.length)allowed.frameMode=allowed.frameMode.filter(x=>x!=='preset');
  if(!allowed.frameMode.length)allowed.frameMode=['color'];
  const requested=v.defaults?.frameMode||defaults.frameMode;
  defaults.frameMode=allowed.frameMode.includes(requested)?requested:allowed.frameMode[0];
  if(allowed.preset.length&&!allowed.preset.includes(defaults.preset))defaults.preset=allowed.preset[0];
  if(!flags.manual&&!flags.auto)flags.manual=true;
  return {id:'photobooth-mode',captionColorPermissionVersion:1,enabled:v.enabled===true,salt:v.salt||'',hash:v.hash||'',failed:Number(v.failed)||0,until:Number(v.until)||0,allowed,limits,flags,defaults,artworks,defaultArtwork,defaultSource:allowed.source.includes(v.defaultSource)?v.defaultSource:'ask',defaultLayout:allowed.layout.includes(v.defaultLayout)?v.defaultLayout:'ask',defaultDuration:allowed.duration.includes(v.defaultDuration)?v.defaultDuration:(allowed.duration.includes(5)?5:allowed.duration[0]),mirror:v.mirror!==false,cameraDefault:v.cameraDefault==='rear'?'rear':'front',stickerMax:Math.max(0,Math.min(24,Number(v.stickerMax??12)||0)),stickerCustom:v.stickerCustom!==false,stickerChoices:String(v.stickerChoices??'❤️\n✨\n🎉\n😊').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,30).join('\n')};
 }
 const values=(p,k)=>ranges[k].filter(n=>n>=p.limits[k].min&&n<=p.limits[k].max);
 const fixed=(p,k)=>p.allowed[k].length===1?p.allowed[k][0]:p[k==='source'?'defaultSource':'defaultLayout'];
 const pick=(p,k,v)=>p.allowed[k].includes(v)?v:p.allowed[k][0];
 function enforce(p,c){if(!p.enabled)return c;const d=p.defaults,f=p.flags;
  for(const k of ['layout','filter','frameMode','font'])c[k]=pick(p,k,c[k]);
  if(p.allowed.preset.length)c.preset=pick(p,'preset',c.preset);
  if(c.frameMode==='image'){const a=p.artworks.find(a=>a.id===c.frameArtworkId)||p.artworks.find(a=>a.id===p.defaultArtwork)||p.artworks[0];if(a){c.frameArtworkId=a.id;c.frameImage=a.image}else{c.frameMode=p.allowed.frameMode.find(x=>x!=='image')||'color';c.frameImage=null}}else c.frameImage=null;
  for(const k of ['padding','gap','corner','fontSize','gradientAngle'])c[k]=nearest(values(p,k),c[k]);
  c.filterStrengths={...c.filterStrengths,[c.filter]:nearest(values(p,'filterStrength'),Core.filterStrength(c))};
  for(const [k,keys] of Object.entries({frame:['frame'],gradient:['gradientStart','gradientEnd'],caption:['caption','extraCaptions'],date:['date'],ink:['ink'],placement:['captionAnchor','captionFlip','captionPlacement','captionPositions'],datePlacement:['dateAnchor','dateFlip','datePosition'],individual:['individualCaptions']}))if(!f[k])for(const key of keys)c[key]=d[key];
  c.captionFormats=(c.captionFormats||[]).map(o=>({...o,font:pick(p,'font',o.font||c.font),fontSize:nearest(values(p,'fontSize'),o.fontSize||c.fontSize),ink:f.ink?(o.ink||c.ink):d.ink}));
  c.stickers=(c.stickers||[]).filter(x=>p.stickerCustom||p.stickerChoices.split('\n').includes(x.text)).slice(0,p.stickerMax);
  if(!f.crop)c.crops=Core.normalizeCrops([]);return c;
 }
 function initial(p,dateFormat){const c=Core.config({...p.defaults,dateFormat});c.frameArtworkId=p.defaultArtwork;for(const k of ['padding','gap','corner','fontSize','gradientAngle'])c[k]=p.limits[k].value;c.filterStrengths=Object.fromEntries(Object.keys(Core.filters).map(k=>[k,p.limits.filterStrength.value]));return enforce(p,c)}
 const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
 async function derive(pin,salt){if(!/^\d{4}$/.test(pin))throw Error('Enter exactly four digits.');const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:150000,hash:'SHA-256'},key,256)))}
 async function enable(p,pin){const salt=hex(crypto.getRandomValues(new Uint8Array(16)));return normalize({...p,enabled:true,salt,hash:await derive(pin,salt),failed:0,until:0})}
 async function verify(p,pin,now=Date.now()){if(now<p.until)return {ok:false,policy:p};const ok=!!p.salt&&!!p.hash&&await derive(pin,p.salt)===p.hash;if(ok)return {ok:true,policy:normalize({...p,enabled:false,salt:'',hash:'',failed:0,until:0})};const failed=p.failed+1;return {ok:false,policy:normalize({...p,failed:failed>=5?0:failed,until:failed>=5?now+30000:0})}}
 return {lists,ranges,flagLabels,normalize,values,fixed,pick,enforce,initial,enable,verify,nearest};
})();

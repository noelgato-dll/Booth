'use strict';
/* Dependency-free GIF89a encoder; local 256-color palette, fixed-width resettable LZW. */
const BoothGif=(()=>{
 const maxSide=480,videoFps=8,stillDelay=100;
 const abortError=()=>new DOMException('GIF export cancelled','AbortError');
 const check=signal=>{if(signal?.aborted)throw abortError()};
 const tick=()=>new Promise(r=>setTimeout(r,0));
 const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 function palette(){const bytes=new Uint8Array(768);for(let i=0;i<256;i++){bytes[3*i]=Math.round((i>>5)*255/7);bytes[3*i+1]=Math.round(((i>>2)&7)*255/7);bytes[3*i+2]=(i&3)*85}return bytes}
 function quantize(rgba,w,h){const result=new Uint8Array(w*h);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const p=i*4,a=rgba[p+3]/255,d=(bayer[(y&3)*4+(x&3)]-7.5)/16,q=(v,n)=>Math.max(0,Math.min(n,Math.round((v*a+255*(1-a))*n/255+d)));result[i]=(q(rgba[p],7)<<5)|(q(rgba[p+1],7)<<2)|q(rgba[p+2],3)}return result}
 function lzw(data){
  const result=[],dict=new Map();let bits=0,acc=0,next=258;
  const code=v=>{acc|=v<<bits;bits+=9;while(bits>=8){result.push(acc&255);acc>>>=8;bits-=8}};
  code(256);let prefix=data[0];for(let i=1;i<data.length;i++){const k=data[i],key=prefix*256+k,hit=dict.get(key);if(hit!==undefined){prefix=hit;continue}code(prefix);if(next<511)dict.set(key,next++);else{code(256);dict.clear();next=258}prefix=k}if(prefix!==undefined)code(prefix);code(257);if(bits)result.push(acc&255);return Uint8Array.from(result)
 }
 function writer(w,h){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>maxSide||h>maxSide)throw new Error('Invalid GIF dimensions');
  const chunks=[],put=(...x)=>chunks.push(Uint8Array.from(x)),word=n=>[n&255,(n>>8)&255],str=x=>Array.from(x,c=>c.charCodeAt(0));let frames=0,ended=false;
  put(...str('GIF89a'),...word(w),...word(h),0xf7,0,0);chunks.push(palette());put(0x21,0xff,11,...str('NETSCAPE2.0'),3,1,0,0,0);
  function add(rgba,delay){if(ended||rgba.length!==w*h*4||frames>=80)throw new Error('Invalid GIF frame');const compressed=lzw(quantize(rgba,w,h)),d=Math.min(65535,Math.max(1,Math.round(delay)));
   put(0x21,0xf9,4,4,...word(d),0,0,0x2c,0,0,0,0,...word(w),...word(h),0,8);
   for(let i=0;i<compressed.length;i+=255){const part=compressed.subarray(i,i+255);put(part.length);chunks.push(part)}put(0);frames++;
  }
  function finish(){if(ended||!frames)throw new Error('No GIF frames');ended=true;put(0x3b);return new Blob(chunks,{type:'image/gif'})}
  return {add,finish}
 }
 function singleConfig(c,i){
  const one=Core.config({...c,layout:0,crops:[c.crops?.[i]],caption:Core.captionCount(c)>1?Core.captionText(c,i):c.caption,extraCaptions:[],individualCaptions:false,captionFormats:[],captionPositions:[c.captionPositions?.[Core.captionCount(c)>1?i:0]]});
  if(Core.captionCount(c)>1)Object.assign(one,Core.captionFormat(c,i));return one
 }
 async function photos(s,{signal,progress=()=>{}}={}){
  if(!s.shots?.length||Array.from(s.shots).some(b=>!b))throw new Error('Fill all photo slots first.');
  const configs=s.shots.map((_,i)=>singleConfig(s.config,i)),sizes=configs.map(c=>Core.dimensions(c,s.created)),ratio=Math.min(1,maxSide/Math.max(...sizes.map(d=>Math.max(d.w,d.h)))),w=Math.max(1,Math.round(Math.max(...sizes.map(d=>d.w))*ratio)),h=Math.max(1,Math.round(Math.max(...sizes.map(d=>d.h))*ratio)),canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d'),gif=writer(w,h);
  for(let i=0;i<configs.length;i++){check(signal);const d=sizes[i],frame=await Core.compose(configs[i],[s.shots[i]],{created:s.created,preview:true,previewMax:Math.max(1,Math.round(ratio*Math.max(d.w,d.h)))});check(signal);ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(frame,Math.floor((w-frame.width)/2),Math.floor((h-frame.height)/2));gif.add(ctx.getImageData(0,0,w,h).data,stillDelay);frame.width=frame.height=1;progress((i+1)/configs.length);await tick()}
  check(signal);return gif.finish()
 }
 async function video(s,{signal,progress=()=>{}}={}){
  const ref=await BoothVideo.gifScene(s,{signal,maxSide});try{const cv=ref.canvas,ctx=cv.getContext('2d'),gif=writer(cv.width,cv.height),total=Core.videoDuration(s.duration)*videoFps;
   for(let i=0;i<total;i++){check(signal);await ref.seek(i/videoFps);check(signal);ref.draw();gif.add(ctx.getImageData(0,0,cv.width,cv.height).data,Math.round((i+1)*100/videoFps)-Math.round(i*100/videoFps));progress((i+1)/total);await tick()}check(signal);return gif.finish()
  }finally{ref.close()}
 }
 return {writer,photos,video,maxSide,videoFps,singleConfig}
})();

'use strict';
/* Local, silent, synchronized video strips. Browser codecs are feature-detected. */
const BoothVideo=(()=>{
 const fps=24,abortError=()=>new DOMException('Video operation cancelled','AbortError');
 function check(signal){if(signal?.aborted)throw abortError()}
 function available(){return typeof MediaRecorder!=='undefined'&&typeof HTMLCanvasElement!=='undefined'&&typeof HTMLCanvasElement.prototype.captureStream==='function'}
 function makeRecorder(stream,bitrate){if(!available())throw new Error('This browser cannot record video strips. Please try a browser with canvas video recording support.');const candidates=['video/mp4;codecs=avc1.42001f','video/mp4','video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'];for(const type of candidates){try{if(!MediaRecorder.isTypeSupported||MediaRecorder.isTypeSupported(type))return new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:bitrate})}catch{}}return new MediaRecorder(stream,{videoBitsPerSecond:bitrate})}
 function extension(blob){return blob.type.startsWith('video/mp4')?'mp4':'webm'}
 function canvas(w,h){const c=document.createElement('canvas');c.width=Math.max(2,Math.floor(w/2)*2);c.height=Math.max(2,Math.floor(h/2)*2);return c}
 async function recordCanvas(cv,seconds,draw,{signal,progress=()=>{},bitrate=2000000,onStart=()=>{}}={}){
  check(signal);if(!available())throw new Error('Video recording is not supported by this browser.');
  draw();const stream=cv.captureStream(fps);let recorder;try{recorder=makeRecorder(stream,bitrate)}catch(e){stream.getTracks().forEach(t=>t.stop());throw e}
  return new Promise((resolve,reject)=>{let raf=0,timer=0,watchdog=0,settled=false,started=0,last=0,chunks=[],error=null;
   const clear=()=>{cancelAnimationFrame(raf);clearTimeout(timer);clearTimeout(watchdog);signal?.removeEventListener('abort',abort);stream.getTracks().forEach(t=>t.stop())};
   const finish=(err,blob)=>{if(settled)return;settled=true;clear();err?reject(err):resolve(blob)};
   const stop=(err)=>{error=err||error;cancelAnimationFrame(raf);clearTimeout(timer);try{if(recorder.state!=='inactive'){recorder.stop();watchdog=setTimeout(()=>finish(error||new Error('Video recorder did not finish.')),5000)}else if(error)finish(error)}catch(e){finish(error||e)}};
   const abort=()=>stop(abortError());signal?.addEventListener('abort',abort,{once:true});
   recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
   recorder.onerror=e=>stop(e.error||new Error('Video recording failed'));
   recorder.onstop=()=>{const type=(recorder.mimeType||chunks[0]?.type||'').split(';')[0];if(error)return finish(error);if(!['video/webm','video/mp4'].includes(type)||!chunks.length)return finish(new Error('No supported video was recorded.'));finish(null,new Blob(chunks,{type}))};
   const tick=now=>{if(settled||error||recorder.state!=='recording')return;try{if(now-last>=1000/fps-1){draw();last=now;progress(Math.max(0,seconds-(now-started)/1000))}raf=requestAnimationFrame(tick)}catch(e){stop(e)}};
   try{check(signal);recorder.start();started=performance.now();last=started;onStart();progress(seconds);raf=requestAnimationFrame(tick);timer=setTimeout(()=>stop(),seconds*1000)}catch(e){stop(e);if(recorder.state==='inactive')finish(e)}
  })
 }
 async function capture(video,seconds,zoom,mirror,options={}){
  if(!video.videoWidth||!video.videoHeight)throw new Error('Camera is not ready.');const factor=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight)),cv=canvas(video.videoWidth*factor,video.videoHeight*factor),ctx=cv.getContext('2d'),crop=Core.cameraCrop(video.videoWidth,video.videoHeight,zoom);
  const draw=()=>{ctx.save();if(mirror){ctx.translate(cv.width,0);ctx.scale(-1,1)}ctx.drawImage(video,crop.x,crop.y,crop.w,crop.h,0,0,cv.width,cv.height);ctx.restore()};
  draw();const poster=await Core.blobFromCanvas(cv,'image/jpeg',.92);check(options.signal);const clip=await recordCanvas(cv,seconds,draw,options);return {poster,clip}
 }
 async function openClip(blob,signal){check(signal);const video=document.createElement('video'),url=URL.createObjectURL(blob);video.muted=true;video.playsInline=true;video.preload='auto';video.loop=false;const close=()=>{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url)};
  try{await new Promise((resolve,reject)=>{let timeout;const done=err=>{clearTimeout(timeout);video.removeEventListener('loadeddata',load);video.removeEventListener('error',fail);signal?.removeEventListener('abort',cancel);err?reject(err):resolve()};const load=()=>done(),fail=()=>done(new Error('A video clip cannot be decoded in this browser.')),cancel=()=>done(abortError());video.addEventListener('loadeddata',load,{once:true});video.addEventListener('error',fail,{once:true});signal?.addEventListener('abort',cancel,{once:true});timeout=setTimeout(()=>done(new Error('Video clip could not load.')),12000);video.src=url;video.load()});return {video,close}}catch(e){close();throw e}
 }
 async function scene(s,{signal,preview=false,maxSide=null}={}){
  check(signal);const cfg=Core.config(s.config),slots=[],base=await Core.compose(cfg,s.shots,{preview:true,previewMax:maxSide??(preview?900:1280),created:s.created,onSlot:(...args)=>slots.push(args),omitStickers:true,omitCaptions:true}),cv=canvas(base.width,base.height),ctx=cv.getContext('2d',{willReadFrequently:Core.filterStrength(cfg)>0}),stickerLayer=canvas(base.width,base.height),resources=[],scratch=slots.map(()=>cfg.corner?document.createElement('canvas'):null);
  try{for(const clip of s.clips){check(signal);resources.push(await openClip(clip,signal))}check(signal);const annotationContext=stickerLayer.getContext('2d'),dimensions=Core.dimensions(cfg,s.created);Core.drawModernCaptions(annotationContext,cfg,dimensions,Math.max(base.width,base.height)/Math.max(dimensions.w,dimensions.h));Core.drawStickers(annotationContext,cfg.stickers,base.width,base.height);
   const draw=()=>{ctx.drawImage(base,0,0);for(const [i,,cell,background] of slots){const v=resources[i]?.video;if(v?.readyState>=2){if(background)ctx.putImageData(background,cell.x,cell.y);Core.drawPhotoSlot(ctx,cfg,v,cell,i,scratch[i])}}ctx.drawImage(stickerLayer,0,0)};
   const play=async()=>{check(signal);for(const {video} of resources)video.currentTime=0;await Promise.all(resources.map(({video})=>video.play()));check(signal)};
   const seek=async time=>{check(signal);await Promise.all(resources.map(({video})=>seekVideo(video,time,signal)));check(signal)};
   return {canvas:cv,draw,play,seek,close:()=>resources.forEach(r=>r.close())}
  }catch(e){resources.forEach(r=>r.close());throw e}
 }
 function seekVideo(video,time,signal){
  check(signal);video.pause();const t=Math.max(0,Math.min(time,Number.isFinite(video.duration)?Math.max(0,video.duration-.05):time));
  if(Math.abs(video.currentTime-t)<.002&&video.readyState>=2)return Promise.resolve();
  return new Promise((resolve,reject)=>{let timer;const done=err=>{clearTimeout(timer);video.removeEventListener('seeked',ok);video.removeEventListener('error',fail);signal?.removeEventListener('abort',cancel);err?reject(err):resolve()};const ok=()=>done(),fail=()=>done(new Error('Clip cannot be decoded for GIF export.')),cancel=()=>done(abortError());video.addEventListener('seeked',ok);video.addEventListener('error',fail);signal?.addEventListener('abort',cancel,{once:true});timer=setTimeout(()=>done(new Error('This browser cannot seek the recorded clip for GIF export.')),8000);try{video.currentTime=t}catch(e){done(e)}})
 }
 async function exportStrip(s,options={}){const sceneRef=await scene(s,options);try{await sceneRef.play();check(options.signal);return await recordCanvas(sceneRef.canvas,Core.videoDuration(s.duration),sceneRef.draw,{...options,bitrate:3000000})}finally{sceneRef.close()}}
 async function preview(s,area,signal,onError=()=>{}){const ref=await scene(s,{signal,preview:true});let raf=0,closed=false,timer=0,last=0;const close=()=>{if(closed)return;closed=true;clearInterval(timer);cancelAnimationFrame(raf);signal?.removeEventListener('abort',close);ref.close()};try{check(signal);await ref.play();check(signal);area.replaceChildren(ref.canvas);ref.canvas.setAttribute('aria-label','Synchronized video strip preview');signal?.addEventListener('abort',close,{once:true});const tick=now=>{if(closed)return;try{if(now-last>=1000/fps-1){ref.draw();last=now}raf=requestAnimationFrame(tick)}catch(e){close();onError(e)}};raf=requestAnimationFrame(tick);timer=setInterval(()=>ref.play().catch(e=>{close();if(e.name!=='AbortError')onError(e)}),Core.videoDuration(s.duration)*1000);return close}catch(e){close();throw e}}
 return {available,extension,capture,exportStrip,preview,gifScene:scene};
})();

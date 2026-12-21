'use strict';
(() => {
  const release='booth-v1.0.0-stable-hf01', iterations=220000;
  const dbName='noelgato-booth-activation', keyId=release;
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const utf8=new TextEncoder();
  const byId=id=>document.getElementById(id);
  let busy=false, started=false;
  // Cancel browser magnification, not single-finger scrolling or local pointer events.
  for(const name of ['gesturestart','gesturechange','gestureend'])
    document.addEventListener(name,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
  function openDB(){
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open(dbName,1);
      r.onupgradeneeded=()=>r.result.createObjectStore('keys');
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
      r.onblocked=()=>reject(new Error('Activation storage is blocked.'));
    });
  }
  async function keyStore(mode,key){
    const db=await openDB();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('keys',mode), store=tx.objectStore('keys');
      const req=mode==='readonly'?store.get(keyId):store.put(key,keyId);
      tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
    })}finally{db.close()}
  }
  function validate(p){
    if(!p||p.schema!==1||p.release!==release||p.kdf!=='PBKDF2-SHA256'||p.iterations!==iterations||p.cipher!=='AES-256-GCM')throw Error('Unsupported release package.');
    for(const s of [p.salt,p.iv,p.ciphertext])if(typeof s!=='string'||!s.length)throw Error('Invalid release package.');
    const salt=bytes(p.salt),iv=bytes(p.iv),ciphertext=bytes(p.ciphertext);
    if(salt.length!==16||iv.length!==12||ciphertext.length<=16||ciphertext.length>5000000)throw Error('Invalid release package.');
    return {salt,iv,ciphertext};
  }
  async function derive(password,salt){
    const material=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},material,{name:'AES-GCM',length:256},false,['decrypt']);
  }
  async function decrypt(key,p){
    if(!key||key.extractable||key.algorithm?.name!=='AES-GCM'||key.algorithm.length!==256||!key.usages.includes('decrypt'))throw Error('Invalid key.');
    return crypto.subtle.decrypt({name:'AES-GCM',iv:p.iv,additionalData:utf8.encode(release),tagLength:128},key,p.ciphertext);
  }
  function message(s){byId('activationError').textContent=s}
  function panel(){
    byId('toolbar').innerHTML='<div class="context">ACTIVATION</div>';
    byId('content').innerHTML='<div class="panel activation-panel"><div class="activation-symbol"><svg aria-hidden="true" viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></div><h2>Activate BOOTH</h2><p class="muted">Enter the release password to unlock v1.0.0 Stable HF01 on this browser.</p><form id="activationForm"><label class="field" for="activationPassword">Activation password<input id="activationPassword" type="password" maxlength="128" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="activationError" required disabled></label><p id="activationError" class="error" role="alert"></p><button id="activateRelease" type="submit" class="primary" disabled>Activate BOOTH</button></form></div>';
  }
  function start(plain){
    if(started)return Promise.resolve();started=true;
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script'),u=URL.createObjectURL(new Blob([plain],{type:'text/javascript'}));
      script.src=u;script.onload=()=>{URL.revokeObjectURL(u);script.remove();resolve()};
      script.onerror=()=>{URL.revokeObjectURL(u);script.remove();reject(Error('Application could not start. Reload BOOTH.'))};
      document.head.append(script);
    });
  }
  window.BoothOfflineReady=(async()=>{
    if(!('serviceWorker' in navigator)||!window.isSecureContext)return false;
    try{await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;return true}catch{return false}
  })();
  panel();
  byId('connection').textContent='LOCAL ONLY · Preparing offline files';
  window.BoothOfflineReady.then(ready=>{if(!started)byId('connection').textContent=(navigator.onLine?'LOCAL ONLY':'OFFLINE')+' · '+(ready?'Offline ready':'Offline installation unavailable')});
  async function boot(){
    if(!window.isSecureContext||!crypto.subtle){message('Use HTTPS or localhost to activate BOOTH.');return}
    let p;
    try{const r=await fetch('./app-hf01.enc.json');if(!r.ok)throw Error();p=validate(await r.json())}
    catch{message('Release files could not be loaded. Check the connection and reload.');return}
    let stored,plain;
    try{stored=await keyStore('readonly');if(stored)plain=await decrypt(stored,p)}catch{}
    if(plain){try{await start(plain)}catch(e){message(e.message)}return}
    const input=byId('activationPassword'),button=byId('activateRelease');
    input.disabled=false;button.disabled=false;
    byId('activationForm').addEventListener('submit',async e=>{
      e.preventDefault();if(busy||started)return;busy=true;input.disabled=true;button.disabled=true;message('');
      try{
        const key=await derive(input.value,p.salt);
        let plain;try{plain=await decrypt(key,p)}catch{message('Incorrect password or damaged release files.');return}
        try{await keyStore('readwrite',key)}catch{ /* Private/unsupported storage: prompt on next load. */ }
        await start(plain);
      }catch(e){message(started?'Application could not start. Reload BOOTH.':'Activation unavailable. Reload BOOTH and try again.')}
      finally{input.value='';busy=false;if(!started){input.disabled=false;button.disabled=false;input.focus()}}
    });
  }
  boot();
})();

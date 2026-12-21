'use strict';
// Offline release gate only. Browser storage and client code are user-controlled.
const BoothActivation=(()=>{
 const RELEASE='booth-v1.0.0-stable',ID='release-activation',SALT='34a031c77b34c921d4184967ac28e44e',EXPECTED='1b6f6e9cd442a6a5fe9722539d0c540d2dbe0fdceeea24a980087acc04b30d16',ITERATIONS=210000;
 const encode=new TextEncoder();
 const bytes=hex=>Uint8Array.from(hex.match(/.{2}/g),x=>parseInt(x,16));
 const hex=raw=>Array.from(new Uint8Array(raw),b=>b.toString(16).padStart(2,'0')).join('');
 function remembered(records){const a=records.find(x=>x.id===ID);return a?.release===RELEASE&&a?.verifier===EXPECTED}
 async function verify(password){if(typeof password!=='string'||!/^[A-Za-z0-9]{16}$/.test(password))return false;if(!globalThis.crypto?.subtle)throw Error('Activation requires HTTPS or localhost.');const key=await crypto.subtle.importKey('raw',encode.encode(password),'PBKDF2',false,['deriveBits']);const actual=hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes(SALT),iterations:ITERATIONS,hash:'SHA-256'},key,256));let diff=0;for(let i=0;i<EXPECTED.length;i++)diff|=actual.charCodeAt(i)^EXPECTED.charCodeAt(i);return diff===0}
 async function activate(password){if(!await verify(password))return false;await Core.put('settings',{id:ID,release:RELEASE,verifier:EXPECTED});return true}
 return {remembered,verify,activate};
})();

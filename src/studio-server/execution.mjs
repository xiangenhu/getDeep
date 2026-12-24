import {createHash,randomUUID} from 'node:crypto';
import directModule from './profile-ai/vendor/sko-genai/direct-execution.cjs';
import {guestVisionParts} from './vision.mjs';
const fail=(status,message)=>Object.assign(Error(message),{status});
export function guestCreditFailure(status,code,remaining){
  if(status===429&&code==='guest_token_limit'){
    const e=Object.assign(fail(429,'Studio guest token allowance is insufficient. Shorten the request or sign in and configure personal AI in Profile & AI.'),{code,retryable:false});
    if(Number.isSafeInteger(remaining)&&remaining>=0&&remaining<=200000)e.remaining=remaining;
    return e;
  }
  if(status===402&&code==='guest_credit_exhausted')return Object.assign(fail(402,'Guest AI has insufficient credit. Sign in and configure personal AI in Profile & AI.'),{code,retryable:false});
  return null;
}
const hash=value=>createHash('sha256').update(value).digest('hex');
const formats={mp3:{extension:'mp3',contentType:'audio/mpeg'},wav:{extension:'wav',contentType:'audio/wav'},opus:{extension:'ogg',contentType:'audio/ogg'},flac:{extension:'flac',contentType:'audio/flac'},aac:{extension:'aac',contentType:'audio/aac'}};
function guestCookie(req){return String(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>/^(?:__Host-)?subtext-studio-guest=/.test(v))?.split('=')[1];}
/** All adapters use an owner-retained snapshot or the central guest policy; no local keys. */
export function createExecution({bridge,request,transport=directModule.createProviderFetch}={}){
 async function binding(capability){bridge.originCheck(request);const user=await bridge.user(request);if(user){const retained=await bridge.profile.runtime(user.subject,capability);if(!retained)throw fail(409,'Choose and save a personal '+capability+' model in Profile & AI.');return{user,retained,scope:'personal:'+hash(user.subject+':'+JSON.stringify([retained.connection.id,retained.connection.model,retained.revision,retained.connection.settings]))};}
  if(bridge.local(request))throw fail(401,'Your central session expired or was revoked. Sign in again.');
  const guestId=guestCookie(request);if(!/^[A-Za-z0-9_-]{16,128}$/.test(guestId||''))throw fail(409,'Initialize Studio guest AI in this browser or sign in.');
  const status=await bridge.call('/services/guest/status',{guestId,capability});if(status.available!==true)throw guestCreditFailure(status.reason==='guest_token_limit'?429:402,status.reason,status.allowance?.remaining)||fail(503,'Studio guest '+capability+' AI is unavailable.');
  return{guestId,status,scope:'guest:'+hash(guestId+':'+capability+':'+status.model)};
 }
 async function text(system,content){const b=await binding('text'),hasImage=Array.isArray(content)&&content.some(part=>part.type==='image');
  if(b.guestId){if(hasImage&&b.status.imageUnderstanding?.available!==true)throw Object.assign(fail(409,'Guest image understanding is unavailable for the configured central model. Sign in and choose a personal vision-capable text model.'),{code:b.status.imageUnderstanding?.reason||'guest_vision_accounting_unsupported'});
    const userContent=hasImage?await guestVisionParts(content):typeof content==='string'?content:content.map(p=>p.text||'').join('\n');const result=await bridge.call('/services/guest/execute',{guestId:b.guestId,capability:'text',messages:[{role:'system',content:system},{role:'user',content:userContent}],maxTokens:Math.min(8192,b.status.maxTokens||8192),requestId:randomUUID()});if(result.truncated||typeof result.content!=='string')throw fail(502,'Guest text was incomplete. No automatic retry was attempted.');return result.content;}
  if(b.retained.execution==='proxy'){if(hasImage)throw Object.assign(fail(409,'The selected hosted text connection has no approved image-aware accounting route. Choose a personal vision-capable connection.'),{code:'hosted_vision_accounting_unsupported'});const input=typeof content==='string'?content:content.map(part=>part.text||'').join('\n');const result=await b.retained.proxyComplete({messages:[{role:'system',content:system},{role:'user',content:input}],maxTokens:Math.min(8192,b.retained.connection.maxTokens||8192)});if(result.truncated||typeof result.content!=='string'||!result.content.trim())throw fail(502,'Hosted text was incomplete. No automatic retry was attempted.');return result.content;}
  const p=b.retained.connection,anthropic=p.provider==='anthropic',azure=p.provider==='azure';
  if(azure&&!p.apiVersion)throw fail(409,'Configure an Azure API version in Profile & AI.');
  const messages=[{role:'user',content:anthropic?content:typeof content==='string'?content:content.map(part=>part.type==='image'?{type:'image_url',image_url:{url:'data:'+part.source.media_type+';base64,'+part.source.data}}:{type:'text',text:part.text})}];
  const maxTokens=Math.min(21333,p.maxTokens||8192),endpoint=p.endpoint.replace(/\/$/,'');
  const url=azure?endpoint+'/openai/deployments/'+encodeURIComponent(p.model)+'/chat/completions?api-version='+encodeURIComponent(p.apiVersion):endpoint+(anthropic?'/messages':'/chat/completions');
  const body=anthropic?{model:p.model,max_tokens:maxTokens,system,messages}:{model:p.model,messages:[{role:'system',content:system},...messages],[p.provider==='openai'?'max_completion_tokens':'max_tokens']:maxTokens};
  let response;try{response=await transport(p.endpoint)(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(120000),headers:{'Content-Type':'application/json',...(anthropic?{'x-api-key':p.apiKey,'anthropic-version':'2023-06-01'}:azure?{'api-key':p.apiKey}:{Authorization:'Bearer '+p.apiKey})},body:JSON.stringify(body)});}catch{throw fail(502,'The selected text model could not be confirmed. No automatic retry was attempted.');}
  if(!response.ok)throw await directModule.providerCreditFailure(response)||fail(response.status===429?429:502,'The selected text model rejected this request. Check vision support, model access and balance. No automatic fallback was attempted.');
  const value=await response.json(),result=anthropic?(value.content||[]).filter(v=>v.type==='text').map(v=>v.text).join(''):value.choices?.[0]?.message?.content;
  if(value.stop_reason==='max_tokens'||value.choices?.[0]?.finish_reason==='length'||typeof result!=='string'||!result.trim())throw fail(502,'The selected text model returned incomplete output. No automatic retry was attempted.');return result;
 }
 async function speech(input,voice,instructions){if(typeof input!=='string'||!input.trim()||input.length>4096)throw fail(400,'Provide speech input between 1 and 4096 characters.');const b=await binding('speech');
  if(b.guestId){const result=await bridge.call('/services/guest/execute',{guestId:b.guestId,capability:'speech',input:{input},requestId:randomUUID()}),format=formats[result.output?.format],raw=result.output?.audio;if(!format||typeof raw!=='string'||!raw.length||raw.length>45e6||!/^[A-Za-z0-9+/]*={0,2}$/.test(raw))throw fail(502,'Studio guest speech returned invalid or unsupported audio.');const buffer=Buffer.from(raw,'base64');if(!buffer.length||buffer.length>32*1024*1024)throw fail(502,'Studio guest speech exceeded the audio limit.');return{buffer,...format};}
  const p=b.retained.connection,settings=p.settings||{},format=formats[settings.format||'mp3'];
  if(p.provider!=='openai'||new URL(p.endpoint).href.replace(/\/$/,'')!=='https://api.openai.com/v1'||!format)throw fail(409,'Select a personal OpenAI speech connection with a browser-supported audio format in Profile & AI.');
  let response;try{response=await transport(p.endpoint)('https://api.openai.com/v1/audio/speech',{method:'POST',redirect:'error',signal:AbortSignal.timeout(120000),headers:{Authorization:'Bearer '+p.apiKey,'Content-Type':'application/json'},body:JSON.stringify({model:p.model,input,voice:settings.voice||voice||'alloy',instructions,response_format:settings.format||'mp3',...(settings.speed?{speed:settings.speed}:{})})});}catch{throw fail(502,'The selected speech request could not be confirmed. No automatic retry was attempted.');}
  if(!response.ok)throw await directModule.providerCreditFailure(response)||fail(response.status===429?429:502,'The selected speech model rejected this request. No automatic fallback was attempted.');const parts=[];let bytes=0;for await(const part of response.body){bytes+=part.length;if(bytes>32*1024*1024)throw fail(502,'Speech output exceeded the audio limit.');parts.push(Buffer.from(part));}if(!bytes)throw fail(502,'The speech provider returned no audio.');return{buffer:Buffer.concat(parts),...format};
 }
 return{text,speech,scope:async(capability='text')=>(await binding(capability)).scope};
}

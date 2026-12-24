import {createHash,createCipheriv,createDecipheriv,randomBytes,randomUUID} from 'node:crypto';
import runtimeModule from './profile-ai/index.cjs';
import sdkModule from './profile-ai/vendor/sko-genai/index.cjs';
import {GcsStore,Conflict} from './storage.mjs';
import {guestCreditFailure} from './execution.mjs';

const gateway='https://oauth.skoonline.org';
const hash=value=>createHash('sha256').update(value).digest('hex');
const random=()=>randomBytes(32).toString('base64url');
const fail=(status,message)=>Object.assign(Error(message),{status});
const cookies=req=>Object.fromEntries(String(req.headers.cookie||'').split(';').map(part=>{const i=part.indexOf('=');return i<0?['','']:[part.slice(0,i).trim(),part.slice(i+1).trim()];}));
export const studioConfigured=(env=process.env)=>Boolean(env.PROXY_CLIENT_ID&&env.PROXY_CLIENT_SECRET);

/** Independent personal account authority never inherits a demo or research role. */
export function createStudio({env=process.env,privateStore,fetchImpl=fetch,now=Date.now}={}){
 const configured=studioConfigured(env),secure=env.NODE_ENV==='production';
 const origin=new URL(env.APP_URL||'https://subtext.xiangenhu.info').origin,callback=env.OAUTH_CALLBACK_URL||origin+'/auth/callback';
 if(new URL(callback).origin!==origin)throw fail(503,'The registered callback must belong to this application.');
 const cookieName=(secure?'__Host-':'')+'subtext-studio-session',flowName=(secure?'__Host-':'')+'subtext-studio-flow';
 const key=createHash('sha256').update('subtext:studio:v1:'+env.PROXY_CLIENT_ID+':'+env.PROXY_CLIENT_SECRET).digest();
 const cache=new Map();
 const storage=()=>{if(!configured)throw fail(503,'The registered Studio client is not configured.');if(!privateStore){if(!env.GCS_BUCKET_NAME)throw fail(503,'Private Studio storage is not configured.');privateStore=new GcsStore(env.GCS_BUCKET_NAME,'subtext/studio-private/v1');}return privateStore;};
 const objectName=(kind,id)=>kind+'/'+hash(env.PROXY_CLIENT_ID+':'+id);
 const get=async name=>{const record=await storage().load(name);return record.generation==='0'?null:record;};
 const put=async(name,value,generation)=>{try{return await storage().save(name,value,String(generation));}catch(error){if(error instanceof Conflict)throw Object.assign(error,{code:412});throw error;}};
 function cookie(res,name,value,seconds){const old=res.getHeader('Set-Cookie');res.setHeader('Set-Cookie',[...(old===undefined?[]:Array.isArray(old)?old:[old]),`${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure?'; Secure':''}`]);}
 function seal(value,purpose){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.from(env.PROXY_CLIENT_ID+':'+purpose));const body=Buffer.concat([c.update(JSON.stringify(value)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),body]).toString('base64url');}
 function open(value,purpose){const raw=Buffer.from(value,'base64url'),d=createDecipheriv('aes-256-gcm',key,raw.subarray(0,12));d.setAAD(Buffer.from(env.PROXY_CLIENT_ID+':'+purpose));d.setAuthTag(raw.subarray(12,28));return JSON.parse(Buffer.concat([d.update(raw.subarray(28)),d.final()]).toString());}
 async function call(path,body){if(!configured)throw fail(503,'The registered Studio client is not configured.');let r;try{r=await fetchImpl(gateway+'/genai'+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(path==='/services/guest/execute'?120000:15000),headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(env.PROXY_CLIENT_ID+':'+env.PROXY_CLIENT_SECRET).toString('base64')},body:JSON.stringify(body)});}catch{throw fail(503,'The Studio service is unavailable. No automatic retry was attempted.');}if(!r.ok){if(path.startsWith('/services/guest/')){const data=await r.json().catch(()=>null),refusal=guestCreditFailure(r.status,data?.code,data?.remaining);if(refusal)throw refusal;}throw Object.assign(fail(r.status===429?429:503,'The Studio service rejected this request.'),{upstreamStatus:r.status});}return r.json();}
 function local(req){try{const raw=cookies(req)[cookieName];if(!raw)return null;const a=open(raw,'session');if(a.expiresAt<=now()||a.audience!==env.PROXY_CLIENT_ID||a.issuer!==gateway)return null;return{...a,binding:hash(raw)};}catch{return null;}}
 async function user(req,{ending=false}={}){const a=local(req);if(!a)return null;const id=hash(a.handle);if(!ending&&(cache.get(id)||0)<=now()){let value;try{value=await call('/services/oauth/introspect',{studio_session:a.handle});}catch(error){if([401,403,404].includes(error.upstreamStatus))return null;throw error;}if(value.active!==true||value.iss!==gateway||value.aud!==env.PROXY_CLIENT_ID||value.sub!==a.subject||!Number.isFinite(value.exp)||value.exp*1000<=now())return null;if(cache.size>=256)cache.delete(cache.keys().next().value);cache.set(id,Math.min(now()+60000,a.expiresAt,value.exp*1000));}return a;}
 const originCheck=req=>{if(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')throw fail(403,'Submit changes from this application.');};
 async function begin(res,flow){const binding=random();await put(objectName('transactions',flow.state),{cipher:seal(flow,'flow:'+flow.state),binding:hash(binding),expiresAt:now()+600000,used:false},'0');cookie(res,flowName,binding,600);}
 async function consume(req,res,url){const state=url.searchParams.get('state');if(!/^[A-Za-z0-9_-]{43}$/.test(state||''))throw fail(400,'Start sign-in again.');const record=await get(objectName('transactions',state)),binding=cookies(req)[flowName];if(!record||record.value.used||record.value.expiresAt<=now()||!binding||record.value.binding!==hash(binding))throw fail(400,'Sign-in state expired or belongs to another browser.');await put(objectName('transactions',state),{...record.value,used:true},record.generation);cookie(res,flowName,'',0);return open(record.value.cipher,'flow:'+state);}
 const requestFor=(req,url,a)=>({user:{subject:a.subject,email:a.email},query:Object.fromEntries(url.searchParams),get:name=>req.headers[name.toLowerCase()],appSession:{key:a.binding,record:{central:{handle:a.handle}}}});
 const responseFor=res=>{const wrapped={redirect:(status,target)=>{res.writeHead(status,{Location:target});res.end();},status:code=>{res.statusCode=code;return wrapped;},setHeader:(name,value)=>res.setHeader(name,value),send:value=>res.end(value)};return wrapped;};
 const profile=runtimeModule.makeProfileAI({env:{...env,OAUTH_BASE_URL:gateway,APP_URL:origin,OAUTH_CALLBACK_URL:callback},client:configured?new sdkModule.GenAIClient({origin:gateway,clientId:env.PROXY_CLIENT_ID,clientSecret:env.PROXY_CLIENT_SECRET,fetchImpl}):undefined,store:{get,put},sessions:{begin:async(_req,res,flow)=>begin(res.native,flow),load:async request=>request.user}});
 const redirect=(res,target)=>{res.writeHead(303,{Location:target,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end();};
 async function handle(req,res,url,readBody,send){
  if(!configured)return false;
  const path=url.pathname;
  if(['/signin','/register','/verify','/forgot','/reset','/account'].includes(path)){if(req.method==='GET')redirect(res,'/auth/studio?method=email');else send(res,409,{error:'Use the shared Studio account page.',signInUrl:'/auth/studio?method=email'});return true;}
  if(path==='/auth/studio'&&req.method==='GET'){
   const state=random(),verifier=random(),automatic=url.searchParams.get('automatic')==='1';await begin(res,{mode:'login',state,verifier,automatic,allowWechat:!automatic&&url.searchParams.get('method')==='email'});
   const result=await call('/services/oauth/start',{redirect_uri:callback,state,code_challenge:hashChallenge(verifier),code_challenge_method:'S256',...(automatic?{prompt:'none'}:{}),...(url.searchParams.get('method')==='email'?{accepts_wechat_subject:!automatic,login_method:'email'}:{})});
   const target=new URL(result.url);if(target.origin!==gateway)throw fail(502,'The Studio sign-in address is invalid.');redirect(res,target.href);return true;
  }
  if(path===new URL(callback).pathname&&req.method==='GET'){
   try{const flow=await consume(req,res,url);if(flow.mode==='genai'){const a=await user(req);if(!a)throw fail(401,'Sign in again.');const wrapper=responseFor(res);wrapper.native=res;await profile.complete(requestFor(req,url,a),wrapper,flow);return true;}
    if(url.searchParams.has('error')){redirect(res,flow.automatic&&url.searchParams.get('error')==='login_required'?'/?login=anonymous':'/?signInError=1');return true;}
    const code=url.searchParams.get('code');if(!code||code.length>1024)throw fail(400,'Invalid sign-in code.');const token=await call('/services/oauth/token',{code,redirect_uri:callback,code_verifier:flow.verifier}),u=token.user;
    const wxKey = studioWechatKey(u);
   if (wxKey) u.email = wxKey;
   if((wxKey ? !flow.allowWechat : u?.emailVerified!==true)||typeof u.sub!=='string'||typeof u.email!=='string'||!/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(u.email)||!/^[A-Za-z0-9_-]{43}$/.test(token.studio_session||'')||!(token.studio_expires_in>0))throw fail(401,'A verified Studio account is required.');
    const seconds=Math.min(token.studio_expires_in,28800);cookie(res,cookieName,seal({subject:u.sub,email:u.email.toLowerCase(),name:typeof u.name==='string'?u.name:u.email,provider:u.provider||'studio',handle:token.studio_session,audience:env.PROXY_CLIENT_ID,issuer:gateway,expiresAt:now()+seconds*1000},'session'),seconds);redirect(res,'/');
   }catch{redirect(res,'/?signInError=1');}return true;
  }
  if(!path.startsWith('/api/studio/'))return false;
  res.setHeader('Cache-Control','no-store');
  if(path==='/api/studio/config'&&req.method==='GET'){send(res,200,{clientId:env.PROXY_CLIENT_ID,configured:true,gatewayOrigin:gateway,capabilities:['text','speech'],vision:'text-model-requires-image-understanding'});return true;}
  if(path==='/api/studio/guest/status'&&req.method==='POST'){originCheck(req);const b=await readBody(req);if(!/^[A-Za-z0-9_-]{16,128}$/.test(b.guestId||''))throw fail(400,'Initialize the Studio guest browser identifier.');if(!['text','speech'].includes(b.capability||'text'))throw fail(400,'Choose text or speech.');const status=await call('/services/guest/status',{guestId:b.guestId,capability:b.capability||'text'});cookie(res,(secure?'__Host-':'')+'subtext-studio-guest',b.guestId,31536000);send(res,200,status);return true;}
  const ending=path==='/api/studio/logout'||path==='/api/studio/logout/studio',a=await user(req,{ending});
  if(ending&&req.method==='POST'){originCheck(req);cookie(res,cookieName,'',0);cookie(res,flowName,'',0);let confirmed=true;if(a){cache.delete(hash(a.handle));try{const r=await call('/services/oauth/revoke',{studio_session:a.handle,scope:path.endsWith('/studio')?'studio':'application'});confirmed=r.ok===true;}catch{confirmed=false;}}send(res,confirmed?200:503,{ok:confirmed,localSignedOut:true});return true;}
  if(path==='/api/studio/session'&&req.method==='GET'){send(res,200,{configured:true,user:a?{email:a.email,name:a.name,provider:a.provider}:null});return true;}
  if(!a)throw fail(401,'Sign in through the Studio account first.');
  if(!['GET','HEAD'].includes(req.method))originCheck(req);
  const owner=a.subject;
  if(path==='/api/studio/activity'&&req.method==='POST'){
   if(env.USE_SYSTEM_LRS==='false'){send(res,403,{reported:false,paused:true});return true;}
   const {event,hint}=await readBody(req);
   const {name,email}=a;
   send(res,200,await call('/services/activity/subtext/browser',{event,hint,profile:{name,email}}));
   return true;
  }
  if(path==='/api/studio/account'&&req.method==='GET'){send(res,200,{configured:true,connected:true,message:a.email,details:['Verified central account']});return true;}
  if(path==='/api/studio/genai/settings'&&req.method==='GET'){send(res,200,await profile.settings(owner));return true;}
  if(path==='/api/studio/genai/connect'&&req.method==='POST'){const wrapper=responseFor(res);wrapper.native=res;send(res,200,await profile.begin(requestFor(req,url,a),wrapper));return true;}
  if(path==='/api/studio/genai/capacities'&&req.method==='PUT'){send(res,200,await profile.save(owner,await readBody(req)));return true;}
  if(path==='/api/studio/genai/selection'&&req.method==='PUT'){const b=await readBody(req);send(res,200,await profile.select(owner,b.connection,b.capability));return true;}
  if(path==='/api/studio/genai/connection'&&req.method==='DELETE'){send(res,200,await profile.disconnect(owner));return true;}
  if(path==='/api/studio/smtp/status'&&req.method==='GET'){send(res,200,{configured:true,connected:!!await get(objectName('smtp',owner)),message:'Registered Studio email; opening settings never sends a message.'});return true;}
  if(path==='/api/studio/smtp/test'&&req.method==='POST'){const b=await readBody(req),requestId=b.requestId||randomUUID();if(!/^[A-Za-z0-9_-]{16,100}$/.test(requestId))throw fail(400,'Provide a valid request ID.');const result=await call('/services/smtp/send',{to:a.email,subject:'Subtext email test',body:'You explicitly requested this delivery test from your signed-in Subtext account.',requestId});if(result.success!==true||result.requestId!==requestId)throw fail(502,'Email delivery is uncertain. Do not automatically retry.');await storage().save(objectName('smtp',owner),{requestId,checkedAt:new Date(now()).toISOString()},(await get(objectName('smtp',owner)))?.generation||'0');send(res,200,{success:true,requestId});return true;}
  send(res,404,{error:'Studio endpoint not found.'});return true;
 }
 function hashChallenge(verifier){return createHash('sha256').update(verifier).digest('base64url');}
 return{configured,handle,user,profile,call,originCheck,local,principal:async req=>{const a=await user(req);return a?{id:a.subject,key:'studio-'+hash(a.subject),name:a.name,email:a.email,roles:[],central:true,demo:false}:null;}};
}


// Only call with the server's authenticated Studio OAuth token response.
// Existing records need a case-insensitive lookup key. This reserved key
// cannot receive mail or establish mailbox ownership or a privileged role.
function studioWechatKey(user) {
  if (user?.provider !== 'wechat') {
    if (typeof user?.email === 'string' && user.email.trim().toLowerCase().endsWith('@wechat.invalid')) throw Error('Reserved Studio identity');
    return null;
  }
  if (user.authenticationMethod !== 'wechat' || user.appOrigin !== 'https://subtext.xiangenhu.info' ||
      user.emailVerified !== false || user.email != null || user.id !== user.sub ||
      typeof user.sub !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(user.sub) ||
      Buffer.from(user.sub, 'base64url').toString('base64url') !== user.sub)
    throw Error('Invalid Studio WeChat identity');
  return 'wx-' + Buffer.from(user.sub, 'base64url').subarray(0, 24).toString('hex') + '@wechat.invalid';
}

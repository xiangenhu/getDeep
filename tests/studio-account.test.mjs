import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {createStudio} from '../src/studio-server/studio.mjs';
class MemoryStore { constructor(){this.objects=new Map();}async load(key){return structuredClone(this.objects.get(key)||{generation:'0',value:null});}async save(key,value,generation){const old=this.objects.get(key);if((old?.generation||'0')!==String(generation))throw Object.assign(Error('Conflict'),{code:412});const record={generation:String(Number(old?.generation||'0')+1),value:structuredClone(value)};this.objects.set(key,record);return record;} }

const origin='https://subtext.example.test',gateway='https://oauth.skoonline.org',clientId='subtext-test-client';
function jar(response,prior=''){const values=new Map(prior.split('; ').filter(Boolean).map(v=>{const i=v.indexOf('=');return[v.slice(0,i),v.slice(i+1)];}));for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');if(line.includes('Max-Age=0'))values.delete(pair.slice(0,i));else values.set(pair.slice(0,i),pair.slice(i+1));}return[...values].map(([k,v])=>k+'='+v).join('; ');}
async function fixture(){
 const calls=[],env={PROXY_CLIENT_ID:clientId,PROXY_CLIENT_SECRET:'mock-confidential-client',APP_URL:origin};let loginState,aiState;
 let config={schemaVersion:'2.0.0',revision:1,scope:{kind:'application',appId:clientId},connections:[],capacities:{text:{connectionIds:['a','b'],defaultConnectionId:'a',fallbackConnectionIds:[],fallbackMode:'manual'},speech:{connectionIds:['speech-a','speech-b'],defaultConnectionId:'speech-a',fallbackConnectionIds:[],fallbackMode:'manual'}}};
 const transport=async(input,options={})=>{const path=new URL(input).pathname,body=JSON.parse(options.body||'{}');calls.push({path,body});const headers=new Headers(options.headers);assert.equal(headers.get('X-Client-Authorization')||headers.get('Authorization'),'Basic '+Buffer.from(clientId+':mock-confidential-client').toString('base64'));
  if(path.endsWith('/services/oauth/start')){loginState=body.state;return Response.json({url:gateway+'/authorize'});}
  if(path.endsWith('/services/oauth/token'))return Response.json({user:{sub:'central-alice',email:'alice@example.org',emailVerified:true,name:'Alice',provider:'email-password'},studio_session:'h'.repeat(43),studio_expires_in:3600});
  if(path.endsWith('/services/oauth/introspect'))return Response.json({active:true,iss:gateway,aud:clientId,sub:'central-alice',exp:Math.floor(Date.now()/1000)+3600});
  if(path.endsWith('/services/oauth/revoke'))return Response.json({ok:true});
  if(path.endsWith('/services/sso/start')){assert.equal(body.studio_session,'h'.repeat(43));assert.equal(body.expected_email,'alice@example.org');assert.equal(body.credential_storage,'application');assert.deepEqual(body.intended_uses,['text','speech']);aiState=body.state;return Response.json({action:gateway+'/genai/services/sso/consume',ticket:'t'.repeat(43)});}
  if(path==='/genai/oauth/token')return Response.json({access_token:'mock-owned-access',refresh_token:'mock-private-refresh',expires_in:3600});
  if(path.endsWith('/v1/connections'))return Response.json({connections:['a','b','speech-a','speech-b'].map(id=>({id,model:'fixture-'+id,provider:'openai',capability:id.startsWith('speech-')?'speech':'text'})),capacityConfiguration:config});
  if(path.endsWith('/v2/capacities')){assert.equal(body.revision,config.revision);config={...body,revision:config.revision+1};return Response.json({configuration:config});}
  if(path.endsWith('/v1/execution-session'))return Response.json({appId:clientId,execution:'direct',credentialStorage:'application',expiresAt:null,connection:{id:body.connection,model:'fixture-'+body.connection,provider:'openai',capability:body.connection.startsWith('speech-')?'speech':'text',endpoint:'https://api.openai.com/v1',apiKey:'mock-private-provider-key'}});
  if(path.endsWith('/services/smtp/send')){assert.equal(body.to,'alice@example.org');assert.deepEqual(Object.keys(body).sort(),['body','requestId','subject','to']);return Response.json({success:true,requestId:body.requestId});}
  if(path.endsWith('/services/guest/status'))return Response.json({available:true,capabilities:['text'],model:'guest-model',allowance:{limit:200000,used:0,remaining:200000,resets:false}});
  throw Error('Unexpected mocked endpoint '+path);
 };
 const store=new MemoryStore(),studio=createStudio({env,privateStore:store,fetchImpl:transport});
 const server=http.createServer(async(req,res)=>{const send=(r,status,value)=>{r.writeHead(status,{'Content-Type':'application/json'});r.end(JSON.stringify(value));};const body=async r=>{const chunks=[];for await(const c of r)chunks.push(c);return JSON.parse(Buffer.concat(chunks).toString()||'{}');};try{if(!await studio.handle(req,res,new URL(req.url,origin),body,send))send(res,404,{error:'Not found'});}catch(error){send(res,error.status||503,{error:error.message});}});
 server.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 const request=(path,options={})=>fetch(base+path,{redirect:'manual',...options});
 const start=await request('/auth/studio?method=email'),login=await request('/auth/callback?code=fixture&state='+loginState,{headers:{cookie:jar(start)}}),cookie=jar(login);
 assert.equal(login.status,303);assert(!cookie.includes('h'.repeat(43)));
 return{request,cookie,studio,store,calls,get aiState(){return aiState;},close:()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);})};
}
test('a verified Studio email account has no inherited demo/organization roles and protects writes',async()=>{const f=await fixture();try{
 const session=await f.request('/api/studio/session',{headers:{cookie:f.cookie}});assert.equal((await session.json()).user.email,'alice@example.org');
 const p=await f.studio.principal({headers:{cookie:f.cookie}});assert.deepEqual(p.roles,[]);assert.equal(p.central,true);
 const rejected=await f.request('/api/studio/genai/connect',{method:'POST',headers:{cookie:f.cookie,Origin:'https://other.example'},body:'{}'});assert.equal(rejected.status,403);assert(!f.calls.some(c=>c.path.endsWith('/services/sso/start')));
 assert(!JSON.stringify([...f.store.objects.values()]).includes('h'.repeat(43)));
}finally{await f.close();}});
test('same-account consent and capacity save/reload persist encrypted keys and acknowledge the embedded callback',async()=>{const f=await fixture();try{
 const start=await f.request('/api/studio/genai/connect',{method:'POST',headers:{cookie:f.cookie,Origin:origin},body:JSON.stringify({email:'spoofed@example.org'})});assert.equal(start.status,200);
 const linked=await f.request('/auth/callback?code=ai-fixture&state='+f.aiState,{headers:{cookie:jar(start,f.cookie)}});assert.equal(linked.status,200);assert.equal(linked.headers.get('X-Frame-Options'),'SAMEORIGIN');assert.match(await linked.text(),/data-result="connected"/);
 const settings=await(await f.request('/api/studio/genai/settings',{headers:{cookie:f.cookie}})).json();settings.capacityConfiguration.capacities.text.defaultConnectionId='b';settings.capacityConfiguration.capacities.speech.defaultConnectionId='speech-b';
 const saved=await f.request('/api/studio/genai/capacities',{method:'PUT',headers:{cookie:f.cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(settings.capacityConfiguration)});assert.equal(saved.status,200);
 const reload=await(await f.request('/api/studio/genai/settings',{headers:{cookie:f.cookie}})).json();assert.equal(reload.capacityConfiguration.capacities.text.defaultConnectionId,'b');assert.equal(reload.capacityConfiguration.capacities.speech.defaultConnectionId,'speech-b');
 const persisted=JSON.stringify([...f.store.objects.values()]);assert(!persisted.includes('mock-private-provider-key'));assert(!persisted.includes('mock-private-refresh'));
 const replay=await f.request('/auth/callback?code=ai-fixture&state='+f.aiState,{headers:{cookie:jar(start,f.cookie)}});assert.equal(replay.status,303);assert.equal(replay.headers.get('Location'),'/?signInError=1');
}finally{await f.close();}});
test('settings do not send email or execute guest models; explicit SMTP verifies one exact receipt and logout scope',async()=>{const f=await fixture();try{
 const before=await f.request('/api/studio/smtp/status',{headers:{cookie:f.cookie}});assert.equal((await before.json()).connected,false);assert(!f.calls.some(c=>c.path.endsWith('/services/smtp/send')));
 const guest=await f.request('/api/studio/guest/status',{method:'POST',headers:{Origin:origin},body:JSON.stringify({guestId:'fixture-browser-1234567890'})});assert.deepEqual((await guest.json()).allowance,{limit:200000,used:0,remaining:200000,resets:false});assert(!f.calls.some(c=>c.path.endsWith('/services/guest/execute')));
 const sent=await f.request('/api/studio/smtp/test',{method:'POST',headers:{cookie:f.cookie,Origin:origin},body:JSON.stringify({requestId:'fixture-request-1234567890'})});assert.equal(sent.status,200);
 const logout=await f.request('/api/studio/logout/studio',{method:'POST',headers:{cookie:f.cookie,Origin:origin},body:'{}'});assert.equal(logout.status,200);assert.equal(f.calls.findLast(c=>c.path.endsWith('/services/oauth/revoke')).body.scope,'studio');
}finally{await f.close();}});

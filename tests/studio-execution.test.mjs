import test from 'node:test';
import assert from 'node:assert/strict';
import {createExecution} from '../src/studio-server/execution.mjs';
import sharp from 'sharp';
const origin='https://subtext.example.test';
const request={headers:{origin,cookie:'subtext-studio-guest=fixture-browser-123456789'}};
const retained=capability=>({appId:'subtext-fixture',revision:3,execution:'direct',credentialStorage:'application',expiresAt:null,connection:{id:capability+'-chosen',provider:'openai',model:capability==='speech'?'speech-chosen':'vision-chosen',capability,endpoint:'https://api.openai.com/v1',apiKey:'mock-private-key',maxTokens:8192,settings:capability==='speech'?{voice:'alloy',format:'wav'}:{}}});
const bridgeFor=(overrides={})=>({originCheck:req=>assert.equal(req.headers.origin,origin),user:async()=>({subject:'alice'}),local:()=>null,profile:{runtime:async(_owner,capability)=>retained(capability)},call:async()=>{throw Error('No central inference for personal credentials');},...overrides});
test('personal image understanding uses the retained text model and correct vision protocol without a gateway execution call',async()=>{
 let call;
 const ai=createExecution({bridge:bridgeFor(),request,transport:endpoint=>async(url,options)=>{call={endpoint,url,options,body:JSON.parse(options.body)};return Response.json({choices:[{message:{content:'{"description":"A tree"}'},finish_reason:'stop'}]});}});
 const answer=await ai.text('Describe the supplied image.',[{type:'image',source:{media_type:'image/png',data:'aW1hZ2U='}},{type:'text',text:'Return JSON.'}]);
 assert.equal(answer,'{"description":"A tree"}');assert.equal(call.body.model,'vision-chosen');assert.equal(call.body.messages[1].content[0].type,'image_url');assert.equal(call.body.messages[1].content[0].image_url.url,'data:image/png;base64,aW1hZ2U=');assert.equal(call.options.headers.Authorization,'Bearer mock-private-key');assert.equal(call.options.redirect,'error');
});
test('personal speech uses its independent chosen model/format and supplies genuine audio metadata',async()=>{
 let body;
 const ai=createExecution({bridge:bridgeFor(),request,transport:()=>async(_url,options)=>{body=JSON.parse(options.body);return new Response(Buffer.from('mock-audio-bytes'));}});
 const clip=await ai.speech('An explicit narration.','sage','Read slowly.');assert.equal(body.model,'speech-chosen');assert.equal(body.voice,'alloy');assert.equal(body.response_format,'wav');assert.equal(clip.contentType,'audio/wav');assert.equal(clip.extension,'wav');assert.equal(clip.buffer.toString(),'mock-audio-bytes');
});
test('personal provider failures, truncation and missing capacity never use a fallback or retry',async()=>{
 let calls=0;
 const ai=createExecution({bridge:bridgeFor(),request,transport:()=>async()=>{calls++;return new Response('not logged provider content',{status:429});}});
 await assert.rejects(ai.text('system','input'),/No automatic fallback/);assert.equal(calls,1);
 const truncated=createExecution({bridge:bridgeFor(),request,transport:()=>async()=>Response.json({choices:[{message:{content:'partial'},finish_reason:'length'}]})});await assert.rejects(truncated.text('system','input'),/incomplete output/);
 const missing=createExecution({bridge:bridgeFor({profile:{runtime:async()=>null}}),request});await assert.rejects(missing.speech('hello','alloy',''),/Profile & AI/);
});
test('guest status and execution enforce the central allowance and cannot claim unsupported image understanding',async()=>{
 const calls=[];let exhausted=false;
 const bridge=bridgeFor({user:async()=>null,call:async(path,body)=>{calls.push({path,body});if(path.endsWith('/status'))return{available:!exhausted,reason:exhausted?'guest_token_limit':null,model:'central-model',maxTokens:1000};return{content:'Central guest text',truncated:false,usage:{input:5,output:3}};}});
 const ai=createExecution({bridge,request});assert.equal(await ai.text('system','input'),'Central guest text');assert.equal(calls.filter(c=>c.path.endsWith('/execute')).length,1);assert.equal(calls.at(-1).body.guestId,'fixture-browser-123456789');
 await assert.rejects(ai.text('system',[{type:'image',source:{media_type:'image/png',data:'aW1hZ2U='}}]),error=>error.status===409&&error.code==='guest_vision_accounting_unsupported');assert.equal(calls.filter(c=>c.path.endsWith('/execute')).length,1);
 exhausted=true;await assert.rejects(ai.text('system','input'),e=>e.status===429);assert.equal(calls.filter(c=>c.path.endsWith('/execute')).length,1);
});
test('guest speech sends only bounded input and validates centrally returned format and audio bytes',async()=>{
 let sent;
 const bridge=bridgeFor({user:async()=>null,call:async(path,body)=>{if(path.endsWith('/status'))return{available:true,model:'speech-guest'};sent=body;return{output:{format:'mp3',audio:Buffer.from('mock-central-audio').toString('base64')}};}});
 const result=await createExecution({bridge,request}).speech('Hello guest.','ignored-by-central','central owns settings');assert.deepEqual(sent.input,{input:'Hello guest.'});assert.equal(sent.capability,'speech');assert.equal(result.contentType,'audio/mpeg');
});
test('revoked central identities do not downgrade to guest charges and cache scopes are isolated by owner/model',async()=>{
 const revoked=createExecution({bridge:bridgeFor({user:async()=>null,local:()=>({subject:'expired'})}),request});await assert.rejects(revoked.text('system','input'),e=>e.status===401);
 const alice=await createExecution({bridge:bridgeFor(),request}).scope();const bob=await createExecution({bridge:bridgeFor({user:async()=>({subject:'bob'})}),request}).scope();assert.notEqual(alice,bob);assert(!alice.includes('mock-private-key'));
});


test('guest vision follows central availability and prepares a bounded analysis copy only when funded',async()=>{
 let sent;
 const bridge=bridgeFor({user:async()=>null,call:async(path,body)=>{if(path.endsWith('/status'))return{available:true,model:'official-funding-fixture',maxTokens:1000,imageUnderstanding:{available:true}};sent=body;return{content:'Funded image description',truncated:false};}});
 const ai=createExecution({bridge,request});
 const original=await sharp({create:{width:3000,height:2000,channels:3,background:{r:220,g:230,b:240}}}).png().toBuffer();
 assert.equal(await ai.text('Describe.',[{type:'image',source:{media_type:'image/png',data:original.toString('base64')}},{type:'text',text:'Return the description.'}]),'Funded image description');
 assert.equal(sent.messages[1].content[0].type,'image_url');assert.equal(sent.messages[1].content[0].image_url.detail,'auto');
 const bytes=Buffer.from(sent.messages[1].content[0].image_url.url.split(',')[1],'base64'),metadata=await sharp(bytes).metadata();
 assert.ok(metadata.width<=2048&&metadata.height<=2048&&metadata.width*metadata.height<=1048576&&bytes.length<=2*1024*1024);
 assert.equal((await sharp(original).metadata()).width,3000);assert.equal(sent.messages[1].content[1].text,'Return the description.');
 sent=undefined;
 await assert.rejects(ai.text('Describe.',[{type:'image',source:{media_type:'image/png',data:Buffer.alloc(8*1024*1024+1).toString('base64')}}]),error=>error.status===413);
 assert.equal(sent,undefined);
});

test('authenticated hosted text uses its central grant transport while hosted image accounting fails before execution',async()=>{let calls=0;const hosted={execution:'proxy',revision:8,connection:{id:'hosted:fixture',provider:'openai',model:'funded-fixture',maxTokens:1000},proxyComplete:async input=>{calls++;assert.equal(input.maxTokens,1000);assert.equal(input.messages[1].content,'Public topic');return{content:'Mock hosted text',state:'completed',usage:{input:2,output:3}};}};const ai=createExecution({bridge:bridgeFor({profile:{runtime:async()=>hosted}}),request,transport:()=>{throw Error('No hosted provider-key transport');}});assert.equal(await ai.text('Formative hint','Public topic'),'Mock hosted text');await assert.rejects(ai.text('Describe',[{type:'image',source:{media_type:'image/png',data:'aW1hZ2U='}}]),e=>e.status===409&&e.code==='hosted_vision_accounting_unsupported');assert.equal(calls,1);});

test('actual custom text and speech providers classify confirmed credit refusal without retry or raw detail',async()=>{
 for(const capability of ['text','speech']){
  let calls=0;
  const ai=createExecution({bridge:bridgeFor(),request,transport:()=>async()=>{calls++;return Response.json({error:{code:'insufficient_quota',message:'private provider fixture'}},{status:429});}});
  await assert.rejects(capability==='text'?ai.text('system','input'):ai.speech('input','alloy',''),e=>e.status===402&&e.code==='provider_credit_exhausted'&&e.retryable===false&&!e.message.includes('private provider fixture'));
  assert.equal(calls,1);
 }
});
test('guest allowance refusal has a safe typed limit and dispatches no inference',async()=>{
 const calls=[];const ai=createExecution({bridge:bridgeFor({user:async()=>null,call:async(path)=>{calls.push(path);return{available:false,reason:'guest_token_limit',allowance:{limit:200000,remaining:0}};}}),request});
 await assert.rejects(ai.text('system','input'),e=>e.status===429&&e.code==='guest_token_limit'&&e.remaining===0&&e.retryable===false);
 assert.deepEqual(calls,['/services/guest/status']);
});

'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

test('Studio relay preserves the authenticated native xAPI statement and rejects mismatched actors',async()=>{
  const source=readFileSync(require.resolve('../src/app/api/xapi/route.ts'),'utf8');
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const calls=[], verb={id:'https://subtext.app/verbs/uploaded'};
  const user={handle:'session-proof',email:'alice@example.invalid',subject:'verified-subject'};
  const client={originCheck(){},user:async()=>user};
  const imports={
    'next/server':{NextResponse:Response},
    'node:crypto':require('node:crypto'),
    '@/lib/studio-server':{nativeRequest:r=>r,studio:()=>client,studioConfigured:()=>true},
    '@/lib/xapi':{VERBS:{uploaded:verb}},
  };
  const out={};
  runInNewContext(js,{
    require:id=>imports[id],exports:out,AbortSignal,Buffer,
    process:{env:{PROXY_CLIENT_ID:'fixture',PROXY_CLIENT_SECRET:'test'}},
    fetch:async(url,options)=>{calls.push({url,options});return {status:204};}
  });
  const row={id:require('node:crypto').randomUUID(),actor:{objectType:'Agent',mbox:'mailto:'+user.email,name:'alice'},
    verb,object:{objectType:'Activity',id:'https://subtext.app/activities/upload'},
    context:{extensions:{'https://subtext.app/extensions/mode':'practice'}},result:{success:true},
    timestamp:'2026-01-01T12:00:00.000Z'};
  const send=statement=>out.POST({json:async()=>statement});
  assert.equal((await send(row)).status,200);
  const [{url,options}]=calls;
  assert.equal(url,'https://oauth.skoonline.org/genai/services/activity/subtext/statements?statementId='+row.id);
  assert.deepEqual(JSON.parse(options.body),row);
  assert.equal(options.headers['X-Studio-Session'],user.handle);
  assert.equal(options.redirect,'error');
  assert.equal((await send({...row,actor:{mbox:'mailto:bob@example.invalid'}})).status,403);
  assert.equal((await send({...row,actor:{...row.actor,account:{homePage:'https://example.invalid',name:'bob'}}})).status,403);
  assert.equal(calls.length,1);
});

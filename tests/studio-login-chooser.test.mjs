import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
test('Subtext header and inline entry use the central chooser for both methods, with locale and lifecycle',async()=>{
 const source=await readFile(new URL('../public/studio-header.mjs',import.meta.url),'utf8');
 const definitions=new Map(),listeners=new Map(),choices=[],headers=[],destinations=[];let opened=0,destroyed=0,language;
 class Element{isConnected=true;getAttribute(){return 'en';}addEventListener(){}removeEventListener(){}remove(){}}
 const context={HTMLElement:Element,customElements:{get:n=>definitions.get(n),define:(n,c)=>definitions.set(n,c)},document:{body:{append(){}},createElement:()=>new Element()},window:{addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:n=>listeners.delete(n)},location:{assign:p=>destinations.push(p)},
 mountLogin:(_host,o)=>{choices.push(o);return{open(){opened++;},update:v=>language=v.language,destroy(){destroyed++;}};},mountStudioHeader:(_host,c)=>{headers.push(c);return{update:c=>headers.push(c),destroy(){}};},mountAccountLauncher(){throw Error('No authenticated account expected');},completeStudioSession(){},recognizeStudioSession(){},markStudioApplicationSignOut(){},openGenAISetup(){}};
 vm.runInNewContext(source.replace(/^import .*?;\n/m,''),context);
 const Header=definitions.get('subtext-studio-header'),header=new Header();header.connectedCallback();
 header.configuration={auth:{authenticated:false},language:{value:'en'},login:{available:true,open(){throw Error('Legacy login must be replaced');}}};
 assert.equal(choices.length,1);assert.deepEqual(destinations,[]);headers.at(-1).login.open();assert.equal(opened,1);listeners.get('subtext:open-login')();assert.equal(opened,2);
 choices[0].onSignIn('google');choices[0].onSignIn('email');assert.deepEqual(destinations,['/auth/studio?method=google','/auth/studio?method=email']);
 choices[0].onSignIn('email',{signal:{aborted:true}});assert.equal(destinations.length,2);
 header.configuration={...header.configuration,language:{value:'zh-Hant'}};assert.equal(language,'zh-Hant');
 header.isConnected=false;header.disconnectedCallback();choices[0].onSignIn('google');assert.equal(destinations.length,2);assert.equal(destroyed,1);assert.equal(listeners.size,0);
 const Inline=definitions.get('subtext-studio-login'),inline=new Inline();inline.connectedCallback();assert.equal(choices[1].inline,true);choices[1].onSignIn('email');assert.equal(destinations.at(-1),'/auth/studio?method=email');inline.disconnectedCallback();assert.equal(destroyed,2);
});

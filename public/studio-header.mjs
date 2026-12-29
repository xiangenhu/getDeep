// Native lifecycle only. The gateway renders and owns the shared interface.
import { mountStudioHeader, mountLogin, mountAccountLauncher, openGenAISetup, completeStudioSession, recognizeStudioSession, markStudioApplicationSignOut } from 'https://oauth.skoonline.org/sdk/studio.js';

if (!customElements.get('subtext-studio-header')) {
  customElements.define('subtext-studio-header', class extends HTMLElement {
    #config;
    #login;
    #loginHost;
    #openLogin=()=>this.#login?.open();
    #header;
    #account;
    #accountHost;
    #open = () => this.#account?.open();
    #studioLogout = () => this.#signOut('studio');
    async #api(path, body, method = body === undefined ? 'GET' : 'POST') {
      const response = await fetch(path, { method, credentials: 'same-origin', headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      const value = await response.json(); if (!response.ok) throw Object.assign(Error(value.error || 'Studio settings are unavailable.'), { localSignedOut: value.localSignedOut === true }); return value;
    }
    async #signOut(scope) { try { await this.#api('/api/studio/logout' + (scope === 'studio' ? '/studio' : ''), {}); } catch (error) { if (!error.localSignedOut) throw error; } markStudioApplicationSignOut({ appId: 'subtext', confirmed: true }); location.assign('/'); }
    #syncAccount() {
      if (!this.#config.auth?.authenticated) { this.#account?.destroy(); this.#account = undefined; this.#accountHost?.remove(); this.#accountHost = undefined; return; }
      if (this.#account) return;
      this.#accountHost = document.createElement('div'); document.body.append(this.#accountHost);
      this.#account = mountAccountLauncher(this.#accountHost, { launcher: false, showOverallSetup: false,
        account: { load: () => this.#api('/api/studio/account') },
        genai: { capabilities: ['text', 'speech'], load: () => this.#api('/api/studio/genai/settings'), refreshConnections: () => this.#api('/api/studio/genai/settings'), saveCapacities: value => this.#api('/api/studio/genai/capacities', value, 'PUT'), select: (connection, capability) => this.#api('/api/studio/genai/selection', { connection, capability }, 'PUT'), disconnect: () => this.#api('/api/studio/genai/connection', {}, 'DELETE'), connect: async (setup = {}) => openGenAISetup({ handoff: await this.#api('/api/studio/genai/connect', {}), container: setup.container, signal: setup.signal, onReady: setup.onReady, gatewayOrigin: 'https://oauth.skoonline.org', t: value => value }) },
        smtp: { load: () => this.#api('/api/studio/smtp/status'), actions: [{ label: 'Email me a test', run: () => this.#api('/api/studio/smtp/test', { requestId: crypto.randomUUID() }) }] },
      });
    }
    set configuration(value) { this.#config = value; this.#sync(); }
    get configuration() { return this.#config; }
    connectedCallback() { window.addEventListener('subtext:open-login',this.#openLogin); this.addEventListener('subtext:profile-ai', this.#open); this.addEventListener('subtext:logout-studio', this.#studioLogout); this.#sync(); }
    disconnectedCallback() { window.removeEventListener('subtext:open-login',this.#openLogin); this.#login?.destroy();this.#login=undefined;this.#loginHost?.remove();this.#loginHost=undefined;this.#header?.destroy(); this.#header = undefined; this.#account?.destroy(); this.#account = undefined; this.#accountHost?.remove(); this.removeEventListener('subtext:profile-ai', this.#open); this.removeEventListener('subtext:logout-studio', this.#studioLogout); }
    #sync() {
      if (!this.isConnected || !this.#config) return;
      this.#syncAccount();
      if(!this.#login){
        this.#loginHost=document.createElement('div');document.body.append(this.#loginHost);
        this.#login=mountLogin(this.#loginHost,{emailStart:'/auth/studio?method=email',appId:'subtext',appName:'Subtext',language:this.#config.language?.value||'en',onSignIn:(method,{signal}={})=>{
          if(!this.isConnected||signal?.aborted)return;
          if(!['google','email'].includes(method))throw Error('Unsupported Studio sign-in method.');
          location.assign('/auth/studio?method='+method);
        }});
      }else this.#login.update({language:this.#config.language?.value||'en'});
      const configuration = { ...this.#config, navigation: [...(this.#config.navigation || []), publicStoryLink(this.#config.language?.value)], ...(this.#config.login?{login:{...this.#config.login,open:this.#openLogin}}:{}), ...(this.#config.auth?.authenticated ? { logoutApp: { open: () => this.#signOut('application') }, logoutStudio: { open: () => this.#signOut('studio') } } : {}) };
      if (this.#header) this.#header.update(configuration);
      else this.#header = mountStudioHeader(this, configuration);
      if (this.#config.auth?.authenticated) completeStudioSession({ appId: 'subtext', sessionStatus: 'authenticated' });
      else if (!this.#config.sessionChecking) recognizeStudioSession({ appId: 'subtext', sessionStatus: 'anonymous', eligible: true, startUrl: '/auth/studio' });
    }
  });
}

if (!customElements.get('subtext-studio-login')) {
  customElements.define('subtext-studio-login', class extends HTMLElement {
    static observedAttributes = ['data-language'];
    #widget;
    connectedCallback() {
      this.#widget = mountLogin(this, {emailStart:'/auth/studio?method=email',
        language: this.getAttribute('data-language') || 'en',
        appId:'subtext',appName:'Subtext',inline:true,
        onSignIn:(method,{signal}={})=>{if(!this.isConnected||signal?.aborted)return;if(!['google','email'].includes(method))throw Error('Unsupported Studio sign-in method.');location.assign('/auth/studio?method='+method);},
      });
    }
    attributeChangedCallback() { this.#widget?.update({language:this.getAttribute('data-language') || 'en'}); }
    disconnectedCallback() { this.#widget?.destroy(); this.#widget = undefined; }
  });
}


// The public story is a static document, outside the application router.
function publicStoryLink(locale) {
  const lang = String(locale || 'en').toLowerCase();
  if (/^zh[-_](?:tw|hk|hant)/.test(lang)) {
    return { id: 'usecases', label: '應用案例', href: '/usecases#zh-Hant' };
  }
  if (/^zh(?:$|[-_])/.test(lang)) {
    return { id: 'usecases', label: '应用案例', href: '/usecases#zh' };
  }
  return { id: 'usecases', label: 'Use cases', href: '/usecases' };
}

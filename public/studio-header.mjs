// Native lifecycle only. The gateway renders and owns the shared interface.
import { mountStudioHeader, mountGoogleSignIn } from 'https://oauth.skoonline.org/sdk/studio.js';

if (!customElements.get('subtext-studio-header')) {
  customElements.define('subtext-studio-header', class extends HTMLElement {
    #config;
    #header;
    set configuration(value) { this.#config = value; this.#sync(); }
    get configuration() { return this.#config; }
    connectedCallback() { this.#sync(); }
    disconnectedCallback() { this.#header?.destroy(); this.#header = undefined; }
    #sync() {
      if (!this.isConnected || !this.#config) return;
      if (this.#header) this.#header.update(this.#config);
      else this.#header = mountStudioHeader(this, this.#config);
    }
  });
}

if (!customElements.get('subtext-studio-login')) {
  customElements.define('subtext-studio-login', class extends HTMLElement {
    static observedAttributes = ['data-language'];
    #widget;
    connectedCallback() {
      this.#widget = mountGoogleSignIn(this, {
        language: this.getAttribute('data-language') || 'en',
        app: { name: 'Subtext' },
        signIn: () => { this.dispatchEvent(new Event('subtext:google', { bubbles: true })); },
      });
    }
    attributeChangedCallback() { this.#widget?.updateLanguage(this.getAttribute('data-language') || 'en'); }
    disconnectedCallback() { this.#widget?.destroy(); this.#widget = undefined; }
  });
}

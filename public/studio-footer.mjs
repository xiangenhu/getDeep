// Thin custom-element lifecycle binding for the native React views.
import { mountStudioFooter, STUDIO_RELEASE } from 'https://oauth.skoonline.org/sdk/v2.0.0-preview.3/studio.js';

if (STUDIO_RELEASE === '2.0.0-preview.3' && !customElements.get('subtext-studio-footer')) {
  class SubtextStudioFooter extends HTMLElement {
    static observedAttributes = ['data-language'];
    #footer;
    connectedCallback() { this.#mount(); }
    attributeChangedCallback(name, previous, next) {
      if (previous !== next && this.isConnected) this.#mount();
    }
    disconnectedCallback() { this.#footer?.destroy(); this.#footer = undefined; }
    #mount() {
      this.#footer?.destroy();
      this.#footer = undefined;
      try {
        this.#footer = mountStudioFooter(this, {
          language: this.getAttribute('data-language') || 'en',
          appUrl: window.location.origin,
        });
      } catch {
        // An unavailable shared asset must not break the application's own workflow.
      }
    }
  }
  customElements.define('subtext-studio-footer', SubtextStudioFooter);
}

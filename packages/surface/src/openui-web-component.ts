/**
 * Horizon-14 `h14-6`: Zero-build `<svadmin-openui-surface>` standalone Web Component.
 *
 * SSR-safe: safe to import on the server where `HTMLElement` / `customElements` are undefined.
 * Mounts `<LiveOpenUISurfaceBridge>` with Svelte 5 `mount`/`unmount` and emits composed DOM
 * CustomEvents for actions, assistant continuation, params and quality telemetry.
 */

import { flushSync, mount, unmount, type Component } from 'svelte';
import type { SurfaceRenderCatalog } from './catalog.js';
import { createRichSurfaceCatalog } from './rich.js';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import type { OpenUIActionSlotContract, OpenUIActionInvocation } from './openui-compact.js';
import type { HostSurfaceQueryConfig } from './openui-live-query-bridge.js';
import type { OpenUIToolProvider } from './openui-multiturn.js';
import type { OpenUIQualityTelemetrySnapshot } from './openui-quality-telemetry.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonObject, JsonValue, SurfaceDataProvider, SurfacePolicy } from './types.js';

export interface RegisterOpenUISurfaceCustomElementOptions {
  readonly tagName?: string;
  readonly shadowDom?: boolean;
  readonly injectCssText?: string;
  readonly defaultCatalog?: SurfaceRenderCatalog;
  readonly defaultPolicy?: SurfacePolicy;
}

export type OpenUISurfaceCustomElementTagName = 'svadmin-openui-surface' | (string & {});

interface MountedBridgeExports {
  readonly getTelemetrySnapshot?: () => OpenUIQualityTelemetrySnapshot;
  readonly serializePersistedMessage?: (assistantContent?: string) => string;
  readonly getHydratedLiveContext?: () => unknown;
  readonly updateLiveFormValues?: (fieldValues: Readonly<Record<string, JsonValue>>) => void;
  readonly dispatchOpenUIAction?: (invocation: OpenUIActionInvocation, slotName?: string) => Promise<void>;
}

const OBSERVED_ATTRIBUTES = [
  'dsl',
  'persisted-message',
  'base-program',
  'streaming',
  'theme',
  'density',
] as const;

function parseStreamingAttribute(raw: string | null): boolean {
  if (raw === null) return false;
  const normalized = raw.trim().toLowerCase();
  if (normalized === '' || normalized === 'true' || normalized === '1' || normalized === 'streaming') return true;
  return false;
}

/**
 * Registers the `<svadmin-openui-surface>` custom element idempotently. Returns the tag name.
 * On SSR / non-DOM runtimes it returns the tag name without touching DOM globals.
 */
export function registerOpenUISurfaceCustomElement(
  options: RegisterOpenUISurfaceCustomElementOptions = {},
): string {
  const tagName = options.tagName ?? 'svadmin-openui-surface';
  if (typeof customElements === 'undefined' || typeof HTMLElement === 'undefined') {
    return tagName;
  }
  if (customElements.get(tagName)) return tagName;

  const shadowDom = options.shadowDom !== false;
  const defaultCatalog = options.defaultCatalog ?? createRichSurfaceCatalog();
  const defaultPolicy = options.defaultPolicy ?? { resources: {} };
  const injectCssText = options.injectCssText ?? '';
  const BaseElement = HTMLElement;

  class SvadminOpenUISurfaceElement extends BaseElement {
    static get observedAttributes(): readonly string[] {
      return OBSERVED_ATTRIBUTES;
    }

    #shadowRoot: ShadowRoot | null = null;
    #container: HTMLElement | null = null;
    #mounted: MountedBridgeExports | null = null;
    #renderQueued = false;
    #lastTelemetry: OpenUIQualityTelemetrySnapshot | null = null;
    #catalog: SurfaceRenderCatalog | undefined;
    #policy: SurfacePolicy | undefined;
    #dataBySource: Readonly<Record<string, unknown>> | undefined;
    #paramValues: SurfaceParamValues | undefined;
    #toolProvider: OpenUIToolProvider | undefined;
    #queryConfigs: Readonly<Record<string, HostSurfaceQueryConfig>> | undefined;
    #dataProvider: SurfaceDataProvider | undefined;
    #actionSlots: Readonly<Record<string, OpenUIActionSlotContract>> | undefined;

    constructor() {
      super();
      if (shadowDom) {
        this.#shadowRoot = this.attachShadow({ mode: 'open' });
      }
    }

    connectedCallback(): void {
      this.#ensureContainer();
      this.#renderNow();
    }

    disconnectedCallback(): void {
      this.#unmountNow();
    }

    attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null): void {
      if (oldValue === newValue) return;
      this.#scheduleRender();
    }

    // ---- Observed attribute-backed properties ----
    get dsl(): string {
      return this.getAttribute('dsl') ?? '';
    }
    set dsl(value: string) {
      if (value === null || value === undefined) this.removeAttribute('dsl');
      else this.setAttribute('dsl', String(value));
    }
    get persistedMessage(): string | undefined {
      return this.getAttribute('persisted-message') ?? undefined;
    }
    set persistedMessage(value: string | undefined) {
      if (value === undefined) this.removeAttribute('persisted-message');
      else this.setAttribute('persisted-message', String(value));
    }
    get baseProgram(): string {
      return this.getAttribute('base-program') ?? '';
    }
    set baseProgram(value: string) {
      if (value === null || value === undefined) this.removeAttribute('base-program');
      else this.setAttribute('base-program', String(value));
    }
    get streaming(): boolean {
      return parseStreamingAttribute(this.getAttribute('streaming'));
    }
    set streaming(value: boolean) {
      this.setAttribute('streaming', value ? 'true' : 'false');
    }
    get theme(): 'light' | 'dark' | undefined {
      const raw = this.getAttribute('theme');
      return raw === 'dark' || raw === 'light' ? raw : undefined;
    }
    set theme(value: 'light' | 'dark' | undefined) {
      if (value === undefined) this.removeAttribute('theme');
      else this.setAttribute('theme', value);
    }
    get density(): 'compact' | 'default' | 'comfortable' | undefined {
      const raw = this.getAttribute('density');
      return raw === 'compact' || raw === 'default' || raw === 'comfortable' ? raw : undefined;
    }
    set density(value: 'compact' | 'default' | 'comfortable' | undefined) {
      if (value === undefined) this.removeAttribute('density');
      else this.setAttribute('density', value);
    }

    // ---- Rich JS properties ----
    get catalog(): SurfaceRenderCatalog | undefined {
      return this.#catalog;
    }
    set catalog(value: SurfaceRenderCatalog | undefined) {
      this.#catalog = value;
      this.#scheduleRender();
    }
    get policy(): SurfacePolicy | undefined {
      return this.#policy;
    }
    set policy(value: SurfacePolicy | undefined) {
      this.#policy = value;
      this.#scheduleRender();
    }
    get dataBySource(): Readonly<Record<string, unknown>> | undefined {
      return this.#dataBySource;
    }
    set dataBySource(value: Readonly<Record<string, unknown>> | undefined) {
      this.#dataBySource = value;
      this.#scheduleRender();
    }
    get paramValues(): SurfaceParamValues | undefined {
      return this.#paramValues;
    }
    set paramValues(value: SurfaceParamValues | undefined) {
      this.#paramValues = value;
      this.#scheduleRender();
    }
    get toolProvider(): OpenUIToolProvider | undefined {
      return this.#toolProvider;
    }
    set toolProvider(value: OpenUIToolProvider | undefined) {
      this.#toolProvider = value;
      this.#scheduleRender();
    }
    get queryConfig(): Readonly<Record<string, HostSurfaceQueryConfig>> | undefined {
      return this.#queryConfigs;
    }
    set queryConfig(value: Readonly<Record<string, HostSurfaceQueryConfig>> | undefined) {
      this.#queryConfigs = value;
      this.#scheduleRender();
    }
    get queryConfigs(): Readonly<Record<string, HostSurfaceQueryConfig>> | undefined {
      return this.#queryConfigs;
    }
    set queryConfigs(value: Readonly<Record<string, HostSurfaceQueryConfig>> | undefined) {
      this.#queryConfigs = value;
      this.#scheduleRender();
    }
    get dataProvider(): SurfaceDataProvider | undefined {
      return this.#dataProvider;
    }
    set dataProvider(value: SurfaceDataProvider | undefined) {
      this.#dataProvider = value;
      this.#scheduleRender();
    }
    get actionSlots(): Readonly<Record<string, OpenUIActionSlotContract>> | undefined {
      return this.#actionSlots;
    }
    set actionSlots(value: Readonly<Record<string, OpenUIActionSlotContract>> | undefined) {
      this.#actionSlots = value;
      this.#scheduleRender();
    }

    // ---- Public methods ----
    getTelemetrySnapshot(): OpenUIQualityTelemetrySnapshot | null {
      const fromInstance = this.#mounted?.getTelemetrySnapshot?.();
      return fromInstance ?? this.#lastTelemetry;
    }

    serializePersistedMessage(assistantContent?: string): string {
      return this.#mounted?.serializePersistedMessage?.(assistantContent) ?? '';
    }

    getHydratedLiveContext(): unknown {
      return this.#mounted?.getHydratedLiveContext?.() ?? null;
    }

    updateLiveFormValues(fieldValues: Readonly<Record<string, JsonValue>>): void {
      this.#mounted?.updateLiveFormValues?.(fieldValues);
    }

    async dispatchOpenUIAction(invocation: OpenUIActionInvocation, slotName?: string): Promise<void> {
      await this.#mounted?.dispatchOpenUIAction?.(invocation, slotName);
    }

    // ---- Internal rendering ----
    #emit(name: string, detail: unknown): void {
      this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
    }

    #ensureContainer(): void {
      if (this.#container) return;
      const root: ParentNode = this.#shadowRoot ?? this;
      if (injectCssText) {
        const style = document.createElement('style');
        style.textContent = injectCssText;
        root.appendChild(style);
      }
      const container = document.createElement('div');
      container.setAttribute('data-svadmin-openui-surface-root', '');
      root.appendChild(container);
      this.#container = container;
    }

    #scheduleRender(): void {
      if (!this.isConnected || !this.#container) return;
      if (this.#renderQueued) return;
      this.#renderQueued = true;
      queueMicrotask(() => {
        this.#renderQueued = false;
        if (!this.isConnected) return;
        this.#renderNow();
      });
    }

    #unmountNow(): void {
      if (!this.#mounted) return;
      const current = this.#mounted;
      this.#mounted = null;
      try {
        flushSync(() => unmount(current));
      } catch {
        unmount(current);
      }
    }

    #buildProps(): Record<string, unknown> {
      const props: Record<string, unknown> = {
        dsl: this.dsl,
        baseProgram: this.baseProgram,
        streaming: this.streaming,
        policy: this.#policy ?? defaultPolicy,
        catalog: this.#catalog ?? defaultCatalog,
        onParamChange: (next: SurfaceParamValues) => {
          this.#paramValues = next;
          this.#emit('openui-param-change', { paramValues: next, ...next });
        },
        onToAssistant: (prompt: string, contextPayload?: JsonObject) => {
          this.#emit('openui-to-assistant', {
            prompt,
            context: contextPayload ?? null,
            ...(contextPayload ?? {}),
          });
        },
        onTelemetry: (snapshot: OpenUIQualityTelemetrySnapshot) => {
          this.#lastTelemetry = snapshot;
          this.#emit('openui-telemetry', snapshot);
        },
        onActionInvocation: (steps: readonly OpenUIActionInvocation[], slotName?: string) => {
          this.#emit('openui-action', { steps, slotName });
        },
      };
      const persisted = this.persistedMessage;
      if (persisted !== undefined) props['persistedMessage'] = persisted;
      const theme = this.theme;
      if (theme) props['theme'] = theme;
      const density = this.density;
      if (density) props['density'] = density;
      if (this.#dataBySource) props['dataBySource'] = this.#dataBySource;
      if (this.#paramValues) props['paramValues'] = this.#paramValues;
      if (this.#toolProvider) props['toolProvider'] = this.#toolProvider;
      if (this.#queryConfigs) props['queryConfigs'] = this.#queryConfigs;
      if (this.#dataProvider) props['dataProvider'] = this.#dataProvider;
      if (this.#actionSlots) props['actionSlots'] = this.#actionSlots;
      return props;
    }

    #renderNow(): void {
      if (!this.#container || !this.isConnected) return;
      this.#unmountNow();
      const component = LiveOpenUISurfaceBridge as unknown as Component<Record<string, unknown>>;
      const props = this.#buildProps();
      try {
        flushSync(() => {
          this.#mounted = mount(component, { target: this.#container as HTMLElement, props }) as MountedBridgeExports;
        });
      } catch {
        this.#mounted = mount(component, { target: this.#container as HTMLElement, props }) as MountedBridgeExports;
      }
    }
  }

  customElements.define(tagName, SvadminOpenUISurfaceElement);
  return tagName;
}

/** Convenience side-effect default registration matching `<svadmin-openui-surface>`. */
export function ensureOpenUISurfaceCustomElementRegistered(): string {
  return registerOpenUISurfaceCustomElement();
}

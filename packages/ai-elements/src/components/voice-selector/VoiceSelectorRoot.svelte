<script module lang="ts">
  export interface VoiceOption {
    id: string;
    name: string;
    language?: string;
    description?: string;
    local?: boolean;
    default?: boolean;
    provider?: string;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Search, Square, Volume2 } from '@lucide/svelte';
  import { cn } from '../../utils.js';

  interface Props {
    voices?: VoiceOption[];
    value?: string;
    label?: string;
    placeholder?: string;
    language?: string;
    search?: string;
    disabled?: boolean;
    discoverSystemVoices?: boolean;
    previewText?: string;
    class?: string;
    children?: Snippet;
    onchange?: (voice: VoiceOption | undefined) => void;
    onpreview?: (voice: VoiceOption) => void;
  }

  let {
    voices = [],
    value = $bindable(''),
    label = 'Voice',
    placeholder = 'Select a voice',
    language,
    search = $bindable(''),
    disabled = false,
    discoverSystemVoices = true,
    previewText = 'This is a preview of the selected voice.',
    class: className = '',
    children,
    onchange,
    onpreview,
  }: Props = $props();

  let systemVoices = $state<VoiceOption[]>([]);
  let previewing = $state(false);
  let previewSession: VoicePreviewSession | null = null;
  const allVoices = $derived(mergeVoices(voices, discoverSystemVoices ? systemVoices : []));
  const visibleVoices = $derived(allVoices.filter((voice) => {
    const matchesLanguage = !language || voice.language?.toLowerCase().startsWith(language.toLowerCase());
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || `${voice.name} ${voice.language ?? ''} ${voice.description ?? ''} ${voice.provider ?? ''}`.toLowerCase().includes(query);
    return matchesLanguage && matchesSearch;
  }));
  const selectedVoice = $derived(allVoices.find((voice) => voice.id === value));

  interface VoicePreviewSession {
    frame: HTMLIFrameElement;
    synthesis: SpeechSynthesis;
    utterance: SpeechSynthesisUtterance;
  }

  $effect(() => {
    if (!discoverSystemVoices || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synthesis = window.speechSynthesis;
    const load = () => {
      systemVoices = synthesis.getVoices().map((voice) => ({
        id: voice.voiceURI,
        name: voice.name,
        language: voice.lang,
        local: voice.localService,
        default: voice.default,
        provider: 'System',
      }));
    };
    load();
    synthesis.addEventListener('voiceschanged', load);
    return () => synthesis.removeEventListener('voiceschanged', load);
  });

  function mergeVoices(primary: VoiceOption[], secondary: VoiceOption[]): VoiceOption[] {
    const merged = new Map<string, VoiceOption>();
    secondary.forEach((voice) => merged.set(voice.id, voice));
    primary.forEach((voice) => merged.set(voice.id, voice));
    return [...merged.values()].sort((left, right) => Number(Boolean(right.default)) - Number(Boolean(left.default)) || left.name.localeCompare(right.name));
  }

  function handleChange(event: Event): void {
    value = (event.currentTarget as HTMLSelectElement).value;
    onchange?.(allVoices.find((voice) => voice.id === value));
  }

  function finishPreview(session: VoicePreviewSession): void {
    session.utterance.onstart = null;
    session.utterance.onend = null;
    session.utterance.onerror = null;
    session.frame.remove();
    if (previewSession !== session) return;
    previewSession = null;
    previewing = false;
  }

  function createPreviewSession(text: string): VoicePreviewSession | null {
    if (typeof document === 'undefined') return null;
    const frame = document.createElement('iframe');
    // srcdoc keeps an isolated about:blank window available before the frame is mounted.
    frame.srcdoc = '<!doctype html><html><body></body></html>';
    frame.hidden = true;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.title = 'Voice preview';
    document.body.append(frame);

    const previewWindow = frame.contentWindow as (Window & typeof globalThis) | null;
    const synthesis = previewWindow?.speechSynthesis;
    const Utterance = previewWindow?.SpeechSynthesisUtterance;
    if (!synthesis || !Utterance) {
      frame.remove();
      return null;
    }

    return { frame, synthesis, utterance: new Utterance(text) };
  }

  function preview(): void {
    if (!selectedVoice || disabled) return;
    onpreview?.(selectedVoice);
    stopPreview();
    const session = createPreviewSession(previewText);
    if (!session) return;
    previewSession = session;
    previewing = true;
    const nativeVoice = session.synthesis.getVoices().find((voice) => voice.voiceURI === selectedVoice.id);
    if (nativeVoice) session.utterance.voice = nativeVoice;
    if (selectedVoice.language) session.utterance.lang = selectedVoice.language;
    session.utterance.onstart = () => {
      if (previewSession === session) previewing = true;
    };
    session.utterance.onend = () => finishPreview(session);
    session.utterance.onerror = () => finishPreview(session);
    try {
      session.synthesis.speak(session.utterance);
    } catch (error) {
      finishPreview(session);
      if (!(error instanceof DOMException)) throw error;
    }
  }

  function stopPreview(): void {
    const session = previewSession;
    if (!session) {
      previewing = false;
      return;
    }
    previewSession = null;
    session.utterance.onstart = null;
    session.utterance.onend = null;
    session.utterance.onerror = null;
    session.synthesis.cancel();
    session.frame.remove();
    previewing = false;
  }

  $effect(() => () => stopPreview());
</script>

<section class={cn('svadmin-ai-voice-selector grid gap-2.5 rounded-lg border border-border bg-card p-3 text-card-foreground', className)} aria-label={label}>
  <div class="svadmin-ai-voice-selector__header flex items-center justify-between gap-3"><h3 class="m-0 text-[0.82rem] font-semibold">{label}</h3><span class="text-[0.7rem] text-muted-foreground">{visibleVoices.length} voices</span></div>
  <label class="svadmin-ai-voice-selector__search flex items-center gap-1.5 text-muted-foreground">
    <Search size={14} aria-hidden="true" />
    <span class="svadmin-ai__sr-only sr-only">Search voices</span>
    <input class="svadmin-ai__input min-h-9 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-[0.78rem] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="search" bind:value={search} placeholder="Search voices" {disabled} />
  </label>
  <div class="svadmin-ai-voice-selector__controls flex items-center gap-2">
    <label class="svadmin-ai-voice-selector__select-label min-w-0 flex-1">
      <span class="svadmin-ai__sr-only sr-only">{label}</span>
      <select class="svadmin-ai__select min-h-9 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-[0.78rem] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" value={value} onchange={handleChange} {disabled}>
        <option value="">{placeholder}</option>
        {#each visibleVoices as voice (voice.id)}
          <option value={voice.id}>{voice.name}{voice.language ? ` · ${voice.language}` : ''}{voice.default ? ' · Default' : ''}</option>
        {/each}
      </select>
    </label>
    <button type="button" class="svadmin-ai-voice-selector__preview inline-flex size-9 flex-none cursor-pointer items-center justify-center rounded-md border border-border bg-transparent text-inherit enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45" aria-label={previewing ? 'Stop voice preview' : 'Preview selected voice'} title={previewing ? 'Stop preview' : 'Preview voice'} disabled={disabled || !selectedVoice} onclick={previewing ? stopPreview : preview}>
      {#if previewing}<Square size={14} aria-hidden="true" />{:else}<Volume2 size={14} aria-hidden="true" />{/if}
    </button>
  </div>
  {#if selectedVoice}
    <div class="svadmin-ai-voice-selector__selected grid gap-0.5 rounded-md bg-muted px-2.5 py-2" aria-live="polite">
      <strong class="text-xs">{selectedVoice.name}</strong>
      <span class="text-[0.69rem] text-muted-foreground">{[selectedVoice.language, selectedVoice.provider, selectedVoice.local ? 'Local' : undefined].filter(Boolean).join(' · ')}</span>
      {#if selectedVoice.description}<p class="mt-1 mb-0 text-[0.69rem] leading-[1.45] text-muted-foreground">{selectedVoice.description}</p>{/if}
    </div>
  {/if}
  {@render children?.()}
</section>

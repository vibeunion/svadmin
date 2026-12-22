<script lang="ts">
  import { onMount } from 'svelte';
  import type { CopilotSpeechConfig } from '../structured-slot-composer.js';
  import { cn } from '../utils.js';

  type Props = {
    onresult?: (text: string) => void;
    onstart?: () => void;
    onend?: () => void;
    speechConfig?: CopilotSpeechConfig;
    class?: string;
    label?: string;
  };
  let { onresult, onstart, onend, speechConfig, class: className = '', label = 'Voice input' }: Props = $props();
  let internalListening = $state(false);
  let browserSupported = $state(true);

  const isCustomStt = $derived(typeof speechConfig?.onRecordingChange === 'function');
  const listening = $derived(isCustomStt ? Boolean(speechConfig?.recording) : internalListening);
  const supported = $derived(isCustomStt ? !speechConfig?.disabled : browserSupported && !speechConfig?.disabled);

  type Recognition = {
    lang?: string;
    start(): void;
    stop(): void;
    onstart: (() => void) | null;
    onend: (() => void) | null;
    onerror: (() => void) | null;
    onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  };
  let recognition = $state<Recognition | null>(null);

  onMount(() => {
    if (typeof speechConfig?.onRecordingChange === 'function') return;
    const ctor =
      (globalThis as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition })
        .SpeechRecognition ??
      (globalThis as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition;
    if (!ctor) {
      browserSupported = false;
      return;
    }
    const instance = new ctor();
    if (speechConfig?.lang) instance.lang = speechConfig.lang;
    recognition = instance;
    instance.onstart = () => {
      internalListening = true;
      onstart?.();
    };
    instance.onend = () => {
      internalListening = false;
      onend?.();
    };
    instance.onerror = () => {
      internalListening = false;
      onend?.();
    };
    instance.onresult = (event) => {
      const text = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join('');
      if (text) {
        onresult?.(text);
        speechConfig?.onTranscript?.(text);
      }
    };
    return () => {
      recognition?.stop();
      recognition = null;
    };
  });

  function toggle(): void {
    if (isCustomStt) {
      const next = !speechConfig?.recording;
      speechConfig?.onRecordingChange?.(next);
      if (next) onstart?.();
      else onend?.();
      return;
    }
    if (!recognition) return;
    if (internalListening) recognition.stop();
    else recognition.start();
  }
</script>

<button
  type="button"
  class={cn('svadmin-ai__button svadmin-ai__button--ghost', className)}
  aria-label={supported ? label : `${label} unavailable`}
  aria-pressed={listening}
  data-testid={isCustomStt ? 'copilot-custom-speech-trigger' : 'copilot-voice-input'}
  disabled={!supported}
  onclick={toggle}
>{listening ? '■ Stop' : '🎙 Voice'}</button>

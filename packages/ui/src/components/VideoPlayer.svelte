<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { cn } from '../utils.js';

  export interface VideoTrack {
    src: string;
    kind: 'subtitles' | 'captions' | 'chapters' | 'metadata' | 'descriptions';
    label?: string;
    language?: string;
    default?: boolean;
  }

  interface Props {
    src: string;
    poster?: string;
    title?: string;
    media?: 'video' | 'audio';
    autoplay?: boolean;
    muted?: boolean;
    loop?: boolean;
    playsinline?: boolean;
    tracks?: VideoTrack[];
    aspectRatio?: string;
    class?: string;
    onready?: (element: HTMLElement) => void;
    onerror?: (message: string) => void;
  }

  let {
    src,
    poster,
    title,
    media = 'video',
    autoplay = false,
    muted = false,
    loop = false,
    playsinline = true,
    tracks = [],
    aspectRatio = '16 / 9',
    class: className = '',
    onready,
    onerror,
  }: Props = $props();

  let player = $state<HTMLElement | null>(null);
  let ready = $state(false);
  let error = $state('');

  function reportError(event: Event) {
    const detail = (event as CustomEvent<{ message?: string }>).detail;
    error = detail?.message ?? 'Video playback failed.';
    onerror?.(error);
  }

  onMount(() => {
    let active = true;
    Promise.all([
      import('vidstack/player'),
      import('vidstack/player/layouts/default'),
      import('vidstack/player/styles/default/theme.css'),
      import('vidstack/player/styles/default/layouts/video.css'),
    ]).then(() => {
      if (!active) return;
      ready = true;
      requestAnimationFrame(() => {
        if (!player) return;
        player.addEventListener('error', reportError);
        onready?.(player);
      });
    }).catch((cause: unknown) => {
      if (!active) return;
      error = cause instanceof Error ? cause.message : 'Video player failed to load.';
      onerror?.(error);
    });

    return () => {
      active = false;
      player?.removeEventListener('error', reportError);
    };
  });

  onDestroy(() => {
    player?.removeEventListener('error', reportError);
  });
</script>

<figure
  class={cn(
    'svadmin-video-player m-0 grid w-full gap-2 overflow-hidden rounded-[var(--radius)] border border-border bg-card [&_media-player]:w-full [&_media-player]:[--media-border-radius:var(--radius)] [&_media-player]:[--media-brand:var(--primary)] [&_media-player]:[--media-focus-ring-color:var(--ring)]',
    className,
  )}
  data-media={media}
>
  {#if ready}
    <media-player
      bind:this={player}
      {title}
      {src}
      {poster}
      {autoplay}
      {muted}
      {loop}
      {playsinline}
      crossorigin
      style={media === 'video' ? `aspect-ratio:${aspectRatio};width:100%;` : 'width:100%;'}
    >
      <media-provider>
        {#if poster}<media-poster src={poster} alt={title ?? ''}></media-poster>{/if}
        {#each tracks as track (track.src)}
          <track
            src={track.src}
            kind={track.kind}
            label={track.label}
            srclang={track.language}
            default={track.default}
          />
        {/each}
      </media-provider>
      {#if media === 'video'}
        <media-video-layout></media-video-layout>
      {:else}
        <media-audio-layout></media-audio-layout>
      {/if}
    </media-player>
  {:else}
    <div class="svadmin-video-player__fallback w-full bg-muted" style={media === 'video' ? `aspect-ratio:${aspectRatio};` : ''}>
      {#if media === 'video'}
        <!-- svelte-ignore a11y_media_has_caption -->
        <video class="block h-full w-full" controls {src} {poster} aria-label={title}></video>
      {:else}
        <audio class="block h-full w-full" controls {src} aria-label={title}></audio>
      {/if}
    </div>
  {/if}
  {#if error}
    <p class="svadmin-video-player__error m-0 px-3 pb-3 text-[length:var(--svadmin-text-label,0.875rem)] text-destructive" role="alert">{error}</p>
  {/if}
</figure>

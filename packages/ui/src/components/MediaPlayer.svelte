<script lang="ts">
  import { cn } from '../utils.js';

  interface Props {
    src: string;
    media?: 'video' | 'audio';
    poster?: string;
    title?: string;
    description?: string;
    controls?: boolean;
    autoplay?: boolean;
    loop?: boolean;
    muted?: boolean;
    playsinline?: boolean;
    preload?: 'none' | 'metadata' | 'auto';
    /** CSS aspect ratio for video, e.g. `16 / 9`. */
    aspectRatio?: string;
    /**
     * `auto` loads HLS only for `.m3u8` sources, `native` always uses the
     * browser element, and `hls` forces the HLS engine for video sources.
     */
    format?: 'auto' | 'native' | 'hls';
    hlsConfig?: Record<string, unknown>;
    class?: string;
    ontimeupdate?: (event: Event) => void;
    onended?: (event: Event) => void;
    onerror?: (message: string) => void;
  }

  let {
    src,
    media = 'video',
    poster,
    title,
    description,
    controls = true,
    autoplay = false,
    loop = false,
    muted = false,
    playsinline = true,
    preload = 'metadata',
    aspectRatio = '16 / 9',
    format = 'auto',
    hlsConfig,
    class: className = '',
    ontimeupdate,
    onended,
    onerror,
  }: Props = $props();

  let video = $state<HTMLVideoElement | null>(null);
  let hls = $state<{ destroy: () => void } | null>(null);
  let hlsError = $state('');

  const isHlsSource = $derived(media === 'video' && (format === 'hls' || (format === 'auto' && /\.m3u8(?:$|[?#])/i.test(src))));

  $effect(() => {
    const element = video;
    const url = src;
    const enabled = isHlsSource;
    let active = true;
    let dispose: (() => void) | undefined;

    hlsError = '';

    if (!element || !enabled) return;
    const target = element;

    async function attach() {
      if (target.canPlayType('application/vnd.apple.mpegurl')) {
        target.src = url;
        return;
      }
      try {
        const module = await import('hls.js');
        if (!active) return;
        const Hls = module.default;
        if (!Hls.isSupported()) {
          hlsError = 'HLS is not supported in this browser.';
          onerror?.(hlsError);
          return;
        }
        const instance = new Hls(hlsConfig as never);
        instance.loadSource(url);
        instance.attachMedia(target);
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          hlsError = data.details;
          onerror?.(data.details);
        });
        hls = instance;
        dispose = () => {
          instance.destroy();
          if (hls === instance) hls = null;
        };
      } catch {
        if (!active) return;
        hlsError = 'HLS engine failed to load.';
        onerror?.(hlsError);
      }
    }

    void attach();

    return () => {
      active = false;
      dispose?.();
    };
  });
</script>

<figure
  class={cn('svadmin-media-player m-0 grid gap-2 rounded-[4px] border border-border bg-card p-2 text-card-foreground', className)}
  data-slot="media-player"
  data-media={media}
>
  {#if media === 'video'}
    <div class="svadmin-media-player__stage overflow-hidden rounded-[2px] bg-muted" style={`aspect-ratio: ${aspectRatio};`}>
      <video
        bind:this={video}
        class="svadmin-media-player__video block h-full w-full object-contain"
        src={isHlsSource ? undefined : src}
        {poster}
        {controls}
        autoplay={autoplay}
        {loop}
        {muted}
        {playsinline}
        {preload}
        aria-label={title}
        ontimeupdate={ontimeupdate}
        onended={onended}
      ></video>
      {#if hlsError}
        <p class="svadmin-media-player__error mt-2 mb-0 text-[13px] text-destructive" role="alert">{hlsError}</p>
      {/if}
    </div>
  {:else}
    <div class="svadmin-media-player__audio-stage p-1">
      <audio
        class="svadmin-media-player__audio w-full"
        {src}
        {controls}
        autoplay={autoplay}
        {loop}
        {muted}
        {preload}
        aria-label={title}
        ontimeupdate={ontimeupdate}
        onended={onended}
      ></audio>
    </div>
  {/if}

  {#if title || description}
    <figcaption class="svadmin-media-player__caption grid gap-0.5 px-1">
      {#if title}<span class="svadmin-media-player__title text-sm font-semibold text-foreground">{title}</span>{/if}
      {#if description}<span class="svadmin-media-player__description text-[13px] text-muted-foreground">{description}</span>{/if}
    </figcaption>
  {/if}
</figure>
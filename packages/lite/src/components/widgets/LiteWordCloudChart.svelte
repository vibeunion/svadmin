<script lang="ts">
  export interface LiteWordCloudDatum {
    text: string;
    weight: number;
    color?: string;
  }

  interface Props {
    title?: string;
    words?: LiteWordCloudDatum[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Word cloud', words = [], emptyText = 'No data', class: className = '' }: Props = $props();

  const palette = ['#165DFF', '#FF7D00', '#00B42A', '#F53F3F', '#8B5CF6'];
  const peak = $derived(Math.max(1, ...words.map((word) => word.weight)));
  const fontSize = $derived((weight: number) => 12 + (weight / peak) * 16);
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="word-cloud">
  <h2>{title}</h2>
  {#if words.length === 0}
    <p>{emptyText}</p>
  {:else}
    <p class="lite-word-cloud">
      {#each words as word, index (word.text + index)}
        <span
          class="lite-word-cloud__word"
          style:font-size={`${fontSize(word.weight)}px`}
          style:color={word.color ?? palette[index % palette.length]}
          style:font-weight={fontSize(word.weight) >= 22 ? 600 : 500}
        >{word.text}</span>
      {/each}
    </p>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Word</th><th>Weight</th></tr>
      </thead>
      <tbody>
        {#each words as word (word.text)}
          <tr><td>{word.text}</td><td>{word.weight}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>
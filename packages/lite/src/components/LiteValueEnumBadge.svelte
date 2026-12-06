<script lang="ts">
  export interface LiteValueEnumOption {
    text: string;
    status?: 'Success' | 'Processing' | 'Error' | 'Warning' | 'Default' | string;
  }

  interface Props {
    value: unknown;
    valueEnum?: Record<string, LiteValueEnumOption | string>;
    class?: string;
  }

  let { value, valueEnum = {}, class: className = '' }: Props = $props();

  const resolved = $derived.by(() => {
    const rawKey = value == null ? '' : String(value);
    const entry = valueEnum[rawKey];
    if (!entry) return { text: rawKey || '—', status: 'Default' };
    if (typeof entry === 'string') return { text: entry, status: 'Default' };
    return { text: entry.text ?? rawKey, status: entry.status ?? 'Default' };
  });

  function dotColor(status: string): string {
    switch (status) {
      case 'Success': return '#00B42A';
      case 'Processing': return '#165DFF';
      case 'Warning': return '#FF7D00';
      case 'Error': return '#F53F3F';
      default: return '#86909C';
    }
  }
</script>

<span
  class="lite-value-enum-badge {className}"
  data-status={resolved.status}
  style="display:inline-block;font-size:12px;"
>
  <span
    aria-hidden="true"
    style={`display:inline-block;width:6px;height:6px;border-radius:999px;margin-right:6px;vertical-align:middle;background:${dotColor(resolved.status)};`}
  ></span>
  <span>{resolved.text}</span>
</span>

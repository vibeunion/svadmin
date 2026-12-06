<script lang="ts">
  import SpaceCompact from '../../src/components/SpaceCompact.svelte';
  import { Select } from '../../src/components/ui/select/index.js';
  import { Input } from '../../src/components/ui/input/index.js';
  import { Button } from '../../src/components/ui/button/index.js';

  interface Props {
    direction?: 'horizontal' | 'vertical';
    block?: boolean;
  }

  let { direction = 'horizontal', block = false }: Props = $props();
</script>

<SpaceCompact {direction} {block}>
  <Select>
    <option value="https">https://</option>
    <option value="http">http://</option>
  </Select>
  <Input placeholder="example.com" />
  <Button>Go</Button>
</SpaceCompact>

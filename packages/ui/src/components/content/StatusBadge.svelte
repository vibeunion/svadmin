<script lang="ts">
  import { Badge } from '../ui/badge/index.js';
  import { productStatusRecipe as productStatus, type ProductStatusClassNames } from '../../recipes.js';
  export type Status = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  interface Props {
    status: Status;
    label?: string;
    class?: string;
    classNames?: ProductStatusClassNames;
  }
  let { status, label = status, class: className = '', classNames }: Props = $props();
  const styles = $derived(productStatus({ status, classNames }));
</script>

<Badge variant="outline" data-svadmin-status={status} class={styles.root + ' ' + className}>{label}</Badge>

<script lang="ts">
  import NumericInput, {
    type NumericInputControlsMode,
    type NumericInputMode,
  } from './NumericInput.svelte';
  import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';
  import type { ControlVariant } from './component-config.js';
  import type { NumericInputLocale } from './numeric-format.js';

  interface Props {
    value?: number | null | undefined;
    locale?: NumericInputLocale | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    minString?: string | undefined;
    maxString?: string | undefined;
    stepString?: string | undefined;
    precision?: number | undefined;
    controls?: boolean | undefined;
    controlsMode?: NumericInputControlsMode | undefined;
    formatter?: ((value: string) => string) | undefined;
    parser?: ((displayValue: string) => string) | undefined;
    prefix?: string | undefined;
    suffix?: string | undefined;
    stringMode?: boolean | undefined;
    stringValue?: string | null | undefined;
    onstringchange?: ((value: string | null) => void) | undefined;
    id?: string | undefined;
    name?: string | undefined;
    placeholder?: string | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    readonly?: boolean | undefined;
    variant?: ControlVariant | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: number | null) => void) | undefined;
  }

  let {
    value = $bindable(null),
    stringValue = $bindable(null),
    ...props
  }: Props = $props();
</script>

<NumericInput {...props} bind:value bind:stringValue mode={'number' satisfies NumericInputMode} />

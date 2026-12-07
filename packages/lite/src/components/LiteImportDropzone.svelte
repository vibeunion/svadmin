<script lang="ts">
  interface Props {
    title?: string;
    name?: string;
    accept?: string;
    multiple?: boolean;
    required?: boolean;
    templateUrl?: string;
    description?: string;
    class?: string;
  }

  let {
    title = 'Import files',
    name = 'files',
    accept = '',
    multiple = true,
    required = false,
    templateUrl = '',
    description = '',
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="import-dropzone">
  <label for={name}>{title}{#if required}<span class="required">*</span>{/if}</label>
  {#if description}<p class="lite-muted">{description}</p>{/if}
  <input id={name} type="file" {name} {multiple} {required} accept={accept || undefined} class="lite-input" />
  {#if templateUrl}<a href={templateUrl}>Download template</a>{/if}
</div>
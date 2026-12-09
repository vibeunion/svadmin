import type { Component, ComponentProps } from 'svelte';
import FileUploadBase from './FileUpload.svelte';

type FileUploadProps = ComponentProps<typeof FileUploadBase>;

const UploadDragger = ((anchorOrPayload: unknown, props: FileUploadProps = {} as FileUploadProps) => {
  const proxiedProps = new Proxy(props ?? ({} as FileUploadProps), {
    get(target, key, receiver) {
      const val = Reflect.get(target, key, receiver);
      if (key === 'drag' && val === undefined) return true;
      return val;
    },
    has(target, key) {
      return key === 'drag' || key in target;
    },
  });
  return (FileUploadBase as unknown as (a: unknown, p: FileUploadProps) => unknown)(
    anchorOrPayload,
    proxiedProps,
  );
}) as unknown as Component<FileUploadProps>;

type FileUploadComponent = Component<FileUploadProps>;

export const Upload: FileUploadComponent & {
  Dragger: Component<FileUploadProps>;
} = Object.assign(FileUploadBase as FileUploadComponent, {
  Dragger: UploadDragger,
});

export const FileUpload: typeof Upload = Upload;

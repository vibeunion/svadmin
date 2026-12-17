import type { Component, ComponentProps } from 'svelte';
import {
  Skeleton as SkeletonBase,
  Avatar as SkeletonAvatar,
  Button as SkeletonButton,
  Input as SkeletonInput,
  Table as SkeletonTable,
  Form as SkeletonForm,
} from './ui/skeleton/index.js';
import SkeletonImage from './SkeletonImage.svelte';
import SkeletonNode from './SkeletonNode.svelte';

type SkeletonBaseProps = ComponentProps<typeof SkeletonBase>;

const SkeletonText = ((anchorOrPayload: unknown, props: SkeletonBaseProps = {} as SkeletonBaseProps) => {
  const proxiedProps = new Proxy(props ?? ({} as SkeletonBaseProps), {
    get(target, key, receiver) {
      const val = Reflect.get(target, key, receiver);
      if (key === 'text' && val === undefined) return true;
      return val;
    },
    has(target, key) {
      return key === 'text' || key in target;
    },
  });
  return (SkeletonBase as unknown as (a: unknown, p: SkeletonBaseProps) => unknown)(
    anchorOrPayload,
    proxiedProps,
  );
}) as unknown as Component<SkeletonBaseProps, Record<string, never>, 'ref'>;

export const Skeleton = Object.assign(SkeletonBase, {
  Text: SkeletonText,
  Shape: SkeletonNode,
  Image: SkeletonImage,
  Node: SkeletonNode,
  Avatar: SkeletonAvatar,
  Button: SkeletonButton,
  Input: SkeletonInput,
  Table: SkeletonTable,
  Form: SkeletonForm,
});

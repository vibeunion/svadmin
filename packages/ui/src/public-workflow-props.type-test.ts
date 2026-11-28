import type {
  AutoFormProps,
  AutoTableProps,
  LayoutProps,
  PageContainerProps,
  QueryFilterProps,
} from './index.js';

const tableProps: Pick<AutoTableProps, 'resourceName' | 'selectable' | 'showRefresh'> = {
  resourceName: 'orders',
  selectable: true,
  showRefresh: true,
};

const formProps: Pick<AutoFormProps, 'resourceName' | 'mode' | 'columns'> = {
  resourceName: 'orders',
  mode: 'edit',
  columns: 2,
};

const layoutProps: Pick<LayoutProps, 'title' | 'routeMode'> = {
  title: 'Admin',
  routeMode: 'auto',
};

const pageProps: Pick<PageContainerProps, 'title' | 'contentWidth'> = {
  title: 'Orders',
  contentWidth: 'fixed',
};

const filterProps: Pick<QueryFilterProps, 'cols' | 'layout'> = {
  cols: 3,
  layout: 'horizontal',
};

export const publicWorkflowProps = {
  tableProps,
  formProps,
  layoutProps,
  pageProps,
  filterProps,
};

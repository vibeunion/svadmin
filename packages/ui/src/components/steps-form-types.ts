import type { FieldDefinition } from '@svadmin/core';

export interface StepDef {
  title: string;
  description?: string;
  icon?: string;
  fields: string[];
  fieldDefinitions?: FieldDefinition[];
}

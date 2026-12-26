// Consolidated parity & late-horizon component re-exports keeping packages/ui/src/index.ts comfortably below 750 lines.
export { default as LightFilter } from './components/LightFilter.svelte';
export type { LightFilterProps } from './components/LightFilter.svelte';
export type { LightFilterItem, LightFilterOption } from './components/light-filter-types.js';
export { default as LockScreen, default as ScreenLock } from './components/LockScreen.svelte';
export type { LockScreenUser } from './components/LockScreen.svelte';
export { default as GlobalShortcuts } from './components/GlobalShortcuts.svelte';
export type { ShortcutItem } from './components/GlobalShortcuts.svelte';
export { default as Ribbon, default as BadgeRibbon } from './components/Ribbon.svelte';
export type { RibbonProps, RibbonPlacement } from './components/Ribbon.svelte';
export { default as FloatButtonGroup } from './components/FloatButtonGroup.svelte';
export type { FloatButtonGroupProps, FloatButtonPosition, FloatButtonShape } from './components/FloatButtonGroup.svelte';
export { default as ProSkeleton } from './components/ProSkeleton.svelte';
export type { ProSkeletonProps, ProSkeletonType } from './components/ProSkeleton.svelte';
export { default as TrendIndicator, default as Trend, type TrendIndicatorProps } from './components/TrendIndicator.svelte';
export { default as VirtualTreeSelect, type VirtualTreeSelectProps, type VirtualTreeNode } from './components/VirtualTreeSelect.svelte';
export { default as MetricGrid, default as DashboardMetricGrid, type MetricGridProps } from './components/MetricGrid.svelte';
export { default as VirtualList, type VirtualListProps } from './components/VirtualList.svelte';
export { default as UnsavedChangesGuard, default as UnsavedChangesModal, type UnsavedChangesGuardProps } from './components/UnsavedChangesGuard.svelte';
export { default as KpiCard, type KpiCardProps } from './components/KpiCard.svelte';
export { default as JsonViewer, type JsonViewerProps } from './components/JsonViewer.svelte';
export { default as ResultPage, type ResultPageProps, type ResultStatus } from './components/ResultPage.svelte';
export { default as WatermarkContainer, default as AntiTamperWatermark, type WatermarkContainerProps } from './components/WatermarkContainer.svelte';
export { default as ContextMenu, type ContextMenuProps, type ContextMenuItem } from './components/ContextMenu.svelte';
export { default as TextDiffViewer, default as DiffViewer, type TextDiffViewerProps, type DiffViewMode } from './components/TextDiffViewer.svelte';
/** 兼容向导步骤条；新页面优先使用 `Steps` 或 `StepsForm`。 */
export { default as StepWizard, type StepWizardProps, type StepWizardItem, type StepWizardStatus } from './components/StepWizard.svelte';
/** 兼容工作流步骤条；新页面优先使用 `Steps` 或 `WorkspaceStageStepper`。 */
export { default as WorkflowStepper, type WorkflowStepperProps, type WorkflowStepItem, type WorkflowStepStatus } from './components/WorkflowStepper.svelte';
export { default as ColumnVisibilityDrawer, type ColumnVisibilityDrawerProps } from './components/ColumnVisibilityDrawer.svelte';
export { default as ColumnFilterBuilder, type ColumnFilterBuilderProps } from './components/ColumnFilterBuilder.svelte';
export { default as KeyboardShortcutsModal, type KeyboardShortcutsModalProps, type KeyboardShortcutEntry } from './components/KeyboardShortcutsModal.svelte';
export { default as QueryBuilder, default as AdvancedQueryBuilder, type QueryBuilderProps, type QueryGroup, type QueryRule, type QueryField, type LogicalOperator, type ComparisonOperator } from './components/QueryBuilder.svelte';
export { default as FilterTagBar, type FilterTagBarProps, type FilterTagItem, type SavedPresetView } from './components/FilterTagBar.svelte';
export { default as BatchEditModal, default as BatchEditorModal, type BatchEditModalProps, type BatchEditChange, type BatchFieldOption } from './components/BatchEditModal.svelte';
export {
  default as NotificationDrawer,
  default as GlobalNoticeDrawer,
  type NotificationDrawerProps,
  type NotificationItem as NotificationDrawerItem,
  type NotificationAction,
  type NotificationCategory,
} from './components/NotificationDrawer.svelte';
export { default as TableToolbar, default as SearchTableToolbar, type TableToolbarProps } from './components/TableToolbar.svelte';
export { default as DigitRangeInput, type DigitRangeValue } from './components/DigitRangeInput.svelte';
export { default as DigitRangeField } from './components/fields/DigitRangeField.svelte';
export { default as OverflowList } from './components/OverflowList.svelte';
export { default as CheckCardGroup, type CheckCardGroupProps, type CheckCardOption, type CheckCardGroupBreakpoints } from './components/CheckCardGroup.svelte';
export { default as StatisticCardGroup, type StatisticCardGroupProps } from './components/StatisticCardGroup.svelte';
export { default as Splitter } from './components/Splitter.svelte';
export { default as SplitterPanel } from './components/SplitterPanel.svelte';
export { default as Masonry, type MasonryBreakpoints } from './components/Masonry.svelte';
export { default as ImagePreviewGroup } from './components/ImagePreviewGroup.svelte';

// Horizon-39 Enterprise B2B pure-Tailwind zero-<style> parity controls (DropdownButton, CheckableTag, StatisticTimer value exports live in wave29-exports.ts)
export type {
  CheckableTagProps,
  CheckableTagSize,
  CheckableTagTone,
} from './components/CheckableTag.svelte';
export {
  default as CheckTagGroup,
  type CheckTagGroupProps,
  type CheckTagOption,
} from './components/CheckTagGroup.svelte';
export type {
  DropdownButtonAlign,
  DropdownButtonMenuItem,
  DropdownButtonProps,
  DropdownButtonSize,
  DropdownButtonType,
} from './components/DropdownButton.svelte';
export {
  computeStatisticTimerSnapshot,
  type StatisticTimerFormatInput,
  type StatisticTimerProps,
  type StatisticTimerSnapshot,
  type StatisticTimerStatus,
  type StatisticTimerType,
} from './components/StatisticTimer.svelte';

// Horizon-40 Enterprise UI & ProForm parity exports (Compact, DescriptionsItem, ProFormMentions, ProFormCheckTagGroup & period pickers)
export { default as Compact } from './components/SpaceCompact.svelte';
export { default as DescriptionsItem } from './components/ProDescriptionsItem.svelte';
export {
  default as ProFormMentions,
  type ProFormMentionsProps,
} from './components/pro-form/ProFormMentions.svelte';
export {
  default as ProFormCheckTagGroup,
  type ProFormCheckTagGroupProps,
} from './components/pro-form/ProFormCheckTagGroup.svelte';
export {
  default as ProFormMonthPicker,
  type ProFormMonthPickerProps,
} from './components/pro-form/ProFormMonthPicker.svelte';
export {
  default as ProFormQuarterPicker,
  type ProFormQuarterPickerProps,
} from './components/pro-form/ProFormQuarterPicker.svelte';
export {
  default as ProFormYearPicker,
  type ProFormYearPickerProps,
} from './components/pro-form/ProFormYearPicker.svelte';
export {
  default as ProFormWeekPicker,
  type ProFormWeekPickerProps,
} from './components/pro-form/ProFormWeekPicker.svelte';

// Horizon-41 Enterprise UI & ProForm parity exports (StatisticDivider, BetaSchemaForm/SchemaForm, ProFormPercent, ProFormAutoComplete, ProFormRangeSlider, ProFormCheckCardGroup & Group aliases)
export {
  default as StatisticDivider,
  type StatisticDividerProps,
} from './components/StatisticDivider.svelte';
export {
  default as BetaSchemaForm,
  default as SchemaForm,
  type BetaSchemaFormProps,
} from './components/BetaSchemaForm.svelte';
export {
  default as ProFormPercent,
  type ProFormPercentProps,
} from './components/pro-form/ProFormPercent.svelte';
export {
  default as ProFormAutoComplete,
  type ProFormAutoCompleteProps,
} from './components/pro-form/ProFormAutoComplete.svelte';
export {
  default as ProFormRangeSlider,
  type ProFormRangeSliderProps,
} from './components/pro-form/ProFormRangeSlider.svelte';
export {
  default as ProFormCheckCardGroup,
  type ProFormCheckCardGroupProps,
} from './components/pro-form/ProFormCheckCardGroup.svelte';
export { default as ProFormCheckboxGroup } from './components/pro-form/ProFormCheckbox.svelte';
export { default as ProFormRadioGroup } from './components/pro-form/ProFormRadio.svelte';

// Horizon-42 Enterprise UI & ProForm parity exports (AlertBanner, ProFormPhone, ProFormInputPair, ProFormJson, ProFormCode & range/search aliases)
export {
  default as AlertBanner,
  type AlertBannerProps,
  type AlertBannerTone,
} from './components/AlertBanner.svelte';
export {
  default as ProFormPhone,
  type ProFormPhoneProps,
  type ProFormPhoneValue,
  type ProFormPhoneObjectValue,
} from './components/pro-form/ProFormPhone.svelte';
export {
  default as ProFormInputPair,
  type ProFormInputPairProps,
} from './components/pro-form/ProFormInputPair.svelte';
export {
  default as ProFormJson,
  type ProFormJsonProps,
} from './components/pro-form/ProFormJson.svelte';
export {
  default as ProFormCode,
  type ProFormCodeProps,
} from './components/pro-form/ProFormCode.svelte';
export { default as ProFormSearchSelect } from './components/pro-form/ProFormSelect.svelte';
export { default as ProFormDateRange } from './components/pro-form/ProFormDateRangePicker.svelte';
export { default as ProFormDateTimeRange } from './components/pro-form/ProFormDateTimeRangePicker.svelte';
export { default as ProFormTimeRange } from './components/pro-form/ProFormTimeRangePicker.svelte';

// Horizon-43 Enterprise UI & ProForm parity exports (SecretInput, KeyValueInput, CronInput, ProFormSecret, ProFormKeyValue, ProFormCron & Segmented/BadgeRibbon/TagInput aliases)
export {
  default as SecretInput,
  maskSecretPreview,
  type SecretInputProps,
} from './components/SecretInput.svelte';
export {
  default as KeyValueInput,
  type KeyValueEntry,
  type KeyValueInputProps,
} from './components/KeyValueInput.svelte';
export {
  default as CronInput,
  DEFAULT_CRON_PRESETS,
  validatePosixCron5,
  type CronInputProps,
  type CronPresetOption,
  type CronValidationResult,
} from './components/CronInput.svelte';
export {
  default as ProFormSecret,
  type ProFormSecretProps,
} from './components/pro-form/ProFormSecret.svelte';
export {
  default as ProFormKeyValue,
  type ProFormKeyValueProps,
} from './components/pro-form/ProFormKeyValue.svelte';
export {
  default as ProFormCron,
  type ProFormCronProps,
} from './components/pro-form/ProFormCron.svelte';
export { default as Segmented } from './components/SegmentedControl.svelte';
export { default as TagInput } from './components/TagsInput.svelte';

// Horizon-44 Enterprise UI & ProForm parity exports (CidrInput, DurationInput, SemverInput, ProFormCidr, ProFormDuration, ProFormSemver & ProFormColor alias)
export {
  default as CidrInput,
  DEFAULT_CIDR_PRESETS,
  parseCidrBlock,
  type CidrAddressScope,
  type CidrInputProps,
  type CidrIpVersion,
  type CidrPresetOption,
  type CidrValidationResult,
} from './components/CidrInput.svelte';
export {
  default as DurationInput,
  DEFAULT_DURATION_PRESETS,
  DURATION_UNIT_MULTIPLIERS,
  formatDurationCanonical,
  parseDurationToMs,
  type DurationInputProps,
  type DurationPresetOption,
  type DurationUnit,
} from './components/DurationInput.svelte';
export {
  default as SemverInput,
  bumpSemverTag,
  parseSemverTag,
  type SemverBumpPart,
  type SemverInputProps,
  type SemverReleaseChannel,
  type SemverValidationResult,
} from './components/SemverInput.svelte';
export {
  default as ProFormCidr,
  type ProFormCidrProps,
} from './components/pro-form/ProFormCidr.svelte';
export {
  default as ProFormDuration,
  type ProFormDurationProps,
} from './components/pro-form/ProFormDuration.svelte';
export {
  default as ProFormSemver,
  type ProFormSemverProps,
} from './components/pro-form/ProFormSemver.svelte';
export { default as ProFormColor } from './components/pro-form/ProFormColorPicker.svelte';

// Horizon-45 Enterprise UI & ProForm parity exports (ByteSizeInput, EndpointInput, SlugInput, ProFormByteSize, ProFormEndpoint, ProFormSlug & ProFormNumber/ProFormUpload aliases)
export {
  default as ByteSizeInput,
  BYTE_SIZE_MULTIPLIERS_IEC,
  BYTE_SIZE_MULTIPLIERS_SI,
  DEFAULT_BYTE_SIZE_PRESETS,
  formatByteSizeCanonical,
  parseByteSizeToBytes,
  type ByteSizeBaseMode,
  type ByteSizeInputProps,
  type ByteSizePresetOption,
  type ByteSizeUnit,
} from './components/ByteSizeInput.svelte';
export {
  default as EndpointInput,
  DEFAULT_ENDPOINT_PRESETS,
  parseEndpointUrl,
  type EndpointHostSafety,
  type EndpointInputProps,
  type EndpointPresetOption,
  type EndpointScheme,
  type EndpointValidationResult,
  type ParseEndpointOptions,
} from './components/EndpointInput.svelte';
export {
  default as SlugInput,
  DEFAULT_RESERVED_SLUGS,
  normalizeSlugIdentifier,
  validateSlugIdentifier,
  type SlugInputProps,
  type SlugValidationOptions,
  type SlugValidationResult,
} from './components/SlugInput.svelte';
export {
  default as ProFormByteSize,
  type ProFormByteSizeProps,
} from './components/pro-form/ProFormByteSize.svelte';
export {
  default as ProFormEndpoint,
  type ProFormEndpointProps,
} from './components/pro-form/ProFormEndpoint.svelte';
export {
  default as ProFormSlug,
  type ProFormSlugProps,
} from './components/pro-form/ProFormSlug.svelte';
export { default as ProFormNumber } from './components/pro-form/ProFormDigit.svelte';
export { default as ProFormUpload } from './components/pro-form/ProFormUploadButton.svelte';

// Horizon-46 Enterprise UI & ProForm parity exports (PortRangeInput, TimezoneInput, RegexPatternInput, ProFormPortRange, ProFormTimezone, ProFormRegex & root ProFormOtp/Pin/Tags/TagInput/Transfer parity)
export {
  default as PortRangeInput,
  DEFAULT_PORT_RANGE_PRESETS,
  parsePortRangeSpec,
  type ParsePortRangeOptions,
  type PortRangeInputProps,
  type PortRangePresetOption,
  type PortRangeTier,
  type PortRangeValidationResult,
  type PortTransportProtocol,
} from './components/PortRangeInput.svelte';
export {
  default as TimezoneInput,
  DEFAULT_IANA_TIMEZONE_PRESETS,
  validateIanaTimezone,
  type TimezoneInputProps,
  type TimezonePresetOption,
  type TimezoneValidationResult,
} from './components/TimezoneInput.svelte';
export {
  default as RegexPatternInput,
  DEFAULT_REGEX_PATTERN_PRESETS,
  analyzeRegexPatternSafety,
  type RegexPatternInputProps,
  type RegexPatternPresetOption,
  type RegexSafetyAnalysisResult,
  type RegexSafetyPosture,
} from './components/RegexPatternInput.svelte';
export {
  default as ProFormPortRange,
  type ProFormPortRangeProps,
} from './components/pro-form/ProFormPortRange.svelte';
export {
  default as ProFormTimezone,
  type ProFormTimezoneProps,
} from './components/pro-form/ProFormTimezone.svelte';
export {
  default as ProFormRegex,
  type ProFormRegexProps,
} from './components/pro-form/ProFormRegex.svelte';
export {
  default as ProFormOtp,
  default as ProFormPin,
} from './components/pro-form/ProFormOtp.svelte';
export {
  default as ProFormTags,
  default as ProFormTagInput,
} from './components/pro-form/ProFormTags.svelte';
export { default as ProFormTransfer } from './components/pro-form/ProFormTransfer.svelte';
export {
  default as HttpHeaderInput,
  DEFAULT_HTTP_HEADER_PRESETS,
  isSensitiveHttpHeaderName,
  validateHttpHeadersList,
  validateHttpHeadersMap,
  type HttpHeaderEntry,
  type HttpHeaderInputProps,
  type HttpHeaderPresetOption,
  type HttpHeaderSecurityPosture,
  type HttpHeaderValidationResult,
} from './components/HttpHeaderInput.svelte';
export {
  default as LocaleCodeInput,
  DEFAULT_BCP47_LOCALE_PRESETS,
  validateBcp47LocaleTag,
  type LocaleCodeInputProps,
  type LocaleCodePresetOption,
  type LocaleValidationResult,
  type LocaleWritingDirection,
} from './components/LocaleCodeInput.svelte';
export {
  default as UrnResourceInput,
  DEFAULT_URN_RESOURCE_PRESETS,
  parseUrnResourceIdentifier,
  type UrnBlastRadiusTier,
  type UrnResourceInputProps,
  type UrnResourcePresetOption,
  type UrnResourceValidationResult,
} from './components/UrnResourceInput.svelte';
export {
  default as ProFormHttpHeaders,
  type ProFormHttpHeadersProps,
} from './components/pro-form/ProFormHttpHeaders.svelte';
export {
  default as ProFormLocaleCode,
  type ProFormLocaleCodeProps,
} from './components/pro-form/ProFormLocaleCode.svelte';
export {
  default as ProFormUrnResource,
  type ProFormUrnResourceProps,
} from './components/pro-form/ProFormUrnResource.svelte';
export {
  default as MimeTypeInput,
  DEFAULT_MIME_TYPE_PRESETS,
  parseMimeTypeSpec,
  type MimeSecurityPosture,
  type MimeTypeInputProps,
  type MimeTypePresetOption,
  type MimeTypeValidationResult,
} from './components/MimeTypeInput.svelte';
export {
  default as HashDigestInput,
  DEFAULT_HASH_DIGEST_PRESETS,
  validateHashDigestSpec,
  type HashDigestAlgorithm,
  type HashDigestInputProps,
  type HashDigestPresetOption,
  type HashDigestSecurityPosture,
  type HashDigestValidationResult,
} from './components/HashDigestInput.svelte';
export {
  default as CurrencyCodeInput,
  DEFAULT_ISO4217_CURRENCY_PRESETS,
  validateIso4217CurrencyCode,
  type CurrencyCodeInputProps,
  type CurrencyCodePresetOption,
  type CurrencyCodeValidationResult,
} from './components/CurrencyCodeInput.svelte';
export {
  default as ProFormMimeType,
  type ProFormMimeTypeProps,
} from './components/pro-form/ProFormMimeType.svelte';
export {
  default as ProFormHashDigest,
  type ProFormHashDigestProps,
} from './components/pro-form/ProFormHashDigest.svelte';
export {
  default as ProFormCurrencyCode,
  type ProFormCurrencyCodeProps,
} from './components/pro-form/ProFormCurrencyCode.svelte';

// Horizon-49: RFC 1123 HostnameInput, IEEE 1003.1 EnvVarNameInput & RFC 9535 JsonPathInput + ProForm wrappers.
export {
  default as HostnameInput,
  DEFAULT_HOSTNAME_PRESETS,
  validateHostnameSpec,
  type HostnameInputProps,
  type HostnamePresetOption,
  type HostnameSecurityPosture,
  type HostnameValidationResult,
  type ValidateHostnameOptions,
} from './components/HostnameInput.svelte';
export {
  default as EnvVarNameInput,
  DEFAULT_ENV_VAR_NAME_PRESETS,
  validateEnvVarNameSpec,
  type EnvVarNameInputProps,
  type EnvVarNamePresetOption,
  type EnvVarNameValidationResult,
  type EnvVarSecurityPosture,
  type ValidateEnvVarNameOptions,
} from './components/EnvVarNameInput.svelte';
export {
  default as JsonPathInput,
  DEFAULT_JSON_PATH_PRESETS,
  validateJsonPathSpec,
  type JsonPathInputProps,
  type JsonPathPresetOption,
  type JsonPathSecurityPosture,
  type JsonPathValidationResult,
} from './components/JsonPathInput.svelte';
export {
  default as ProFormHostname,
  type ProFormHostnameProps,
} from './components/pro-form/ProFormHostname.svelte';
export {
  default as ProFormEnvVarName,
  type ProFormEnvVarNameProps,
} from './components/pro-form/ProFormEnvVarName.svelte';
export {
  default as ProFormJsonPath,
  type ProFormJsonPathProps,
} from './components/pro-form/ProFormJsonPath.svelte';

// Horizon-50: IEEE 802 MacAddressInput, RFC 7519 JwtClaimsInspectorInput & LogFilterQueryInput + ProForm wrappers.
export {
  default as MacAddressInput,
  DEFAULT_MAC_ADDRESS_PRESETS,
  parseMacAddressSpec,
  type MacAddressInputProps,
  type MacAddressPosture,
  type MacAddressPresetOption,
  type MacAddressValidationResult,
} from './components/MacAddressInput.svelte';
export {
  default as JwtClaimsInspectorInput,
  DEFAULT_JWT_SAMPLE_PRESETS,
  inspectJwtStructureSpec,
  type JwtClaimsInspectorInputProps,
  type JwtPresetOption,
  type JwtSecurityPosture,
  type JwtStructureInspectionResult,
} from './components/JwtClaimsInspectorInput.svelte';
export {
  default as LogFilterQueryInput,
  DEFAULT_LOG_FILTER_PRESETS,
  parseLogFilterQuerySpec,
  type LogFilterPredicate,
  type LogFilterPresetOption,
  type LogFilterQueryInputProps,
  type LogFilterValidationResult,
  type LogQueryPosture,
} from './components/LogFilterQueryInput.svelte';
export {
  default as ProFormMacAddress,
  type ProFormMacAddressProps,
} from './components/pro-form/ProFormMacAddress.svelte';
export {
  default as ProFormJwtClaims,
  type ProFormJwtClaimsProps,
} from './components/pro-form/ProFormJwtClaims.svelte';
export {
  default as ProFormLogFilterQuery,
  type ProFormLogFilterQueryProps,
} from './components/pro-form/ProFormLogFilterQuery.svelte';
// Horizon-51: OciImageRefInput, K8sLabelSelectorInput & SshPublicKeyInput + ProForm wrappers.
export {
  default as OciImageRefInput,
  DEFAULT_OCI_IMAGE_PRESETS,
  parseOciImageRefSpec,
  type OciImagePinPosture,
  type OciImagePresetOption,
  type OciImageRefInputProps,
  type OciImageRefValidationResult,
} from './components/OciImageRefInput.svelte';
export {
  default as K8sLabelSelectorInput,
  DEFAULT_K8S_LABEL_SELECTOR_PRESETS,
  parseK8sLabelSelectorSpec,
  type K8sLabelRequirement,
  type K8sLabelSelectorInputProps,
  type K8sLabelSelectorPresetOption,
  type K8sLabelSelectorValidationResult,
  type K8sSelectorPosture,
} from './components/K8sLabelSelectorInput.svelte';
export {
  default as SshPublicKeyInput,
  DEFAULT_SSH_PUBLIC_KEY_PRESETS,
  inspectSshPublicKeySpec,
  type SshKeyStrengthPosture,
  type SshPublicKeyInputProps,
  type SshPublicKeyInspectionResult,
  type SshPublicKeyPresetOption,
} from './components/SshPublicKeyInput.svelte';
export {
  default as ProFormOciImageRef,
  type ProFormOciImageRefProps,
} from './components/pro-form/ProFormOciImageRef.svelte';
export {
  default as ProFormK8sLabelSelector,
  type ProFormK8sLabelSelectorProps,
} from './components/pro-form/ProFormK8sLabelSelector.svelte';
export {
  default as ProFormSshPublicKey,
  type ProFormSshPublicKeyProps,
} from './components/pro-form/ProFormSshPublicKey.svelte';
// Horizon-52: SpiffeIdInput, PgConnectionUriInput & IbanAccountInput + ProForm wrappers.
export {
  default as SpiffeIdInput,
  DEFAULT_SPIFFE_ID_PRESETS,
  parseSpiffeIdSpec,
  type SpiffeIdInputProps,
  type SpiffeIdPosture,
  type SpiffeIdPresetOption,
  type SpiffeIdValidationResult,
} from './components/SpiffeIdInput.svelte';
export {
  default as PgConnectionUriInput,
  DEFAULT_PG_CONNECTION_URI_PRESETS,
  inspectPgConnectionUriSpec,
  type PgConnectionPosture,
  type PgConnectionUriInputProps,
  type PgConnectionUriInspectionResult,
  type PgConnectionUriPresetOption,
} from './components/PgConnectionUriInput.svelte';
export {
  default as IbanAccountInput,
  DEFAULT_IBAN_ACCOUNT_PRESETS,
  validateIbanAccountSpec,
  type IbanAccountInputProps,
  type IbanAccountPresetOption,
  type IbanAccountValidationResult,
  type IbanValidationPosture,
} from './components/IbanAccountInput.svelte';
export {
  default as ProFormSpiffeId,
  type ProFormSpiffeIdProps,
} from './components/pro-form/ProFormSpiffeId.svelte';
export {
  default as ProFormPgConnectionUri,
  type ProFormPgConnectionUriProps,
} from './components/pro-form/ProFormPgConnectionUri.svelte';
export {
  default as ProFormIbanAccount,
  type ProFormIbanAccountProps,
} from './components/pro-form/ProFormIbanAccount.svelte';
// Horizon-53: K8sResourceQuantityInput, S3ObjectUriInput & DidIdentifierInput + ProForm wrappers.
export {
  default as K8sResourceQuantityInput,
  DEFAULT_K8S_RESOURCE_QUANTITY_PRESETS,
  parseK8sResourceQuantitySpec,
  type K8sResourceQuantityInputProps,
  type K8sResourceQuantityKind,
  type K8sResourceQuantityParseResult,
  type K8sResourceQuantityPosture,
  type K8sResourceQuantityPresetOption,
} from './components/K8sResourceQuantityInput.svelte';
export {
  default as S3ObjectUriInput,
  DEFAULT_S3_OBJECT_URI_PRESETS,
  parseS3ObjectUriSpec,
  type S3ObjectUriInputProps,
  type S3ObjectUriParseResult,
  type S3ObjectUriPosture,
  type S3ObjectUriPresetOption,
} from './components/S3ObjectUriInput.svelte';
export {
  default as DidIdentifierInput,
  DEFAULT_DID_IDENTIFIER_PRESETS,
  parseDidIdentifierSpec,
  type DidIdentifierInputProps,
  type DidIdentifierParseResult,
  type DidIdentifierPosture,
  type DidIdentifierPresetOption,
} from './components/DidIdentifierInput.svelte';
export {
  default as ProFormK8sResourceQuantity,
  type ProFormK8sResourceQuantityProps,
} from './components/pro-form/ProFormK8sResourceQuantity.svelte';
export {
  default as ProFormS3ObjectUri,
  type ProFormS3ObjectUriProps,
} from './components/pro-form/ProFormS3ObjectUri.svelte';
export {
  default as ProFormDidIdentifier,
  type ProFormDidIdentifierProps,
} from './components/pro-form/ProFormDidIdentifier.svelte';
// Horizon-54: CEL admission policy expression, Kafka/Redpanda topic-partition URI & RFC 7468 PEM certificate chain controls
export {
  default as CelPolicyExpressionInput,
  DEFAULT_CEL_POLICY_EXPRESSION_PRESETS,
  parseCelPolicyExpressionSpec,
  type CelPolicyExpressionInputProps,
  type CelPolicyExpressionParseResult,
  type CelPolicyExpressionPosture,
  type CelPolicyExpressionPresetOption,
} from './components/CelPolicyExpressionInput.svelte';
export {
  default as KafkaTopicPartitionUriInput,
  DEFAULT_KAFKA_TOPIC_PARTITION_URI_PRESETS,
  parseKafkaTopicPartitionUriSpec,
  type KafkaTopicPartitionUriInputProps,
  type KafkaTopicPartitionUriParseResult,
  type KafkaTopicPartitionUriPosture,
  type KafkaTopicPartitionUriPresetOption,
} from './components/KafkaTopicPartitionUriInput.svelte';
export {
  default as PemCertificateChainInput,
  DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS,
  inspectPemCertificateChainSpec,
  type PemCertificateChainInputProps,
  type PemCertificateChainInspectResult,
  type PemCertificateChainPosture,
  type PemCertificateChainPresetOption,
} from './components/PemCertificateChainInput.svelte';
export {
  default as ProFormCelPolicyExpression,
  type ProFormCelPolicyExpressionProps,
} from './components/pro-form/ProFormCelPolicyExpression.svelte';
export {
  default as ProFormKafkaTopicPartitionUri,
  type ProFormKafkaTopicPartitionUriProps,
} from './components/pro-form/ProFormKafkaTopicPartitionUri.svelte';
export {
  default as ProFormPemCertificateChain,
  type ProFormPemCertificateChainProps,
} from './components/pro-form/ProFormPemCertificateChain.svelte';
// Horizon-55: GraphQL selection-set depth/introspection, Redis/Valkey RESP URI & W3C CSP3 directive policy controls
export {
  default as GraphqlSelectionSetInput,
  DEFAULT_GRAPHQL_SELECTION_SET_PRESETS,
  parseGraphqlSelectionSetSpec,
  type GraphqlSelectionSetInputProps,
  type GraphqlSelectionSetParseResult,
  type GraphqlSelectionSetPosture,
  type GraphqlSelectionSetPresetOption,
} from './components/GraphqlSelectionSetInput.svelte';
export {
  default as RedisRespUriInput,
  DEFAULT_REDIS_RESP_URI_PRESETS,
  inspectRedisRespUriSpec,
  type RedisRespUriInputProps,
  type RedisRespUriInspectResult,
  type RedisRespUriPosture,
  type RedisRespUriPresetOption,
} from './components/RedisRespUriInput.svelte';
export {
  default as CspDirectivePolicyInput,
  DEFAULT_CSP_DIRECTIVE_POLICY_PRESETS,
  inspectCspDirectivePolicySpec,
  type CspDirectivePolicyInputProps,
  type CspDirectivePolicyInspectResult,
  type CspDirectivePolicyPosture,
  type CspDirectivePolicyPresetOption,
} from './components/CspDirectivePolicyInput.svelte';
export {
  default as ProFormGraphqlSelectionSet,
  type ProFormGraphqlSelectionSetProps,
} from './components/pro-form/ProFormGraphqlSelectionSet.svelte';
export {
  default as ProFormRedisRespUri,
  type ProFormRedisRespUriProps,
} from './components/pro-form/ProFormRedisRespUri.svelte';
export {
  default as ProFormCspDirectivePolicy,
  type ProFormCspDirectivePolicyProps,
} from './components/pro-form/ProFormCspDirectivePolicy.svelte';
export * from './horizon-late-parity-exports.js';

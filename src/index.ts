import './styles/index.css'

// i18n
export { GlassLocaleProvider, useGlassLocale } from './locale/LocaleProvider'
export type { GlassLocaleProviderProps } from './locale/LocaleProvider'
export type { GlassLocale } from './locale/types'
export { enUS } from './locale/en-US'
export { zhCN } from './locale/zh-CN'

// Material
export { useLiquidGlass } from './hooks/useLiquidGlass'
export type { LiquidGlassOptions, LiquidGlass } from './hooks/useLiquidGlass'
export { GlassSurface } from './components/GlassSurface'
export type { GlassSurfaceProps } from './components/GlassSurface'
export type { Placement } from './hooks/useFloating'

// General
export { GlassButton } from './components/GlassButton'
export type { GlassButtonProps } from './components/GlassButton'
export { GlassCard } from './components/GlassCard'
export type { GlassCardProps } from './components/GlassCard'

// Form
export { GlassInput } from './components/GlassInput'
export type { GlassInputProps } from './components/GlassInput'
export { GlassTextarea } from './components/form/GlassTextarea'
export type { GlassTextareaProps } from './components/form/GlassTextarea'
export { GlassSwitch } from './components/GlassSwitch'
export type { GlassSwitchProps } from './components/GlassSwitch'
export { GlassCheckbox } from './components/form/GlassCheckbox'
export type { GlassCheckboxProps } from './components/form/GlassCheckbox'
export { GlassRadio, GlassRadioGroup } from './components/form/GlassRadio'
export type { GlassRadioProps, GlassRadioGroupProps } from './components/form/GlassRadio'
export { GlassSlider } from './components/form/GlassSlider'
export type { GlassSliderProps } from './components/form/GlassSlider'
export { GlassSelect } from './components/form/GlassSelect'
export type { GlassSelectProps, GlassSelectOption } from './components/form/GlassSelect'
export { GlassSegmented } from './components/form/GlassSegmented'
export type { GlassSegmentedProps, GlassSegmentedOption } from './components/form/GlassSegmented'
export { GlassStepper } from './components/form/GlassStepper'
export type { GlassStepperProps } from './components/form/GlassStepper'

// Feedback
export { GlassModal } from './components/GlassModal'
export type { GlassModalProps } from './components/GlassModal'
export { GlassDrawer } from './components/feedback/GlassDrawer'
export type { GlassDrawerProps } from './components/feedback/GlassDrawer'
export { GlassAlert } from './components/feedback/GlassAlert'
export type { GlassAlertProps } from './components/feedback/GlassAlert'
export { GlassToaster, toast } from './components/feedback/GlassToast'
export type { GlassToasterProps, ToastOptions } from './components/feedback/GlassToast'
export { GlassTooltip } from './components/feedback/GlassTooltip'
export type { GlassTooltipProps } from './components/feedback/GlassTooltip'
export { GlassPopover } from './components/feedback/GlassPopover'
export type { GlassPopoverProps } from './components/feedback/GlassPopover'
export { GlassDropdownMenu } from './components/feedback/GlassDropdownMenu'
export type { GlassDropdownMenuProps, GlassMenuItem } from './components/feedback/GlassDropdownMenu'
export { GlassProgress } from './components/feedback/GlassProgress'
export type { GlassProgressProps } from './components/feedback/GlassProgress'
export { GlassSpinner } from './components/feedback/GlassSpinner'
export type { GlassSpinnerProps } from './components/feedback/GlassSpinner'
export { GlassSkeleton } from './components/feedback/GlassSkeleton'
export type { GlassSkeletonProps } from './components/feedback/GlassSkeleton'

// Navigation
export { GlassNavbar } from './components/GlassNavbar'
export type { GlassNavbarProps, GlassNavItem } from './components/GlassNavbar'
export { GlassTabs } from './components/navigation/GlassTabs'
export type { GlassTabsProps, GlassTabItem } from './components/navigation/GlassTabs'
export { GlassBreadcrumb } from './components/navigation/GlassBreadcrumb'
export type { GlassBreadcrumbProps, GlassBreadcrumbItem } from './components/navigation/GlassBreadcrumb'
export { GlassPagination } from './components/navigation/GlassPagination'
export type { GlassPaginationProps } from './components/navigation/GlassPagination'
export { GlassSteps } from './components/navigation/GlassSteps'
export type { GlassStepsProps, GlassStepItem } from './components/navigation/GlassSteps'

// Data display
export { GlassBadge } from './components/display/GlassBadge'
export type { GlassBadgeProps } from './components/display/GlassBadge'
export { GlassTag } from './components/display/GlassTag'
export type { GlassTagProps } from './components/display/GlassTag'
export { GlassAvatar, GlassAvatarGroup } from './components/display/GlassAvatar'
export type { GlassAvatarProps, GlassAvatarGroupProps } from './components/display/GlassAvatar'
export { GlassList, GlassListItem } from './components/display/GlassList'
export type { GlassListProps, GlassListItemProps } from './components/display/GlassList'
export { GlassAccordion } from './components/display/GlassAccordion'
export type { GlassAccordionProps, GlassAccordionItem } from './components/display/GlassAccordion'
export { GlassTable } from './components/display/GlassTable'
export type {
  GlassTableProps,
  GlassTableColumn,
  GlassTableSort,
  GlassTableFilters,
  GlassTableSelection,
  GlassTablePagination,
} from './components/display/GlassTable'
export { GlassEmpty } from './components/display/GlassEmpty'
export type { GlassEmptyProps } from './components/display/GlassEmpty'
export { GlassDivider } from './components/display/GlassDivider'
export type { GlassDividerProps } from './components/display/GlassDivider'

// Configuration
export { GlassConfigProvider, useGlassConfig } from './config/GlassConfigProvider'
export type { GlassConfigProviderProps, GlassConfig, GlassTokens } from './config/GlassConfigProvider'
export { useGlassMessages } from './locale/LocaleProvider'
export type { GlassMessages } from './locale/messages'

// General controls and layout
export { GlassFloatButton, GlassIcon, GlassTypography, glassIcons } from './components/general/General'
export type {
  GlassFloatButtonProps,
  GlassIconName,
  GlassIconProps,
  GlassTypographyProps,
} from './components/general/General'
export {
  GlassFlex,
  GlassSpace,
  GlassGrid,
  GlassCol,
  GlassLayout,
  GlassSider,
  GlassMasonry,
  GlassSplitter,
} from './components/layout/Layout'
export type {
  GlassBreakpoint,
  GlassResponsive,
  GlassFlexProps,
  GlassSpaceProps,
  GlassGridProps,
  GlassColProps,
  GlassLayoutProps,
  GlassSiderProps,
  GlassMasonryProps,
  GlassSplitterProps,
} from './components/layout/Layout'
export { GlassMenu } from './components/navigation/GlassMenu'
export type { GlassMenuNode, GlassMenuProps } from './components/navigation/GlassMenu'
export { GlassAnchor } from './components/navigation/GlassAnchor'
export type { GlassAnchorItem, GlassAnchorProps } from './components/navigation/GlassAnchor'

// Forms
export { GlassForm, GlassFormItem, GlassFormList, useGlassForm, useGlassWatch } from './components/form/GlassForm'
export type { GlassFormProps, GlassFormItemProps, GlassFormListProps } from './components/form/GlassForm'
export { GlassValidationError, createGlassForm } from './components/form/form-store'
export type {
  GlassRule,
  GlassFormInstance,
  GlassFieldName,
  GlassFormValues,
  GlassFieldError,
} from './components/form/form-store'
export {
  GlassInputNumber,
  GlassRate,
  GlassColorPicker,
  GlassAutoComplete,
  GlassMentions,
} from './components/form/Inputs'
export type {
  GlassInputNumberProps,
  GlassRateProps,
  GlassColorPickerProps,
  GlassSuggestion,
  GlassAutoCompleteProps,
  GlassMentionsProps,
} from './components/form/Inputs'
export { GlassVirtualList } from './components/display/GlassVirtualList'
export type { GlassVirtualListProps, GlassVirtualListHandle } from './components/display/GlassVirtualList'
export * from './components/display/Details'
export * from './components/form/GlassUpload'
export * from './components/feedback/Extras'
export * from './components/form/Dates'

// Advanced compositions
export * from './components/advanced/GlassProLayout'
export * from './components/advanced/GlassProForm'
export * from './components/advanced/GlassProTable'
export type { GlassQuery, GlassQueryResult, GlassRequest } from './components/advanced/data'
export * from './components/form/Hierarchy'
export * from './components/advanced/GlassProDisplay'

// Type helpers and responsive state
export type { GetRef, GetProps, GetProp } from './lib/types'
export { useGlassBreakpoint } from './hooks/useGlassBreakpoint'
export type { GlassScreens } from './hooks/useGlassBreakpoint'
export { useGlassFormInstance } from './components/form/GlassForm'

/**
 * Liquid Glass UI · Vue 3 entry (`liquid-glass-ui/vue`).
 *
 * Usage:
 *   import { GlassButton, GlassConfigProvider, zhCN } from 'liquid-glass-ui/vue'
 *   import 'liquid-glass-ui/style.css'
 *
 * All 92 component exports are available. Providers are native Vue components; the rest
 * render the shared React implementation in an isolated root per component instance.
 * Client-side only. Requires `vue`, `react` and `react-dom` to be installed.
 */
import * as ReactUI from '../index'
import { defineGlassComponent, GlassConfigProvider, GlassLocaleProvider } from './bridge'

export { GlassConfigProvider, GlassLocaleProvider, defineGlassComponent }
export type { GlassConfig, GlassTokens, GlassConfigProviderProps } from '../config/GlassConfigProvider'
export type { GlassLocale } from '../locale/types'
export { toast } from '../components/feedback/GlassToast'
export type { ToastOptions, GlassToasterProps } from '../components/feedback/GlassToast'
export { glassIcons } from '../components/general/General'
export { zhCN } from '../locale/zh-CN'
export { enUS } from '../locale/en-US'
export { GlassValidationError, createGlassForm } from '../components/form/form-store'
export type { GlassFormInstance, GlassRule, GlassFieldName, GlassFormValues } from '../components/form/form-store'
export type { GetProps, GetProp, GetRef } from '../lib/types'

export const GlassAccordion = defineGlassComponent(ReactUI.GlassAccordion, 'GlassAccordion')
export const GlassAffix = defineGlassComponent(ReactUI.GlassAffix, 'GlassAffix')
export const GlassAlert = defineGlassComponent(ReactUI.GlassAlert, 'GlassAlert')
export const GlassAnchor = defineGlassComponent(ReactUI.GlassAnchor, 'GlassAnchor')
export const GlassApp = defineGlassComponent(ReactUI.GlassApp, 'GlassApp')
export const GlassAutoComplete = defineGlassComponent(ReactUI.GlassAutoComplete, 'GlassAutoComplete')
export const GlassAvatar = defineGlassComponent(ReactUI.GlassAvatar, 'GlassAvatar')
export const GlassAvatarGroup = defineGlassComponent(ReactUI.GlassAvatarGroup, 'GlassAvatarGroup')
export const GlassBadge = defineGlassComponent(ReactUI.GlassBadge, 'GlassBadge')
export const GlassBorderBeam = defineGlassComponent(ReactUI.GlassBorderBeam, 'GlassBorderBeam')
export const GlassBreadcrumb = defineGlassComponent(ReactUI.GlassBreadcrumb, 'GlassBreadcrumb')
export const GlassButton = defineGlassComponent(ReactUI.GlassButton, 'GlassButton')
export const GlassCalendar = defineGlassComponent(ReactUI.GlassCalendar, 'GlassCalendar')
export const GlassCard = defineGlassComponent(ReactUI.GlassCard, 'GlassCard')
export const GlassCarousel = defineGlassComponent(ReactUI.GlassCarousel, 'GlassCarousel')
export const GlassCascader = defineGlassComponent(ReactUI.GlassCascader, 'GlassCascader')
export const GlassCheckbox = defineGlassComponent(ReactUI.GlassCheckbox, 'GlassCheckbox')
export const GlassCol = defineGlassComponent(ReactUI.GlassCol, 'GlassCol')
export const GlassColorPicker = defineGlassComponent(ReactUI.GlassColorPicker, 'GlassColorPicker')
export const GlassDatePicker = defineGlassComponent(ReactUI.GlassDatePicker, 'GlassDatePicker')
export const GlassDescriptions = defineGlassComponent(ReactUI.GlassDescriptions, 'GlassDescriptions')
export const GlassDivider = defineGlassComponent(ReactUI.GlassDivider, 'GlassDivider')
export const GlassDrawer = defineGlassComponent(ReactUI.GlassDrawer, 'GlassDrawer')
export const GlassDropdownMenu = defineGlassComponent(ReactUI.GlassDropdownMenu, 'GlassDropdownMenu')
export const GlassEditableTable = defineGlassComponent(ReactUI.GlassEditableTable, 'GlassEditableTable')
export const GlassEmpty = defineGlassComponent(ReactUI.GlassEmpty, 'GlassEmpty')
export const GlassFlex = defineGlassComponent(ReactUI.GlassFlex, 'GlassFlex')
export const GlassFloatButton = defineGlassComponent(ReactUI.GlassFloatButton, 'GlassFloatButton')
export const GlassForm = defineGlassComponent(ReactUI.GlassForm, 'GlassForm')
export const GlassFormItem = defineGlassComponent(ReactUI.GlassFormItem, 'GlassFormItem')
export const GlassFormList = defineGlassComponent(ReactUI.GlassFormList, 'GlassFormList')
export const GlassGrid = defineGlassComponent(ReactUI.GlassGrid, 'GlassGrid')
export const GlassIcon = defineGlassComponent(ReactUI.GlassIcon, 'GlassIcon')
export const GlassImage = defineGlassComponent(ReactUI.GlassImage, 'GlassImage')
export const GlassInput = defineGlassComponent(ReactUI.GlassInput, 'GlassInput')
export const GlassInputNumber = defineGlassComponent(ReactUI.GlassInputNumber, 'GlassInputNumber')
export const GlassLayout = defineGlassComponent(ReactUI.GlassLayout, 'GlassLayout')
export const GlassList = defineGlassComponent(ReactUI.GlassList, 'GlassList')
export const GlassListItem = defineGlassComponent(ReactUI.GlassListItem, 'GlassListItem')
export const GlassMasonry = defineGlassComponent(ReactUI.GlassMasonry, 'GlassMasonry')
export const GlassMentions = defineGlassComponent(ReactUI.GlassMentions, 'GlassMentions')
export const GlassMenu = defineGlassComponent(ReactUI.GlassMenu, 'GlassMenu')
export const GlassModal = defineGlassComponent(ReactUI.GlassModal, 'GlassModal')
export const GlassNavbar = defineGlassComponent(ReactUI.GlassNavbar, 'GlassNavbar')
export const GlassNotification = defineGlassComponent(ReactUI.GlassNotification, 'GlassNotification')
export const GlassPageContainer = defineGlassComponent(ReactUI.GlassPageContainer, 'GlassPageContainer')
export const GlassPagination = defineGlassComponent(ReactUI.GlassPagination, 'GlassPagination')
export const GlassPopconfirm = defineGlassComponent(ReactUI.GlassPopconfirm, 'GlassPopconfirm')
export const GlassPopover = defineGlassComponent(ReactUI.GlassPopover, 'GlassPopover')
export const GlassProDescriptions = defineGlassComponent(ReactUI.GlassProDescriptions, 'GlassProDescriptions')
export const GlassProForm = defineGlassComponent(ReactUI.GlassProForm, 'GlassProForm')
export const GlassProLayout = defineGlassComponent(ReactUI.GlassProLayout, 'GlassProLayout')
export const GlassProList = defineGlassComponent(ReactUI.GlassProList, 'GlassProList')
export const GlassProTable = defineGlassComponent(ReactUI.GlassProTable, 'GlassProTable')
export const GlassProgress = defineGlassComponent(ReactUI.GlassProgress, 'GlassProgress')
export const GlassQRCode = defineGlassComponent(ReactUI.GlassQRCode, 'GlassQRCode')
export const GlassRadio = defineGlassComponent(ReactUI.GlassRadio, 'GlassRadio')
export const GlassRadioGroup = defineGlassComponent(ReactUI.GlassRadioGroup, 'GlassRadioGroup')
export const GlassRangePicker = defineGlassComponent(ReactUI.GlassRangePicker, 'GlassRangePicker')
export const GlassRate = defineGlassComponent(ReactUI.GlassRate, 'GlassRate')
export const GlassResult = defineGlassComponent(ReactUI.GlassResult, 'GlassResult')
export const GlassSegmented = defineGlassComponent(ReactUI.GlassSegmented, 'GlassSegmented')
export const GlassSelect = defineGlassComponent(ReactUI.GlassSelect, 'GlassSelect')
export const GlassSider = defineGlassComponent(ReactUI.GlassSider, 'GlassSider')
export const GlassSkeleton = defineGlassComponent(ReactUI.GlassSkeleton, 'GlassSkeleton')
export const GlassSlider = defineGlassComponent(ReactUI.GlassSlider, 'GlassSlider')
export const GlassSpace = defineGlassComponent(ReactUI.GlassSpace, 'GlassSpace')
export const GlassSpinner = defineGlassComponent(ReactUI.GlassSpinner, 'GlassSpinner')
export const GlassSplitter = defineGlassComponent(ReactUI.GlassSplitter, 'GlassSplitter')
export const GlassStatistic = defineGlassComponent(ReactUI.GlassStatistic, 'GlassStatistic')
export const GlassStepper = defineGlassComponent(ReactUI.GlassStepper, 'GlassStepper')
export const GlassSteps = defineGlassComponent(ReactUI.GlassSteps, 'GlassSteps')
export const GlassSurface = defineGlassComponent(ReactUI.GlassSurface, 'GlassSurface')
export const GlassSwitch = defineGlassComponent(ReactUI.GlassSwitch, 'GlassSwitch')
export const GlassTable = defineGlassComponent(ReactUI.GlassTable, 'GlassTable')
export const GlassTabs = defineGlassComponent(ReactUI.GlassTabs, 'GlassTabs')
export const GlassTag = defineGlassComponent(ReactUI.GlassTag, 'GlassTag')
export const GlassTextarea = defineGlassComponent(ReactUI.GlassTextarea, 'GlassTextarea')
export const GlassTimePicker = defineGlassComponent(ReactUI.GlassTimePicker, 'GlassTimePicker')
export const GlassTimeline = defineGlassComponent(ReactUI.GlassTimeline, 'GlassTimeline')
export const GlassToaster = defineGlassComponent(ReactUI.GlassToaster, 'GlassToaster')
export const GlassTooltip = defineGlassComponent(ReactUI.GlassTooltip, 'GlassTooltip')
export const GlassTour = defineGlassComponent(ReactUI.GlassTour, 'GlassTour')
export const GlassTransfer = defineGlassComponent(ReactUI.GlassTransfer, 'GlassTransfer')
export const GlassTree = defineGlassComponent(ReactUI.GlassTree, 'GlassTree')
export const GlassTreeSelect = defineGlassComponent(ReactUI.GlassTreeSelect, 'GlassTreeSelect')
export const GlassTypography = defineGlassComponent(ReactUI.GlassTypography, 'GlassTypography')
export const GlassUpload = defineGlassComponent(ReactUI.GlassUpload, 'GlassUpload')
export const GlassVirtualList = defineGlassComponent(ReactUI.GlassVirtualList, 'GlassVirtualList')
export const GlassWatermark = defineGlassComponent(ReactUI.GlassWatermark, 'GlassWatermark')

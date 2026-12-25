/**
 * tideline's package entry: palette names, theme helpers and (as they land) components.
 * Tokens ship as CSS (`@tolerl1/tideline/tokens.css`); the no-flash boot script ships as
 * `@tolerl1/tideline/theme-boot.js`.
 */

export { DEFAULT_PALETTE, PALETTES, THEMES } from "./tokens/palettes.js";
export type { Palette, Theme } from "./tokens/palettes.js";
export {
  DEFAULT_STORAGE_KEY,
  DEFAULT_THEME,
  THEME_MODES,
  applyTheme,
  getTheme,
  readTheme,
  resolveMode,
  setTheme,
  startTheme,
  subscribeTheme,
} from "./theme/theme.js";
export type { StartThemeOptions, ThemeChoice, ThemeMode, ThemeStorage } from "./theme/theme.js";
export { useTheme } from "./theme/react.js";
export { Alert } from "./components/alert/Alert.js";
export type { AlertProps, AlertTone } from "./components/alert/Alert.js";
export { Button } from "./components/button/Button.js";
export type { ButtonProps, ButtonSize, ButtonVariant } from "./components/button/Button.js";
export { Calendar } from "./components/calendar/Calendar.js";
export type { CalendarProps, CalendarText } from "./components/calendar/Calendar.js";
export { DateField } from "./components/calendar/DateField.js";
export type { DateFieldProps, DateFieldText } from "./components/calendar/DateField.js";
export { Card } from "./components/card/Card.js";
export type { CardProps } from "./components/card/Card.js";
export { DataTable } from "./components/data-table/DataTable.js";
export type {
  DataTableColumn,
  DataTableColumnDates,
  DataTableColumnType,
  DataTableDateFilter,
  DataTableDateOptions,
  DataTableDatePreset,
  DataTableDensity,
  DataTableEmpty,
  DataTableError,
  DataTableFilter,
  DataTableFilterText,
  DataTableFilters,
  DataTableFooter,
  DataTableFooterText,
  DataTableLinkProps,
  DataTableLoadMore,
  DataTableLoading,
  DataTableNoResults,
  DataTableNumberFilter,
  DataTableOption,
  DataTableOptionsFilter,
  DataTableProps,
  DataTableRowAction,
  DataTableSelectionAction,
  DataTableSelectionText,
  DataTableSort,
  DataTableStacked,
  DataTableStackedText,
  DataTableTextFilter,
  DataTableView,
  DataTableViewText,
} from "./components/data-table/DataTable.js";
export { Badge } from "./components/chips/Badge.js";
export type { BadgeProps } from "./components/chips/Badge.js";
export { ChoiceChip } from "./components/chips/ChoiceChip.js";
export type { ChoiceChipProps } from "./components/chips/ChoiceChip.js";
export { ChoiceChipGroup } from "./components/chips/ChoiceChipGroup.js";
export type { ChoiceChipGroupProps } from "./components/chips/ChoiceChipGroup.js";
export { PickerChip } from "./components/chips/PickerChip.js";
export type { PickerChipProps } from "./components/chips/PickerChip.js";
export type { ChipOption } from "./components/chips/options.js";
export { SegmentedControl } from "./components/chips/SegmentedControl.js";
export type { SegmentedControlProps } from "./components/chips/SegmentedControl.js";
export { EmptyState } from "./components/empty-state/EmptyState.js";
export type { EmptyStateProps } from "./components/empty-state/EmptyState.js";
export { Field } from "./components/field/Field.js";
export type { FieldProps } from "./components/field/Field.js";
export { FieldGroup } from "./components/field/FieldGroup.js";
export type { FieldGroupProps } from "./components/field/FieldGroup.js";
export { FieldSeparator } from "./components/field/FieldSeparator.js";
export type { FieldSeparatorProps } from "./components/field/FieldSeparator.js";
export { FieldSet } from "./components/field/FieldSet.js";
export type { FieldSetProps, LegendSize } from "./components/field/FieldSet.js";
export { Input } from "./components/field/Input.js";
export type { InputProps } from "./components/field/Input.js";
export { InputButton } from "./components/field/InputButton.js";
export type { InputButtonProps } from "./components/field/InputButton.js";
export { Icon } from "./components/icon/Icon.js";
export type { IconName, IconProps } from "./components/icon/Icon.js";
export { List } from "./components/list/List.js";
export type { ListProps } from "./components/list/List.js";
export { ListRow } from "./components/list/ListRow.js";
export type { ListRowProps, ListRowTone } from "./components/list/ListRow.js";
export { Menu } from "./components/menu/Menu.js";
export type {
  MenuCheckboxItem,
  MenuEntry,
  MenuGroup,
  MenuItem,
  MenuProps,
  MenuRadioGroup,
  MenuRadioOption,
  MenuTriggerProps,
} from "./components/menu/Menu.js";
export { Meter } from "./components/meter/Meter.js";
export type { MeterProps } from "./components/meter/Meter.js";
export { Popover } from "./components/popover/Popover.js";
export type { PopoverProps, PopoverTriggerProps } from "./components/popover/Popover.js";
export { BottomNav } from "./components/nav/BottomNav.js";
export type { BottomNavProps } from "./components/nav/BottomNav.js";
export type { NavGroup, NavItem, NavLinkProps, RenderNavLink } from "./components/nav/nav-links.js";
export { Sidebar } from "./components/nav/Sidebar.js";
export type { SidebarProps } from "./components/nav/Sidebar.js";
export { PickerSheet } from "./components/sheet/PickerSheet.js";
export type { PickerSheetProps } from "./components/sheet/PickerSheet.js";
export { Select } from "./components/field/Select.js";
export type { SelectProps } from "./components/field/Select.js";
export { Checkbox } from "./components/selection/Checkbox.js";
export type { CheckboxProps } from "./components/selection/Checkbox.js";
export { RadioGroup } from "./components/selection/RadioGroup.js";
export type { RadioGroupProps, RadioOption } from "./components/selection/RadioGroup.js";
export { Switch } from "./components/selection/Switch.js";
export type { SwitchProps } from "./components/selection/Switch.js";
export { Loading } from "./components/skeleton/Loading.js";
export type { LoadingProps } from "./components/skeleton/Loading.js";
export { Skeleton } from "./components/skeleton/Skeleton.js";
export type { SkeletonProps } from "./components/skeleton/Skeleton.js";
export { Sheet } from "./components/sheet/Sheet.js";
export type { SheetProps } from "./components/sheet/Sheet.js";
export { StatRow } from "./components/stat/StatRow.js";
export type { StatRowProps } from "./components/stat/StatRow.js";
export { StatTile } from "./components/stat/StatTile.js";
export type {
  StatTileProps,
  StatTrend,
  StatTrendDirection,
  StatTrendTone,
} from "./components/stat/StatTile.js";
export { Tabs } from "./components/tabs/Tabs.js";
export type { TabItem, TabsProps } from "./components/tabs/Tabs.js";
export { Textarea } from "./components/field/Textarea.js";
export type { TextareaProps } from "./components/field/Textarea.js";
export { Toast } from "./components/toast/Toast.js";
export type { ToastAction, ToastMessage, ToastProps } from "./components/toast/Toast.js";
export { Tooltip } from "./components/tooltip/Tooltip.js";
export type { TooltipPlacement, TooltipProps } from "./components/tooltip/Tooltip.js";

/** The data attribute that selects a palette on the root element. */
export const PALETTE_ATTRIBUTE = "data-palette";

/** The data attribute that selects light or dark mode on the root element. */
export const THEME_ATTRIBUTE = "data-theme";

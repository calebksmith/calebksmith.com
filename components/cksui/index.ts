/**
 * cksUI — this site's component library.
 *
 * Import from here rather than reaching into individual files, so the public
 * surface of the library is a single reviewable list. See ./README.md.
 */

export { Badge, type BadgeProps } from "./badge";
export { Button, type ButtonProps } from "./button";
export { Eyebrow, type EyebrowProps } from "./eyebrow";
export { Icon, type IconName } from "./icon";
export { InspectToggle } from "./inspect-toggle";
export { Inspector, type InspectorLabels } from "./inspector";
export { PageTitle } from "./page-title";
export {
  PEOPLE,
  PersonButton,
  PersonFace,
  PersonTag,
  type Person,
} from "./person-tag";
export { SiteFooter } from "./site-footer";
export { SkipLink } from "./skip-link";
export { SiteHeader, type WorkItem } from "./site-header";
export { SiteMenu, type SiteMenuLabels } from "./site-menu";
export {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
export { ThemeSwitcher, type ThemeSwitcherLabels } from "./theme-switcher";
export { MotionSwitch, type MotionSwitchLabels } from "./motion-switch";
export { cn } from "./lib/cn";

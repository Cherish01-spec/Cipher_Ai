import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  AiBrain01Icon,
  AiScanTextIcon,
  ArrowDown02Icon,
  ArrowRight02Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  Copy01Icon,
  FeatherIcon,
  File02Icon,
  Globe02Icon,
  Key01Icon,
  Loading03Icon,
  Menu01Icon,
  Message01Icon,
  SourceCodeIcon,
  Tick02Icon,
  User03Icon,
} from "@hugeicons/core-free-icons";

function icon(data) {
  return function Icon(props) {
    return (
      <HugeiconsIcon
        icon={data}
        color="currentColor"
        strokeWidth={1.8}
        aria-hidden="true"
        focusable="false"
        {...props}
      />
    );
  };
}

export const ArrowDown = icon(ArrowDown02Icon);
export const ArrowRight = icon(ArrowRight02Icon);
export const ArrowUpRight = icon(ArrowUpRight01Icon);
export const Braces = icon(SourceCodeIcon);
export const Check = icon(Tick02Icon);
export const Copy = icon(Copy01Icon);
export const Feather = icon(FeatherIcon);
export const FileText = icon(File02Icon);
export const Globe = icon(Globe02Icon);
export const KeyRound = icon(Key01Icon);
export const LoaderCircle = icon(Loading03Icon);
export const Menu = icon(Menu01Icon);
export const MessageSquare = icon(Message01Icon);
export const Model = icon(AiBrain01Icon);
export const Plus = icon(Add01Icon);
export const ScanText = icon(AiScanTextIcon);
export const User = icon(User03Icon);
export const X = icon(Cancel01Icon);

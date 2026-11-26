import {
  Banknote, BriefcaseBusiness, ChartNoAxesColumnIncreasing, CirclePlay,
  ClipboardCheck, Inbox, LayoutDashboard, Package, ShoppingBag, UsersRound,
  type LucideIcon,
} from "lucide-react";

type DashboardLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  title?: string;
  description?: string;
};

export const dashboardLinks: DashboardLink[] = [
  {
    href: "/",
    label: "ওভারভিউ",
    title: "অ্যাডমিন ওভারভিউ",
    description: "প্ল্যাটফর্মের সারসংক্ষেপ ও অপেক্ষমাণ কাজগুলো।",
    icon: LayoutDashboard,
  },
  {
    href: "/users",
    label: "ইউজার",
    title: "ইউজার লিস্ট",
    description: "ইউজারের স্ট্যাটাস, ব্যালেন্স ও রেফারেল কোড দেখুন।",
    icon: UsersRound,
  },
  { href: "/submissions", label: "জমা যাচাই", icon: ClipboardCheck },
  {
    href: "/works",
    label: "কাজ",
    description: "টাস্ক নিন, স্ক্রিনশট জমা দিন। অ্যাডমিন যাচাইয়ের পর রিওয়ার্ড যোগ হবে।",
    icon: BriefcaseBusiness,
  },
  {
    href: "/videos",
    label: "ভিডিও",
    title: "ট্রেনিং ভিডিও",
    description: "কাজ করার নিয়ম ও গাইড ভিডিওগুলো দেখে নিন।",
    icon: CirclePlay,
  },
  {
    href: "/products",
    label: "প্রোডাক্ট",
    title: "প্রোডাক্ট ম্যানেজ",
    description: "বেবি প্রোডাক্ট ক্যাটালগ। দাম, ছবি ও স্ট্যাটাস আপডেট করুন।",
    icon: ShoppingBag,
  },
  { href: "/packages", label: "প্যাকেজ", icon: Package },
  { href: "/orders", label: "অর্ডার", icon: Inbox },
  { href: "/withdraw", label: "উইথড্র", icon: Banknote },
  { href: "/reports", label: "রিপোর্ট", icon: ChartNoAxesColumnIncreasing },
];

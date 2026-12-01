import {
  Banknote, BriefcaseBusiness, ChartNoAxesColumnIncreasing, CirclePlay,
  ClipboardCheck, Inbox, LayoutDashboard, Package, Settings, ShieldCheck, ShoppingBag, UsersRound,
  type LucideIcon,
} from "lucide-react";

type DashboardLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  title?: string;
  description?: string;
  superadminOnly?: boolean;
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
  {
    href: "/submissions",
    label: "জমা যাচাই",
    description: "জমা দেওয়া স্ক্রিনশট দেখে কাজ অনুমোদন বা প্রত্যাখ্যান করুন।",
    icon: ClipboardCheck,
  },
  {
    href: "/works",
    label: "কাজ",
    title: "কাজ ম্যানেজ",
    description: "নতুন কাজ যোগ করুন। ইউজাররা ড্যাশবোর্ড থেকে কাজ জমা দিতে পারবেন।",
    icon: BriefcaseBusiness,
  },
  {
    href: "/videos",
    label: "ভিডিও",
    title: "ভিডিও ম্যানেজ",
    description: "কাজের নির্দেশনা ও ট্রেনিং ভিডিও যোগ করুন।",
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
  {
    href: "/orders",
    label: "অর্ডার",
    title: "অর্ডার ম্যানেজ",
    description: "পেমেন্ট যাচাই, অর্ডার নিশ্চিতকরণ ও ডেলিভারি স্ট্যাটাস পরিচালনা করুন।",
    icon: Inbox,
  },
  {
    href: "/admin-permissions",
    label: "অ্যাডমিন অনুমতি",
    description: "অর্ডার, কাজ ও জমা যাচাইয়ের জন্য অ্যাডমিনদের অনুমতি সেট করুন।",
    icon: ShieldCheck,
    superadminOnly: true,
  },
  { href: "/withdraw", label: "উইথড্র", icon: Banknote },
  { href: "/reports", label: "রিপোর্ট", icon: ChartNoAxesColumnIncreasing },
  { href: "/settings", label: "সেটিংস", icon: Settings },
];

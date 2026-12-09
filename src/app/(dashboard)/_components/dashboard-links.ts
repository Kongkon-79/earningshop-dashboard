import {
  Banknote, BriefcaseBusiness, ChartNoAxesColumnIncreasing, CirclePlay,
  ClipboardCheck, ClipboardList, Hammer, Inbox, LayoutDashboard, Package, ReceiptText, Repeat2, Settings, SlidersHorizontal, Share2, ShieldCheck, ShoppingBag, UsersRound, Wallet,
  type LucideIcon,
} from "lucide-react";

type DashboardLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  title?: string;
  description?: string;
  superadminOnly?: boolean;
  permission?: string;
};

export const referralHref = "/referral";
export const generationHref = "/generation";

export const accountDashboardLinks: DashboardLink[] = [
  { href: referralHref, label: "রেফারেল", description: "আপনার রেফারেল লিংক ও সরাসরি সদস্যদের দেখুন।", icon: Share2 },
  { href: "/balance", label: "ইউজার ওয়ালেট", description: "ইউজারদের মোট ওয়ালেট ব্যালেন্স ও উইথড্রের হিসাব দেখুন।", icon: Wallet },
  { href: "/transactions", label: "লেনদেন", icon: ReceiptText },
];

export const referralDashboardLinks = accountDashboardLinks.filter(({ href }) => href === referralHref);

export const dashboardLinks: DashboardLink[] = [
  {
    href: "/",
    label: "ওভারভিউ",
    title: "অ্যাডমিন ওভারভিউ",
    description: "প্ল্যাটফর্মের সারসংক্ষেপ ও অপেক্ষমাণ কাজগুলো।",
    icon: LayoutDashboard,
    permission: "dashboard.read",
  },
  {
    href: "/users",
    label: "ইউজার",
    title: "ইউজার লিস্ট",
    description: "ইউজার তৈরি করুন এবং অ্যাকাউন্টের তথ্য ও স্ট্যাটাস পরিচালনা করুন।",
    icon: UsersRound,
    permission: "users.manage",
  },
  ...referralDashboardLinks,
  {
    href: "/submissions",
    label: "জমা যাচাই",
    description: "জমা দেওয়া স্ক্রিনশট দেখে কাজ অনুমোদন বা প্রত্যাখ্যান করুন।",
    icon: ClipboardCheck,
    permission: "submissions.manage",
  },
  {
    href: "/works",
    label: "টাস্ক",
    title: "টাস্ক ম্যানেজ",
    description: "আপনার নিজের দেওয়া টাস্ক যোগ করুন, প্রতিটির শেষ তারিখ থাকবে। সদস্যরা ড্যাশবোর্ড থেকে জমা দেবেন।",
    icon: BriefcaseBusiness,
    permission: "tasks.manage",
  },
  {
    href: "/permanent-works",
    label: "কাজ",
    title: "কাজ ম্যানেজ",
    description: "বাইরের কাজ যোগ করে রাখুন। এগুলোর শেষ তারিখ নেই, সবসময় সদস্যদের কাছে থাকবে।",
    icon: Hammer,
    permission: "tasks.manage",
  },
  {
    href: "/videos",
    label: "ভিডিও",
    title: "ভিডিও ম্যানেজ",
    description: "কাজের নির্দেশনা ও ট্রেনিং ভিডিও যোগ করুন।",
    icon: CirclePlay,
    permission: "videos.manage",
  },
  {
    href: "/products",
    label: "প্রোডাক্ট",
    title: "প্রোডাক্ট ম্যানেজ",
    description: "বেবি প্রোডাক্ট ক্যাটালগ। দাম, ছবি ও স্ট্যাটাস আপডেট করুন।",
    icon: ShoppingBag,
    permission: "products.manage",
  },
  {
    href: "/packages",
    label: "প্যাকেজ",
    title: "প্যাকেজ ও কমিশন",
    description: "প্যাকেজ তৈরি ও সম্পাদনা করুন এবং পারচেজের পেমেন্ট যাচাই করুন।",
    icon: Package,
    permission: "packages.manage",
  },
  {
    href: "/orders",
    label: "অর্ডার",
    title: "অর্ডার রিকোয়েস্ট",
    description: "পেমেন্ট যাচাই ও ডেলিভারি স্ট্যাটাস পরিচালনা করুন।",
    icon: Inbox,
    permission: "orders.manage",
  },
  {
    href: "/other-work",
    label: "অন্যান্য কাজ",
    title: "অন্যান্য কাজ যাচাই",
    description: "সদস্যদের টাকা তোলার স্ক্রিনশট দেখে একই জায়গা থেকে অনুমোদন দিন ও ব্যালেন্স যোগ করুন।",
    icon: ClipboardList,
    permission: "otherwork.manage",
  },
  {
    href: "/reselling",
    label: "রিসেলিং",
    title: "রিসেলিং যাচাই",
    description: "সদস্যদের জমা দেওয়া প্রোডাক্ট কোড ও স্ক্রিনশট দেখে সেল নিশ্চিত করুন এবং ইনকাম যোগ করুন।",
    icon: Repeat2,
    permission: "reselling.manage",
  },
  {
    href: "/platform-settings",
    label: "প্ল্যাটফর্ম সেটিংস",
    description: "সার্ভিস চার্জ %, শপিং টোকেন %, সর্বনিম্ন উইথড্র, পেমেন্ট নম্বর, নোটিশ বোর্ড ও স্লাইডার ছবি।",
    icon: SlidersHorizontal,
    permission: "settings.manage",
  },
  {
    href: "/admin-permissions",
    label: "অ্যাডমিন অনুমতি",
    description: "ড্যাশবোর্ডের বিভিন্ন অংশের জন্য অ্যাডমিনদের অনুমতি দিন।",
    icon: ShieldCheck,
    superadminOnly: true,
  },
  {
    href: "/withdraw",
    label: "উইথড্র",
    title: "উইথড্র রিকোয়েস্ট",
    description: "ম্যানুয়ালি পেমেন্ট সম্পন্ন করে রিকোয়েস্ট পেইড চিহ্নিত করুন।",
    icon: Banknote,
    permission: "withdrawals.manage",
  },
  {
    href: "/reports",
    label: "রিপোর্ট",
    description: "কাজের রিওয়ার্ড, উইথড্র ও যাচাইকৃত পেমেন্টের সারসংক্ষেপ।",
    icon: ChartNoAxesColumnIncreasing,
    permission: "reports.read",
  },
  { href: "/transactions", label: "লেনদেন", description: "সব ইউজারের টাকার হিসাবের খাতা: কে কবে কোন কারণে কত টাকা পেয়েছে বা তুলেছে।", icon: ReceiptText, permission: "reports.read" },
  { href: "/settings", label: "সেটিংস", icon: Settings },
];

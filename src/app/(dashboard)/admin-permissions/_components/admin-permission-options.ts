export const adminPermissionOptions = [
  {
    value: "users.manage",
    label: "ইউজার পরিচালনা",
    description: "ইউজার তালিকা দেখুন, খুঁজুন এবং ইউজার অ্যাকাউন্ট পরিচালনা করুন।",
  },
  {
    value: "products.manage",
    label: "প্রোডাক্ট পরিচালনা",
    description: "প্রোডাক্টের তালিকা দেখুন, যোগ করুন, সম্পাদনা করুন ও মুছুন।",
  },
  {
    value: "videos.manage",
    label: "ভিডিও পরিচালনা",
    description: "ভিডিওর তালিকা দেখুন, যোগ করুন, সম্পাদনা করুন ও মুছুন।",
  },
  {
    value: "orders.manage",
    label: "অর্ডার পরিচালনা",
    description: "অর্ডার দেখুন, পেমেন্ট যাচাই করুন এবং ডেলিভারির স্ট্যাটাস বদলান।",
  },
  {
    value: "tasks.manage",
    label: "কাজ পরিচালনা",
    description: "কাজের তালিকা দেখুন, কাজ যোগ করুন এবং সম্পাদনা করুন।",
  },
  {
    value: "submissions.manage",
    label: "জমা যাচাই",
    description: "কাজের জমা অনুমোদন, প্রত্যাখ্যান ও মুছে ফেলার অনুমতি দিন।",
  },
  {
    value: "packages.manage",
    label: "প্যাকেজ পরিচালনা",
    description: "প্যাকেজ তৈরি ও সম্পাদনা এবং পারচেজের পেমেন্ট যাচাইয়ের অনুমতি দিন।",
  },
  {
    value: "withdrawals.manage",
    label: "উইথড্র পরিচালনা",
    description: "উইথড্র রিকোয়েস্ট দেখুন, পেমেন্ট রেকর্ড করুন এবং রিকোয়েস্ট প্রত্যাখ্যান করুন।",
  },
  {
    value: "dashboard.read",
    label: "ওভারভিউ দেখা",
    description: "মোট ইউজার ও অপেক্ষমাণ রিকোয়েস্টের সংখ্যা দেখুন।",
  },
  {
    value: "reports.read",
    label: "রিপোর্ট দেখা",
    description: "কাজের রিওয়ার্ড, উইথড্র ও যাচাইকৃত পেমেন্টের হিসাব দেখুন।",
  },
  {
    value: "reselling.manage",
    label: "রিসেলিং যাচাই",
    description: "রিসেলিং সাবমিশন যাচাই করে রিসেলিং ইনকাম যোগ বা প্রত্যাখ্যান করুন।",
  },
  {
    value: "otherwork.manage",
    label: "অন্যান্য কাজ যাচাই",
    description: "সদস্যদের টাকা তোলার স্ক্রিনশট যাচাই করে অনুমোদন দিন ও ব্যালেন্স যোগ করুন।",
  },
  {
    value: "settings.manage",
    label: "প্ল্যাটফর্ম সেটিংস",
    description: "সার্ভিস চার্জ, শপিং টোকেন % ও নোটিশ বোর্ড পরিবর্তন করুন।",
  },
] as const;

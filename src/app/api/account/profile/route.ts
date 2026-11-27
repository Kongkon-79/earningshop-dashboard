import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { createAuthOptions, isAdminRole } from "@/lib/auth";
import { BackendProfileError, updateAccountProfile } from "@/lib/backend-profile";
import { profileUpdateSchema } from "@/lib/personal-profile";

const loginMessage = "সেশন শেষ হয়েছে। আবার লগইন করুন।";
const permissionError = "এই অ্যাকাউন্টের প্রোফাইল বদলানোর অনুমতি পাওয়া যায়নি।";
const fieldsError = "প্রোফাইলের ফিল্ডগুলো যাচাই করুন।";
const saveError = "প্রোফাইল সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।";

function failure(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function PUT(request: Request) {
  const user = (await getServerSession(createAuthOptions()))?.user;
  if (!user?.accessToken) return failure(loginMessage, 401);
  if (!isAdminRole(user.role)) return failure(permissionError, 403);

  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return failure("প্রোফাইল তথ্যের ফরম্যাট সঠিক নয়।", 415);
  }

  const input = profileUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return failure(fieldsError, 400);

  try {
    const profile = await updateAccountProfile(user.accessToken, input.data);
    if (profile.id !== user.id) return failure(saveError, 502);
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    if (error instanceof BackendProfileError) {
      if (error.status === 401) return failure(loginMessage, 401);
      if (error.status === 403) return failure(permissionError, 403);
      if (error.status === 400) return failure(fieldsError, 400);
    }
    return failure(saveError, 502);
  }
}

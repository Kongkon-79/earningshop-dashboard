const maxImageBytes = 4 * 1024 * 1024;

export const productImageHint = "ছবি সর্বোচ্চ ৪ এমবি হতে পারে।";

export function validateProductImage(image: File) {
  if (!image.type.startsWith("image/")) return "একটি ছবির ফাইল বেছে নিন।";
  if (!image.size) return "ছবির ফাইলটি খালি। অন্য ছবি বেছে নিন।";
  if (image.size > maxImageBytes) return productImageHint;
}

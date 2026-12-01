const maxImageBytes = 4 * 1024 * 1024;

export const productImageHint = "ছবি সর্বোচ্চ ৪ এমবি হতে পারে।";

export function validateProductImage(image: File) {
  if (!image.type.startsWith("image/")) return "একটি ছবির ফাইল বেছে নিন।";
  if (!image.size) return "ছবির ফাইলটি খালি। অন্য ছবি বেছে নিন।";
  if (image.size > maxImageBytes) return productImageHint;
}

export function validateProductImages(images: File[]) {
  let total = 0;
  for (const image of images) {
    const error = validateProductImage(image);
    if (error) return error;
    total += image.size;
  }
  if (total > maxImageBytes) return "সব ছবির মোট আকার সর্বোচ্চ ৪ এমবি হতে পারে।";
}

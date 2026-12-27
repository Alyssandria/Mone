import { MAX_CARD_IMAGE_LENGTH } from "@mone/core";

export const CARD_IMAGE_TYPES = "image/png,image/jpeg,image/webp";

// Sharp at the size a card shows it, and within the limit even where the browser can only write PNG.
const MAX_SIDE = 128;

/** Shrinks a picture the owner picked to a small data URL. Fails when the file isn't a picture the browser can read. */
export async function readCardImage(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("This browser can't resize pictures.");
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const image = canvas.toDataURL("image/webp", 0.9);
  if (image.length > MAX_CARD_IMAGE_LENGTH) {
    throw new Error("The picture is still too big after shrinking it.");
  }
  return image;
}

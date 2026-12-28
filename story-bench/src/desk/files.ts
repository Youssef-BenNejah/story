// Saving a file to my PC. Nothing is sent anywhere.
export function saveFile(name: string, data: Blob): void {
  const url = URL.createObjectURL(data), a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
/** One of my pictures, made small enough for a file. */
export async function pictureData(src: string, most: number): Promise<string> {
  const res = await fetch(`/api/images/${src}`);
  if (!res.ok) throw new Error("A picture could not be read.");
  const image = await createImageBitmap(await res.blob()), k = Math.min(1, most / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/webp", 0.9);
}

export function createIllustration(stem: string, priority: "high" | "low" = "high"): HTMLPictureElement {
  const base = `/ui/illustrations/${stem}`;
  const variants = (format: string) => `${base}-960.${format} 960w, ${base}-1600.${format} 1600w`;
  const picture = document.createElement("picture");
  const source = document.createElement("source");
  source.type = "image/avif";
  source.sizes = "100vw";
  source.srcset = variants("avif");
  const image = document.createElement("img");
  image.alt = "";
  image.width = 1600;
  image.height = 900;
  image.decoding = "async";
  image.fetchPriority = priority;
  picture.append(source, image);
  image.sizes = source.sizes;
  image.srcset = variants("webp");
  image.src = `${base}-960.webp`;
  return picture;
}

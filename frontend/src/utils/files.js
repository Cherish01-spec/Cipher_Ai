export async function readAttachment(file, progress = () => {}) {
  if (!file.size) throw new Error("This file is empty.");
  if (["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    if (file.size > 3 * 1024 * 1024)
      throw new Error("Choose an image up to 3 MB.");
    const image = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onprogress = (e) => {
        if (e.lengthComputable)
          progress(
            "Reading image · " + Math.round((e.loaded * 100) / e.total) + "%",
          );
      };
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read the image."));
      reader.readAsDataURL(file);
    });
    return { image, name: file.name };
  }
  if (file.type !== "application/pdf")
    throw new Error("Choose an image or PDF.");
  if (file.size > 15 * 1024 * 1024)
    throw new Error("Choose a PDF up to 15 MB.");
  const { extractText } = await import("./pdf");
  const text = await extractText(file, progress);
  if (text.length > 180000)
    throw new Error("PDF text exceeds 180,000 characters.");
  return { text, name: file.name };
}

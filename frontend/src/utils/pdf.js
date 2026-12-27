import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Vite fingerprints the worker and applies the deployment base path.
GlobalWorkerOptions.workerSrc = workerUrl;
export async function extractText(file, progress) {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    let text = "";
    for (let i = 1; i <= doc.numPages; i++) {
      progress?.("Reading page " + i + " of " + doc.numPages);
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      text += items.map((item) => item.str || "").join(" ") + "\n";
      page.cleanup();
      if (text.length > 180000)
        throw new RangeError("PDF text exceeds 180,000 characters.");
    }
    if (!text.trim()) throw new Error("No readable text");
    return text;
  } catch (error) {
    if (error instanceof RangeError) throw error;
    throw new Error(
      "Cannot read PDF. Choose an unlocked PDF with selectable text.",
      { cause: error },
    );
  } finally {
    await task.destroy();
  }
}

export const examples: Record<string, string> = {
  "merge-pdf":
    "For a job application, select your cover letter and CV together. Move the letter above the CV with the up arrow. The first file in the list comes first in the download.",
  "split-pdf":
    "To share a single chapter, enter 4-12. Leave the field blank to get one PDF per page in a ZIP archive.",
  "remove-pdf-pages":
    "If a duplex scanner added a blank back after each sheet, enter 2, 4, 6 for a six-page scan. Keep at least one page.",
  "extract-pdf-pages":
    "Enter 1, 8-10 to keep the title and a three-page appendix together.",
  "rearrange-pdf-pages":
    "To swap the first two sheets in a five-page file, enter 2, 1, 3-5. Omitted pages do not appear in the output.",
  "rotate-pdf":
    "If the last page of a four-page scan is upside down, enter 4 and choose 180 degrees.",
  "duplicate-pdf-pages":
    "Enter 2 to add one more copy of a worksheet immediately after page two.",
  "reverse-pdf-pages":
    "Check that the cover appears last in the preview before reversing a face-up scanner batch.",
  "insert-blank-pages":
    "Enter 1, 3 to insert note sheets after the original first and third pages. Each sheet matches the preceding page size.",
  "crop-pdf":
    "Use 18 points to trim a quarter inch from all four edges. Check that the page numbers remain visible.",
  "compress-pdf":
    "For a 200 KB application limit, choose 200 in the target menu. Inspect small figures after compression and verify the final size before submitting.",
  "optimize-scanned-pdf":
    "For a high-resolution receipt scan, try quality 75 first. Raise it if the printed totals look faint.",
  "grayscale-pdf":
    "Before printing slides in black and white, convert a copy and check whether adjacent chart segments still look distinct.",
  "resize-pdf-pages":
    "Choose A4 for a mixed-size set of receipts. Smaller pages are scaled to fit and centered.",
  "pdf-to-text":
    "Try a digitally generated invoice. Check the order of columns in the extracted text before copying totals.",
  "extract-images-from-pdf":
    "Use a brochure containing placed photos. Vector logos, inline graphics and some masks cannot be exported separately.",
  "edit-pdf":
    "To label a page, choose Text and enter a short caption. Set left and bottom offsets to 72 for a one-inch inset.",
  "sign-pdf":
    "Draw on the white pad and select the page containing the signature line. Position the graphic with the offsets and check the downloaded copy.",
  "add-watermark":
    "Enter a short label such as DRAFT. A translucent diagonal mark appears on every page.",
  "add-page-numbers":
    "Combine your chapters first, then number the finished document so the sequence runs continuously.",
  "add-header-and-footer":
    "Use a project name in the header and a revision date in the footer. Leave the upper and lower margins clear.",
  "edit-pdf-metadata":
    "Use the project name as the title and your team name as the author. Empty fields replace existing values.",
  "remove-pdf-metadata":
    "Check the saved copy in PDF information. Inspect annotations and visible names separately before sharing.",
  "pdf-viewer":
    "Change the preview page number to jump to a specific sheet. The displayed page count includes blank sheets.",
  "pdf-information":
    "Check the page count and author of a report. Download the summary as a text record.",
  "ocr-pdf":
    "Use upright English scans with clear contrast. Compare names and numbers in the text download against the scan.",
  "compare-pdf-text":
    "Place the older draft first. Minus marks show its lines and plus marks show the newer lines. An inserted line can shift later comparisons.",
  "create-pdf-contact-sheet":
    "Turn a short slide deck into a four-column overview for checking slide order.",
  "convert-pdf-pages-to-zip":
    "For a batch of one-page invoices, unpack the downloaded archive and match the numbered files to the original order.",
  "image-compressor":
    "Try a 50 KB target for a profile picture. Automatic sizing can reduce pixel dimensions as well as quality.",
  "image-resizer":
    "For a square avatar, crop to a square first and then enter 400 by 400 to avoid stretching.",
  "image-cropper":
    "Enter left and top offsets of 10 and a width and height of 100 to cut a square from a larger image.",
  "passport-photo-maker":
    "Use a centered portrait with space above the head. The output is a 413 × 531 JPEG. Check the receiving agency’s framing requirements.",
  "signature-resizer":
    "Crop the handwriting first, then enter the exact width and height required by the form. The default is 300 × 100 pixels.",
  "signature-creator":
    "Draw with a finger, stylus or mouse. Use Clear drawing to try again. The PNG has a transparent background.",
  "image-watermark":
    "Enter your studio name and check the light lettering against the lower part of the picture.",
  "image-to-text":
    "Try a straight, evenly lit photo of an English receipt. Proofread the extracted amounts.",
  "image-to-base64":
    "Choose a small icon. The downloaded text starts with a data URL prefix and is larger than the binary picture.",
  "base64-to-image":
    "Choose a text file containing raw Base64 or a complete image data URL. The decoded picture is exported as PNG.",
  "image-metadata-remover":
    "Re-encode a camera photo as PNG before sharing. The original remains unchanged and visible landmarks are still present.",
  "image-format-converter":
    "Choose PNG for a transparent diagram or JPG for a photo with a white background.",
  "qr-code-generator":
    "Paste a complete link including https:// and scan the PNG with a phone before printing.",
  "word-counter":
    "Choose a plain UTF-8 text file. Words are separated by whitespace and the character total includes spaces and line breaks.",
  "file-size-calculator":
    "Check a file before attaching it to an application. A 100 KB limit here means 100,000 bytes.",
};
export function example(id: string, name: string) {
  if (examples[id]) return examples[id];
  if (["html-to-pdf", "markdown-to-pdf", "text-to-pdf"].includes(id))
    return "Choose a short UTF-8 file with basic Latin text. Output uses simple line wrapping. Styles, links, scripts and embedded media are not rendered.";
  if (id.endsWith("-to-pdf"))
    return "Choose pictures in reading order. Use the up arrows to move the cover to the top. Each picture becomes one page, sized to its pixel dimensions.";
  const format = name.split(" to ").pop();
  if (id.startsWith("pdf-to-"))
    return (
      "For a three-page handout, extract the ZIP to find three numbered " +
      format +
      " images, one per page."
    );
  return (
    "Select a " +
    name.split(" to ")[0] +
    " picture. Check the new " +
    format +
    " preview before downloading. JPEG output replaces transparency with white."
  );
}

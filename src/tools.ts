import {
  Files,
  Scissors,
  Minimize2,
  FileImage,
  Images,
  FilePenLine,
  RotateCw,
  FileSignature,
  FileMinus,
  Copy,
  ArrowDownUp,
  FilePlus,
  Crop,
  ScanText,
  FileText,
  Hash,
  Droplets,
  Image,
  FileSearch,
  Maximize,
  QrCode,
  Pencil,
  Highlighter,
  Type,
  FileArchive,
  Table2,
} from "lucide-react";
export const groups = [
  "All Tools",
  "Organize",
  "Optimize",
  "Convert",
  "Edit",
  "Image Tools",
  "More",
];
const icons = [
  Files,
  Scissors,
  Minimize2,
  FileImage,
  Images,
  FilePenLine,
  RotateCw,
  FileSignature,
  FileMinus,
  Copy,
  ArrowDownUp,
  FilePlus,
  Crop,
  ScanText,
  FileText,
  Hash,
  Droplets,
  Image,
  FileSearch,
  Maximize,
  QrCode,
  Pencil,
  Highlighter,
  Type,
  FileArchive,
  Table2,
];
export const tools: {
  name: string;
  desc: string;
  group: number;
  originalGroup: number;
  id: string;
  Icon: typeof Files;
  color: number;
}[] = [];
function add(
  group: number,
  name: string,
  desc: string,
  icon: number,
  color = icon % 8,
) {
  tools.push({
    group,
    originalGroup: group,
    name,
    desc,
    Icon: icons[icon],
    color,
    id: name.toLowerCase().replaceAll(" ", "-"),
  });
}
add(1, "Merge PDF", "Combine multiple PDFs into one document.", 0);
add(1, "Split PDF", "Separate a PDF into individual pages or ranges.", 1);
add(2, "Compress PDF", "Reduce PDF file size while keeping text readable.", 2);
add(3, "PDF to JPG", "Convert PDF pages into high-quality JPG images.", 3);
add(3, "JPG to PDF", "Turn one or more JPG images into a PDF.", 4);
add(
  4,
  "Edit PDF",
  "Add text, images, highlights and drawings or redact a rectangle.",
  5,
);
add(1, "Rotate PDF", "Turn PDF pages to the correct orientation.", 6);
add(4, "Sign PDF", "Draw your signature and place it on a PDF.", 7);
add(1, "Remove PDF pages", "Delete unwanted pages from your document.", 8);
add(1, "Extract PDF pages", "Save selected pages in a separate PDF.", 9);
add(1, "Rearrange PDF pages", "Put pages in a custom order.", 10);
add(1, "Duplicate PDF pages", "Repeat selected pages in place.", 9, 4);
add(
  1,
  "Reverse PDF pages",
  "Read a backward scan from last page to first.",
  10,
  5,
);
add(1, "Insert blank pages", "Add space for notes after selected pages.", 11);
add(1, "Crop PDF", "Trim the visible margins on every page.", 12);
add(2, "Grayscale PDF", "Render a black and white copy for printing.", 16);
add(2, "Resize PDF pages", "Fit pages onto A4 or Letter paper.", 19);
add(
  2,
  "Optimize scanned PDF",
  "Recompress large scans into smaller page images.",
  13,
);
for (const f of ["PNG", "WebP", "Images", "BMP"])
  add(
    3,
    f + " to PDF",
    "Create a PDF with one page per " +
      f.toLowerCase().replace("images", "image") +
      ".",
    4,
  );
for (const f of ["Text", "Markdown", "HTML"])
  add(
    3,
    f + " to PDF",
    "Print plain text from a " + f + " file using basic Latin characters.",
    14,
  );
for (const f of ["PNG", "WebP"])
  add(3, "PDF to " + f, "Render each page as a " + f + " image in a ZIP.", 3);
add(3, "PDF to Text", "Copy the embedded text into a TXT file.", 14);
add(
  3,
  "Extract images from PDF",
  "Save embedded raster images as PNG files.",
  17,
);
add(4, "Add watermark", "Stamp a diagonal label across your pages.", 16);
add(4, "Add page numbers", "Number each page along the bottom.", 15);
add(
  4,
  "Add header and footer",
  "Place a repeating title and footer on every page.",
  23,
);
add(4, "Edit PDF metadata", "Change the title, author and subject.", 5);
add(4, "Remove PDF metadata", "Clear common document properties and XMP.", 8);
add(6, "PDF viewer", "Read a local document page by page.", 18);
add(
  6,
  "PDF information",
  "Check page count, file size and document properties.",
  18,
);
add(
  6,
  "OCR PDF",
  "Read scans in five languages and export text or a searchable PDF.",
  13,
);
add(6, "Compare PDF text", "Find changes in extracted text line by line.", 10);
add(
  6,
  "Create PDF contact sheet",
  "Collect page thumbnails on a single PDF sheet.",
  25,
);
add(
  6,
  "Convert PDF pages to ZIP",
  "Save each page as a separate PDF in one archive.",
  24,
);
for (const [name, desc, i] of [
  [
    "Image compressor",
    "Reduce photo size with a JPEG quality or KB target.",
    2,
  ],
  ["Image resizer", "Set exact pixel dimensions for a picture.", 19],
  ["Image cropper", "Select a rectangle using pixel coordinates.", 12],
  ["Passport photo maker", "Center crop to 35 × 45 mm proportions.", 17],
  ["Signature resizer", "Prepare a signature for an application form.", 7],
  ["Signature creator", "Draw a signature and download a PNG.", 21],
  ["Image watermark", "Overlay a label on your picture.", 16],
  ["Image to text", "Read English words from a photo.", 13],
  ["Image to Base64", "Encode a picture as a data URL.", 14],
  ["Base64 to image", "Decode a text file containing image data.", 17],
  [
    "Image metadata remover",
    "Re-encode pixels without original camera tags.",
    8,
  ],
  ["Image format converter", "Export a photo as JPG, PNG or WebP.", 4],
] as const)
  add(5, name, desc, i);
for (const pair of [
  "JPG to PNG",
  "PNG to JPG",
  "WebP to JPG",
  "JPG to WebP",
  "PNG to WebP",
])
  add(
    5,
    pair,
    "Convert a picture from " + pair.split(" to ").join(" into ") + ".",
    17,
  );
add(6, "QR code generator", "Make a QR code from a link or short message.", 20);
add(6, "Word counter", "Count words and characters in a text file.", 23);
add(
  6,
  "File size calculator",
  "Check exact bytes, KB and MB before submitting.",
  15,
);

import { publication } from "./publication";
for (const record of publication.tools || []) {
  const i = tools.findIndex((t) => t.id === record.id);
  if (i < 0) continue;
  if (record.enabled === 0) {
    tools.splice(i, 1);
    continue;
  }
  if (record.description) tools[i].desc = record.description;
  if (record.category > 0 && record.category < groups.length)
    tools[i].group = record.category;
}

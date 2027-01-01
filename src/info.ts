export const info: Record<string, string[]> = {
  about: [
    "About us",
    "HelloPDF is a collection of browser tools for everyday paperwork. Prepare a scan, assemble a report or resize an application photo without an account.",
  ],
  pricing: [
    "Pricing",
    "All available tools are free. There are no subscriptions or payment requests.",
  ],
  privacy: [
    "Privacy policy",
    "Selected documents, names and results stay in your browser. Our hosting provider receives normal page requests, including the requested tool URL, IP address and browser details. No analytics or advertising scripts run.",
  ],
  cookies: [
    "Cookie policy",
    "HelloPDF uses local storage for the theme, favorites, recent tools and counts of completed operations. Cookie preferences lets you clear these. Your browser can also cache public app assets.",
  ],
  terms: [
    "Terms and conditions",
    "Use only files you have permission to process. Keep a backup and check results before sharing or submitting. Availability and exact formatting are not guaranteed.",
  ],
  security: [
    "Data security",
    "Local processing avoids file uploads. Use a trusted device and updated browser. Close the page after working on shared computers and remove downloaded copies.",
  ],
  processing: [
    "File processing policy",
    "Tools read your selection in browser memory. PDF rendering and text recognition can start local workers. OCR downloads the English model from this site.",
  ],
  retention: [
    "File retention policy",
    "Files are processed in your browser. HelloPDF keeps no server copy. When a result is ready, the tool releases the selected files and keeps the result available for two minutes. Choose Delete files to clear it sooner. If your browser suspends the tab, it checks the deadline when you return. Original files and saved downloads remain on your device. Before processing or while viewing a PDF, remove the file or close the tab to end the session.",
  ],
  advertising: [
    "Advertising disclosure",
    "There are currently no active advertising providers or sponsored placements.",
  ],
  copyright: [
    "Copyright policy",
    "You retain rights to your own documents. Obtain permission before editing or redistributing other people’s material.",
  ],
  accessibility: [
    "Accessibility statement",
    "Use Tab to navigate, Enter to open tools and the slash key to search on the homepage. Drawing tools require a pointer or touch input.",
  ],
  disclaimer: [
    "Disclaimer",
    "HelloPDF is independent of government agencies. Check the latest size, format and photo requirements in your application instructions. A drawn signature is a graphic and does not certify identity.",
  ],
  help: [
    "Help center",
    "If a file fails, check its type and size. Use an unlocked original, split large PDFs into sections, or retry in a current browser. For scanned pages, try OCR PDF.",
  ],
  faq: [
    "Frequently asked questions",
    "Do I need an account? No. Where is my output? Choose Download after processing and check your browser’s downloads list. Can I undo changes? Your original is left untouched.",
  ],
};
export const guides: Record<string, string[]> = {
  "compress-a-scan": [
    "How to compress a PDF without losing readability",
    "Start with a copy and check its size. A text-based invoice may already be smaller than a compressed scan. For a scan, try quality 80 first.",
    "Open the result and zoom in on the smallest date or decimal point. If digits touch or disappear, raise quality. Target mode can reduce pixel dimensions, so inspect those results especially closely.",
    "compress-pdf",
  ],
  "merge-on-android": [
    "How to merge PDFs on Android",
    "Save your PDFs to Downloads first. Open Merge PDF, tap Select PDFs and choose your cover letter. Add attachments one by one if the picker does not support multiple selection.",
    "Use the up arrows to fix the order. Merge, download and open the saved file. Check the transition between each pair of documents before submitting.",
    "merge-pdf",
  ],
  "resize-a-signature": [
    "Resize a signature for an application",
    "Crop empty margins from your scan. Divide the requested width by height and compare that ratio with the crop. Similar proportions will keep the handwriting from stretching.",
    "Enter the exact pixel dimensions in Signature resizer. Check the JPEG size separately. A KB target in Image compressor can change dimensions, so verify both before submission.",
    "signature-resizer",
  ],

  "images-in-one-pdf": [
    "Turn several photos into one PDF",
    "Rotate each photo upright before selecting it. Start with the front of the document, then add the back. Use the up arrows to change the order.",
    "Open the finished file in PDF viewer and check the page count. If the pages are different sizes, use Resize PDF pages to center them on A4 sheets.",
    "images-to-pdf",
  ],
  "job-application-size": [
    "Reduce PDF size for a job application",
    "Check whether the limit applies to each attachment or to the complete application. Remove duplicate scans before trying compression. A digital CV usually needs much less space than a photo of the same page.",
    "If the employer uses automated text screening, preserve the original text CV. Compress only scanned certificates and check their stamps at high zoom before joining the files.",
    "compress-pdf",
  ],
  "exam-document-checklist": [
    "Prepare files for an online examination",
    "Make a list of the accepted file types, dimensions, backgrounds and size ranges from the current examination notice. Keep separate originals of your signature, photo and identity records.",
    "Resize a copy to the required proportions. Check the final file size and view the portal preview before submitting. HelloPDF is independent of examination authorities.",
    "file-size-calculator",
  ],
  "check-document-properties": [
    "Check and clear document properties",
    "Open PDF information to look for names in Author and Subject. Standard properties sometimes include the account that created the original document.",
    "Save a copy using Remove PDF metadata. Reopen it and check the properties again. Comments, attachments, embedded photos and the visible page may contain separate personal details.",
    "remove-pdf-metadata",
  ],
  "local-processing": [
    "What happens when you select a file?",
    "The file picker grants this page access to your selection. HelloPDF reads those bytes into browser memory. A PDF viewer renders a page into a canvas and a download link points to a locally generated result.",
    "Your browser can still request code, fonts or the English recognition model. In the Network panel, compare the requests before and after selecting a sample file. Close the tab when finished.",
    "pdf-viewer",
  ],
  "scan-with-phone": [
    "Scan paperwork with a phone",
    "Place the page on a contrasting surface in indirect light. Hold the phone parallel to the page. Check that the corners are square and the smallest figures look sharp before taking the next picture.",
    "Crop the background while keeping stamps and page numbers. Combine the pictures in order. On a multi-page scan, compare the number of images with the number of paper sheets.",
    "image-cropper",
  ],
  "read-scanned-text": [
    "Get searchable text from an English scan",
    "Try PDF to Text first. If the page is a photograph without embedded words, rotate it upright and use OCR PDF. Start with one page to check recognition quality.",
    "Open the TXT download in a text editor and search for a distinctive phrase. Proofread similar characters such as zero and capital O. The text is a separate file and the original PDF remains unchanged.",
    "ocr-pdf",
  ],
};

import { stores, appName, appDescription } from "./stores";
export const info: Record<string, string[]> = {
  contact: [
    "Contact us",
    "For help, include your browser, the tool name and the step where you had trouble. Leave out document contents, filenames, passwords and payment details.",
  ],
  "report-a-problem": [
    "Report a problem",
    "Describe what happened and what you expected. If you can reproduce the issue with a blank sample, include those steps. Do not send your document.",
  ],
  advertise: [
    "Advertise with us",
    "We review sponsors for suitability before placement. Provide your business name, destination domain, intended audience and campaign dates. We decline deceptive downloads, forced navigation, gambling and adult promotions.",
  ],
  partnerships: [
    "Partnership enquiries",
    "Describe the audience you serve and the document workflow you want to improve. We do not share user files, extracted content or lists of people who used a tool.",
  ],
  refunds: [
    "Refund policy",
    "Free tools incur no charge. If you have a payment record in an enabled account, use Request refund next to the transaction. A request is subject to review. It does not initiate a transfer or cancel renewals.",
  ],
  cancellation: [
    "Subscription cancellation",
    "Where billing is enabled, sign in and choose Cancel at period end on an active subscription. Check the renewal date and confirmation. Cancellation and a refund request are separate actions.",
  ],
  about: [
    "About us",
    "HelloPDF is a collection of browser tools for everyday paperwork. Prepare a scan, assemble a report or resize an application photo without an account.",
  ],
  pricing: [
    "Pricing",
    "All available tools are free. Optional supporter memberships help fund the tools. No subscription is required.",
  ],
  privacy: [
    "Privacy policy",
    "Selected documents, names and results stay in your browser. Our hosting provider receives normal page requests, including the requested tool URL, IP address and browser details. Optional usage reporting, when enabled and accepted, counts views, coarse browser, device and country groups and tool completions or failures. It excludes filenames, document data and error messages. A support submission stores the email and message you enter.",
  ],
  cookies: [
    "Cookie policy",
    "HelloPDF uses local storage for the theme, favorites, recent tools and counts of completed operations. Cookie preferences lets you clear these, withdraw optional consent and review your choices. The preference version and choices persist in your browser. Your browser can also cache public app assets.",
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
    "Tools read your selection in browser memory. PDF rendering and text recognition can start local workers. OCR downloads the selected recognition model from this site.",
  ],
  retention: [
    "File retention policy",
    "Files are processed in your browser. HelloPDF keeps no server copy. When a result is ready, the tool releases the selected files and keeps the result available for two minutes. Choose Delete files to clear it sooner. If your browser suspends the tab, it checks the deadline when you return. Original files and saved downloads remain on your device. Before processing or while viewing a PDF, remove the file or close the tab to end the session.",
  ],
  advertising: [
    "Advertising disclosure",
    "After you enable advertising and personalization, the homepage may load Adsterra scripts directly on the homepage. These scripts can access homepage content and browser storage. They are excluded from document tools. You can withdraw permission in Cookie preferences. With permission, public pages may display a labelled direct sponsor link. Following it opens the sponsor’s site. No ad provider receives your files or previews.",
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
if (stores.length)
  info.docsy = ["Download " + appName + " App", appDescription];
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
    "Your browser can still request code, fonts or a recognition model. In the Network panel, compare the requests before and after selecting a sample file. Close the tab when finished.",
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

  "crop-or-redact": [
    "Why cropping a PDF does not hide private information",
    "Suppose you trim the account number off the top of a statement. A PDF crop changes its visible rectangle. Another viewer may still recover the content outside that rectangle.",
    "Try the crop on a sample document and run PDF to Text afterwards. If the hidden words appear, the underlying page still contains them. Use a dedicated redaction workflow for confidential material and check the final file independently.",
    "pdf-to-text",
  ],
  "check-portfolio": [
    "Check a portfolio before sharing it",
    "Export a contact sheet to spot inconsistent orientations, duplicate pages and empty sheets. For a twelve-page portfolio you should see three rows of four thumbnails.",
    "Fix orientation first. Then rearrange the pages using their original numbers, with the strongest project after the cover. Review at full size because a thumbnail cannot reveal fine-print legibility.",
    "create-pdf-contact-sheet",
  ],
  "png-or-jpg": [
    "Choose an image format for signatures and photos",
    "A signature has solid strokes and sharp edges. Try PNG to keep the outline crisp and preserve transparent pixels. JPEG is often smaller for a camera portrait.",
    "Compare copies at the same pixel size. Zoom in around the pen strokes to find JPEG compression artifacts. If a portal requires a JPEG signature, start with a clean original and avoid repeatedly compressing an already compressed copy.",
    "image-format-converter",
  ],
};
import { publication } from "./publication";
for (const post of publication.guides || []) {
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug) ||
    post.slug in info ||
    !post.title ||
    !post.body?.includes("\n")
  )
    throw Error("Review article " + post.slug);
  const [intro, ...paragraphs] = post.body.split("\n");
  guides[post.slug] = [post.title, intro, paragraphs.join("\n"), "#tools"];
}

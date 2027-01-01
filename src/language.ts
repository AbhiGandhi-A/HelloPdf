import { useEffect, useState } from "react";
export const hindi: Record<string, string> = {
  "add-header-and-footer": "हेडर और फ़ुटर जोड़ें",
  "add-page-numbers": "पेज नंबर जोड़ें",
  "add-watermark": "वॉटरमार्क जोड़ें",
  "base64-to-image": "Base64 से चित्र",
  "bmp-to-pdf": "BMP से PDF",
  "compare-pdf-text": "PDF के पाठ की तुलना करें",
  "compress-pdf": "PDF का आकार घटाएँ",
  "convert-pdf-pages-to-zip": "PDF के पेज ZIP में सहेजें",
  "create-pdf-contact-sheet": "PDF संपर्क शीट बनाएँ",
  "crop-pdf": "PDF काटें",
  "duplicate-pdf-pages": "पेज की प्रतिलिपि बनाएँ",
  "edit-pdf": "PDF संपादित करें",
  "edit-pdf-metadata": "PDF मेटाडेटा बदलें",
  "extract-images-from-pdf": "PDF से चित्र निकालें",
  "extract-pdf-pages": "PDF से पेज निकालें",
  "file-size-calculator": "फ़ाइल का आकार जाँचें",
  "grayscale-pdf": "PDF को श्वेत-श्याम बनाएँ",
  "html-to-pdf": "HTML से PDF",
  "image-compressor": "चित्र का आकार घटाएँ",
  "image-cropper": "चित्र काटें",
  "image-format-converter": "चित्र का प्रारूप बदलें",
  "image-metadata-remover": "चित्र का मेटाडेटा हटाएँ",
  "image-resizer": "चित्र का आकार बदलें",
  "image-to-base64": "चित्र से Base64",
  "image-to-text": "चित्र से पाठ",
  "image-watermark": "चित्र पर वॉटरमार्क",
  "images-to-pdf": "चित्रों से PDF",
  "insert-blank-pages": "खाली पेज जोड़ें",
  "jpg-to-pdf": "JPG से PDF",
  "jpg-to-png": "JPG से PNG",
  "jpg-to-webp": "JPG से WebP",
  "markdown-to-pdf": "Markdown से PDF",
  "merge-pdf": "PDF जोड़ें",
  "ocr-pdf": "PDF से पाठ पहचानें",
  "optimize-scanned-pdf": "स्कैन की गई PDF का आकार घटाएँ",
  "passport-photo-maker": "पासपोर्ट फ़ोटो बनाएँ",
  "pdf-information": "PDF की जानकारी",
  "pdf-to-jpg": "PDF से JPG",
  "pdf-to-png": "PDF से PNG",
  "pdf-to-text": "PDF से पाठ",
  "pdf-to-webp": "PDF से WebP",
  "pdf-viewer": "PDF देखें",
  "png-to-jpg": "PNG से JPG",
  "png-to-pdf": "PNG से PDF",
  "png-to-webp": "PNG से WebP",
  "qr-code-generator": "QR कोड बनाएँ",
  "rearrange-pdf-pages": "पेज का क्रम बदलें",
  "remove-pdf-metadata": "PDF मेटाडेटा हटाएँ",
  "remove-pdf-pages": "PDF के पेज हटाएँ",
  "resize-pdf-pages": "पेज का आकार बदलें",
  "reverse-pdf-pages": "पेज का क्रम उलटें",
  "rotate-pdf": "PDF घुमाएँ",
  "sign-pdf": "PDF पर हस्ताक्षर करें",
  "signature-creator": "हस्ताक्षर बनाएँ",
  "signature-resizer": "हस्ताक्षर का आकार बदलें",
  "split-pdf": "PDF बाँटें",
  "text-to-pdf": "पाठ से PDF",
  "webp-to-jpg": "WebP से JPG",
  "webp-to-pdf": "WebP से PDF",
  "word-counter": "शब्द गिनें",
};
export const categories = [
  "सभी टूल",
  "व्यवस्थित करें",
  "आकार घटाएँ",
  "बदलें",
  "संपादन",
  "चित्र",
  "अन्य",
  "पसंदीदा",
  "हाल के",
];
export function useHindi() {
  const [hi, set] = useState(false);
  useEffect(() => {
    const sync = () => set(localStorage.interfaceLanguage === "hi");
    sync();
    window.addEventListener("language-choice", sync);
    return () => window.removeEventListener("language-choice", sync);
  }, []);
  return hi;
}
export function chooseLanguage(language: string) {
  localStorage.interfaceLanguage = language;
  window.dispatchEvent(new Event("language-choice"));
}

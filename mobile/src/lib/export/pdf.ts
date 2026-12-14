// Druckbare HTML-Seite als PDF ausgeben.
// Handy-App: PDF-Datei erzeugen und über «Teilen» weitergeben (Mail, Dateien, WhatsApp …).
// Browser/PWA: Druckdialog öffnen, dort «Als PDF sichern» wählen.

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export async function exportPdf(html: string, fileName: string): Promise<void> {
  if (Platform.OS === 'web') return printInBrowser(html, fileName);
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: fileName });
  } else {
    await Print.printAsync({ uri });
  }
}

function printInBrowser(html: string, fileName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') return reject(new Error('Kein Browser'));
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    const previousTitle = document.title;
    iframe.onload = () => {
      const win = iframe.contentWindow;
      if (!win) {
        iframe.remove();
        return reject(new Error('Drucken nicht möglich'));
      }
      // Viele Browser schlagen den Seitentitel als Dateinamen vor
      document.title = fileName.replace(/\.pdf$/, '');
      const cleanup = () => {
        document.title = previousTitle;
        setTimeout(() => iframe.remove(), 1000);
      };
      win.addEventListener('afterprint', cleanup, { once: true });
      win.focus();
      win.print();
      // Fallback, falls «afterprint» nicht kommt (z. B. Safari)
      setTimeout(() => {
        if (document.title !== previousTitle) cleanup();
      }, 60_000);
      resolve();
    };
    iframe.srcdoc = html;
    document.body.appendChild(iframe);
  });
}

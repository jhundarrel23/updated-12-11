/* eslint-disable no-alert */
// Shared print utilities to produce reliable, consistent print output across the app
// - Uses hidden iframe to avoid popup blockers
// - Ensures linked stylesheets and web fonts finish loading before triggering print
// - Hides non-print UI via provided stylesheets (e.g., professional-print-styles.css)
// - Automatically cleans up after printing

export function printHtmlDocument(title, bodyHtml, options = {}) {
  const { stylesheets = [], inlineHeadCss = '', printDelayMs = 500 } = options;

  // Create hidden iframe
  const iframe = document.createElement('iframe');
  iframe.id = 'print-iframe-' + Date.now();
  iframe.style.position = 'absolute';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  iframe.style.visibility = 'hidden';
  
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow.document;
  
  const linksHtml = stylesheets
    .map((href) => `<link rel="stylesheet" href="${href}" media="all">`)
    .join('');

  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title || 'Print'}</title>
    ${linksHtml}
    <style>${inlineHeadCss || ''}</style>
  </head>
  <body>
    ${bodyHtml || ''}
  </body>
  </html>`);
  iframeDoc.close();

  const waitForAssets = async () => {
    // Wait for iframe to load
    if (iframeDoc.readyState !== 'complete') {
      await new Promise((resolve) => {
        iframe.addEventListener('load', resolve, { once: true });
      });
    }

    // Wait for stylesheets to finish loading
    const linkElements = Array.from(iframeDoc.querySelectorAll('link[rel="stylesheet"]'));
    await Promise.all(
      linkElements.map((link) => {
        if (link.sheet) return Promise.resolve();
        return new Promise((resolve) => {
          link.addEventListener('load', resolve, { once: true });
          link.addEventListener('error', resolve, { once: true });
        });
      })
    );

    // Wait for fonts (if supported)
    try {
      if (iframeDoc.fonts && iframeDoc.fonts.ready) {
        await iframeDoc.fonts.ready;
      }
    } catch (_) {
      // ignore font readiness errors
    }

    // Small delay to ensure layout settles
    await new Promise((r) => setTimeout(r, printDelayMs));
  };

  const triggerPrint = async () => {
    try {
      await waitForAssets();
      
      // Focus the iframe and trigger print
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      
      // Cleanup after print
      const cleanup = () => {
        setTimeout(() => {
          if (iframe && iframe.parentNode) {
            document.body.removeChild(iframe);
          }
        }, 1000);
      };

      // Listen for afterprint event
      iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });
      
      // Fallback cleanup in case afterprint doesn't fire
      setTimeout(cleanup, 5000);
      
    } catch (error) {
      console.error('Print failed:', error);
      alert('An error occurred while trying to print. Please try again.');
      
      // Cleanup on error
      if (iframe && iframe.parentNode) {
        document.body.removeChild(iframe);
      }
    }
  };

  triggerPrint();
  return iframe;
}

export function printElementContent(title, element, options = {}) {
  if (!element) {
    console.error('printElementContent: element not found');
    return null;
  }
  return printHtmlDocument(title, element.innerHTML, options);
}
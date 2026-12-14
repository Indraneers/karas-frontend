/** Print a sale's invoice without leaving the page: load it in a hidden frame, which prints itself. */
export function printInvoice(saleId: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  frame.src = `/invoice/${encodeURIComponent(saleId)}?print=true`;
  document.body.appendChild(frame);
  // the print dialog blocks while open; clean up well after
  setTimeout(() => frame.remove(), 120_000);
}

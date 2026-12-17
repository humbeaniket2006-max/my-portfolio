// Google Analytics, loaded once the page has finished loading and is idle.
export function initAnalytics() {
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', 'G-QVLKRSM7F6');
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=G-QVLKRSM7F6';
  document.head.appendChild(s);
}

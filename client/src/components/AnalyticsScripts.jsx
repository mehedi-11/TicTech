import { useEffect } from 'react';

/**
 * Loads Google Analytics 4 (gtag.js) and Facebook Pixel when env vars are configured.
 */
export default function AnalyticsScripts() {
  const gaId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  const fbPixelId = import.meta.env.VITE_FB_PIXEL_ID;

  useEffect(() => {
    if (gaId && !document.getElementById('tictech-ga-script')) {
      const script = document.createElement('script');
      script.id = 'tictech-ga-script';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('config', gaId);
    }

    if (fbPixelId && !document.getElementById('tictech-fb-pixel')) {
      const script = document.createElement('script');
      script.id = 'tictech-fb-pixel';
      script.innerHTML = `
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
        n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
        document,'script','https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${fbPixelId}');
        fbq('track', 'PageView');
      `;
      document.head.appendChild(script);
    }
  }, [gaId, fbPixelId]);

  return null;
}

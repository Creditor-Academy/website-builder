const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

/** Public container ids look like GTM-XXXX. Anything else is not injected. */
export function isGtmId(value: string): boolean {
  return GTM_ID_PATTERN.test(value.trim());
}

/**
 * Official Google Tag Manager head snippet.
 * The container id is an argument so the page never hardcodes it.
 * GA4 is not loaded here; it is configured inside the container.
 */
export function renderGtmHead(id: string): string {
  const containerId = id.trim();
  if (!isGtmId(containerId)) return "";
  return `<!-- Google Consent Mode v2 Default (before GTM) -->
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
(function(){var s=null;try{s=JSON.parse(localStorage.getItem('athena_cookie_consent')||'null');}catch(e){}
gtag('consent','default',{ad_storage:s&&s.marketing?'granted':'denied',ad_user_data:s&&s.marketing?'granted':'denied',ad_personalization:s&&s.marketing?'granted':'denied',analytics_storage:s&&s.analytics?'granted':'denied',functionality_storage:s&&s.functional?'granted':'denied',personalization_storage:s&&s.functional?'granted':'denied',security_storage:'granted',wait_for_update:500});})();</script>
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var started=false;function go(){if(started)return;started=true;
var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);}
/* Load the container after the page has finished loading (or on the first touch, key press or scroll) so it does not compete with the first screen. Events already pushed to dataLayer are kept and processed when it loads. */
['pointerdown','keydown','scroll','touchstart'].forEach(function(e){w.addEventListener(e,go,{once:true,passive:true});});
function later(){setTimeout(go,1500);}
if(d.readyState==='complete'){later();}else{w.addEventListener('load',later);}
})(window,document,'script','dataLayer','${containerId}');</script>
<!-- End Google Tag Manager -->`;
}

/** Official Google Tag Manager noscript iframe, placed immediately after <body>. */
export function renderGtmBody(id: string): string {
  const containerId = id.trim();
  if (!isGtmId(containerId)) return "";
  return `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${containerId}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;
}

// Antonin Seichepine · Portfolio
// Menu mobile + consentement à la mesure d'audience (Google Analytics 4)

document.addEventListener('DOMContentLoaded', function () {
  // Menu mobile
  var toggle = document.querySelector('.pnav-toggle');
  var links = document.querySelector('.pnav-links');
  if (toggle && links) {
    var setMenuOpen = function (open) {
      links.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () {
      setMenuOpen(!links.classList.contains('open'));
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenuOpen(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setMenuOpen(false);
    });
  }

  // Consentement GA4 : rien n'est chargé avant un accord explicite.
  var CONSENT_KEY = 'cookie_consent';
  var CONSENT_VERSION = 4;
  var CONSENT_DURATION_MONTHS = 6;
  var GA_MEASUREMENT_ID = 'G-J38ZWT67FQ';
  var GA_SCRIPT_ID = 'google-analytics-gtag';
  var GA_LOADED_FLAG = '__portfolioGa4Loaded';
  var GA_DISABLE_FLAG = 'ga-disable-' + GA_MEASUREMENT_ID;
  var GA_COOKIE_MAX_AGE_SECONDS = 34128000; // Environ 13 mois
  var banner = document.getElementById('cookie-banner');
  var acceptBtn = document.getElementById('cookie-accept');
  var declineBtn = document.getElementById('cookie-decline');
  var reopenBtn = document.getElementById('reopen-cookie-settings');

  function readConsent() {
    var raw = null;
    try { raw = localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      var consent = JSON.parse(raw);
      var valid = consent &&
        consent.version === CONSENT_VERSION &&
        (consent.analytics === 'granted' || consent.analytics === 'denied') &&
        typeof consent.expiresAt === 'string' &&
        Date.parse(consent.expiresAt) > Date.now();
      if (valid) return consent;
    } catch (e) {}
    // Choix absent, expiré ou d'une ancienne version : on redemande.
    try { localStorage.removeItem(CONSENT_KEY); } catch (e) {}
    return null;
  }

  function saveConsent(analyticsStatus) {
    var decidedAt = new Date();
    var expiresAt = new Date(decidedAt.getTime());
    expiresAt.setUTCMonth(expiresAt.getUTCMonth() + CONSENT_DURATION_MONTHS);
    var consent = {
      version: CONSENT_VERSION,
      analytics: analyticsStatus,
      decidedAt: decidedAt.toISOString(),
      expiresAt: expiresAt.toISOString()
    };
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(consent)); } catch (e) {}
    return consent;
  }

  function hasAnalyticsConsent(consent) {
    return Boolean(consent && consent.version === CONSENT_VERSION && consent.analytics === 'granted');
  }

  function expireCookie(name, domain) {
    var cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=/; SameSite=Lax';
    if (domain) cookie += '; domain=' + domain;
    if (window.location.protocol === 'https:') cookie += '; Secure';
    document.cookie = cookie;
  }

  function deleteGoogleAnalyticsCookies() {
    var cookieNames = document.cookie.split(';').map(function (part) {
      return part.split('=')[0].trim();
    }).filter(function (name) {
      return name === '_ga' || name.indexOf('_ga_') === 0;
    });
    var domains = [''];
    var hostnameParts = window.location.hostname.split('.');
    while (hostnameParts.length > 1) {
      var domain = hostnameParts.join('.');
      domains.push(domain, '.' + domain);
      hostnameParts.shift();
    }
    cookieNames.forEach(function (name) {
      domains.forEach(function (domain) { expireCookie(name, domain); });
    });
  }

  function disableGoogleAnalytics() {
    window[GA_DISABLE_FLAG] = true;
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
    }
    deleteGoogleAnalyticsCookies();
  }

  function loadGoogleAnalytics(consent) {
    if (!hasAnalyticsConsent(consent)) return;
    if (window[GA_LOADED_FLAG] || document.getElementById(GA_SCRIPT_ID)) return;

    window[GA_DISABLE_FLAG] = false;
    window[GA_LOADED_FLAG] = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('set', 'ads_data_redaction', true);
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: GA_COOKIE_MAX_AGE_SECONDS,
      cookie_update: false,
      send_page_view: true
    });

    var script = document.createElement('script');
    script.id = GA_SCRIPT_ID;
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID);
    script.addEventListener('error', function () {
      window[GA_LOADED_FLAG] = false;
      script.remove();
    });
    document.head.appendChild(script);
  }

  function applyConsent(consent) {
    if (hasAnalyticsConsent(consent)) {
      loadGoogleAnalytics(consent);
    } else {
      disableGoogleAnalytics();
    }
  }

  function openConsentSettings() {
    if (!banner) return;
    banner.hidden = false;
    if (declineBtn) declineBtn.focus();
  }

  var storedConsent = readConsent();
  if (banner) {
    if (!storedConsent) {
      banner.hidden = false;
    } else {
      applyConsent(storedConsent);
    }

    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        applyConsent(saveConsent('granted'));
        banner.hidden = true;
      });
    }

    if (declineBtn) {
      declineBtn.addEventListener('click', function () {
        var analyticsWasLoaded = Boolean(window[GA_LOADED_FLAG] || document.getElementById(GA_SCRIPT_ID));
        applyConsent(saveConsent('denied'));
        banner.hidden = true;
        if (analyticsWasLoaded) {
          window.setTimeout(function () { window.location.reload(); }, 0);
        }
      });
    }
  }

  if (reopenBtn) {
    reopenBtn.addEventListener('click', openConsentSettings);
  }
});

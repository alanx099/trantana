(() => {
  const measurementId = 'G-KK3DGQLEYT';
  const consentCookie = 'trantana_analytics_consent';
  const consentMaxAge = 60 * 60 * 24 * 180;
  const productionHost = 'local.trantana.com';
  let analyticsLoaded = false;
  let consentTrigger = null;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500
  });

  const readCookie = (name) => {
    const prefix = `${name}=`;
    const value = document.cookie
      .split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith(prefix));
    return value ? decodeURIComponent(value.slice(prefix.length)) : null;
  };

  const existingConsent = () => {
    const localChoice = readCookie(consentCookie);
    if (localChoice === 'granted' || localChoice === 'denied') return localChoice;

    // Honor a Complianz choice from trantana.com when its cookie is shared
    // with this subdomain.
    const complianzChoice = readCookie('cmplz_statistics');
    if (complianzChoice === 'allow' || complianzChoice === 'granted') return 'granted';
    if (complianzChoice === 'deny' || complianzChoice === 'denied') return 'denied';
    return null;
  };

  const saveConsent = (choice) => {
    const domain = location.hostname.endsWith('.trantana.com')
      ? '; Domain=.trantana.com; Secure'
      : '';
    document.cookie = `${consentCookie}=${choice}; Max-Age=${consentMaxAge}; Path=/; SameSite=Lax${domain}`;
  };

  const removeAnalyticsCookies = () => {
    document.cookie.split(';').forEach((cookie) => {
      const name = cookie.split('=')[0].trim();
      if (name !== '_ga' && !name.startsWith('_ga_')) return;
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
      if (location.hostname.endsWith('.trantana.com')) {
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.trantana.com; SameSite=Lax; Secure`;
      }
    });
  };

  const loadAnalytics = () => {
    if (analyticsLoaded || location.hostname !== productionHost) return;
    analyticsLoaded = true;

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(script);

    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'auto'
    });
  };

  const applyConsent = (choice, persist = false) => {
    const granted = choice === 'granted';
    window.gtag('consent', 'update', {
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });

    if (persist) saveConsent(choice);
    if (granted) loadAnalytics();
    else {
      removeAnalyticsCookies();
      // A loaded third-party script cannot be unloaded safely. Reload after
      // withdrawal so the next page lifecycle never requests it.
      if (persist && analyticsLoaded) location.reload();
    }
  };

  const track = (eventName, parameters = {}) => {
    if (existingConsent() !== 'granted') return;
    window.gtag('event', eventName, parameters);
  };

  window.TrantanaAnalytics = { track };

  document.addEventListener('DOMContentLoaded', () => {
    const banner = document.querySelector('#analytics-consent');
    const settingsButton = document.querySelector('[data-consent-settings]');
    const choice = existingConsent();

    if (choice) applyConsent(choice);
    else banner.hidden = false;

    banner.querySelectorAll('[data-consent]').forEach((button) => {
      button.addEventListener('click', () => {
        applyConsent(button.dataset.consent, true);
        banner.hidden = true;
        consentTrigger?.focus({ preventScroll: true });
        consentTrigger = null;
      });
    });

    settingsButton.addEventListener('click', () => {
      consentTrigger = settingsButton;
      banner.hidden = false;
      banner.querySelector(`[data-consent="${existingConsent() || 'granted'}"]`).focus();
    });
  });
})();

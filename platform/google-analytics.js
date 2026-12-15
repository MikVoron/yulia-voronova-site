/* SmartPlate Google Analytics 4 bootstrap. Do not send personal or health data. */
(function (window, document) {
    'use strict';

    var tag = document.currentScript;
    if (tag && tag.hasAttribute('data-production-only') && window.location.hostname !== 'plate.voronova.online') return;

    var measurementId = 'G-L6V1GTCEHS';
    if (window.__smartPlateGoogleAnalyticsLoaded) return;
    window.__smartPlateGoogleAnalyticsLoaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
        window.dataLayer.push(arguments);
    };
    // Apply ad restrictions before the first automatic or explicit page view.
    window.gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    var explicitPageView = Boolean(tag && tag.hasAttribute('data-explicit-page-view'));
    var settings = {
        allow_google_signals: false,
        allow_ad_personalization_signals: false
    };
    if (explicitPageView) settings.send_page_view = false;
    window.gtag('config', measurementId, settings);
    if (explicitPageView) window.gtag('event', 'page_view', { send_to: measurementId });

    window.SmartPlateGoogleAnalytics = {
        event: function (eventName) {
            if (typeof eventName !== 'string' || !/^[a-z_]+$/.test(eventName)) return;
            window.gtag('event', eventName);
        }
    };

    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(script);
}(window, document));

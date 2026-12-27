(function () {
  "use strict";
  if (window.MisterRideLeadContract) return;
  var STORAGE_KEY = "mrg_first_touch_v1";
  var ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid", "msclkid", "yclid"];
  var CAMPAIGN_LABELS = {
    english_airport_transfer: "Airport Transfer EN",
    russian_airport_transfer: "Airport Transfer RU",
    english_car_with_driver: "Car With Driver EN",
    car_with_driver: "Car With Driver RU",
    investment_interest_en: "Investors EN",
    investment_interest_ru: "Investors RU",
    vehicle_management_en: "Vehicle Management EN",
    vehicle_management_ru: "Vehicle Management RU",
    monthly_driver_en: "Monthly Driver EN",
    monthly_driver_ru: "Monthly Driver RU",
    limousine_en_route_planner: "Limousine Route Planner EN",
    limousine_ru_route_planner: "Limousine Route Planner RU"
  };
  var CHALLENGE_ACTION = "mister_ride_lead";
  var AUDIENCE_MARKETS = [
    ["ae_local", "UAE", "ОАЭ"],
    ["gcc", "GCC", "Страны Персидского залива"],
    ["cis_russian_speaking", "Russia / CIS", "Россия / СНГ"],
    ["uk_europe", "UK / Europe", "Великобритания / Европа"],
    ["south_asia", "South Asia", "Южная Азия"],
    ["north_america", "North America", "Северная Америка"],
    ["other_global", "Other region", "Другой регион"]
  ];
  var challengeScriptPromise;
  function clean(value, limit) { return String(value || "").trim().slice(0, limit || 240); }
  function externalReferrerHost() { if (!document.referrer) return ""; try { var referrer = new URL(document.referrer); return referrer.origin === location.origin ? "" : clean(referrer.hostname.toLowerCase(), 180); } catch (error) { return ""; } }
  function createFirstTouch() { var query = new URLSearchParams(location.search); var snapshot = { first_landing_page: clean(location.pathname || "/", 240), first_referrer_host: externalReferrerHost() }; ATTRIBUTION_KEYS.forEach(function (key) { snapshot[key] = clean(query.get(key), 180); }); return snapshot; }
  function firstTouch() { try { var stored = sessionStorage.getItem(STORAGE_KEY); if (stored) { var parsed = JSON.parse(stored); if (parsed && typeof parsed === "object" && parsed.first_landing_page) return parsed; } var snapshot = createFirstTouch(); sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot)); return snapshot; } catch (error) { return createFirstTouch(); } }
  var immutableFirstTouch = firstTouch();
  function attribution() { return Object.assign({}, immutableFirstTouch); }
  function paidMedium(value) { return /^(cpc|ppc|paid|paid_search|paid_social|search_ads|social_ads|display)$/i.test(clean(value, 80)); }
  function channelLabel(snapshot) {
    var data = snapshot || attribution();
    var source = clean(data.utm_source, 80).toLowerCase();
    var medium = clean(data.utm_medium, 80).toLowerCase();
    var referrer = clean(data.first_referrer_host, 180).toLowerCase();
    if (data.gclid || data.gbraid || data.wbraid || (source === "google" && paidMedium(medium))) return "Google Ads";
    if (data.fbclid || ((source === "facebook" || source === "instagram" || source === "meta" || source === "fb" || source === "ig") && paidMedium(medium))) return "Meta Ads";
    if (data.msclkid || (source === "bing" && paidMedium(medium))) return "Microsoft Ads";
    if (data.yclid || (source === "yandex" && paidMedium(medium))) return "Yandex Ads";
    if (source && (medium === "organic" || medium === "seo")) return source.charAt(0).toUpperCase() + source.slice(1) + " Organic";
    if (source && (medium === "referral" || medium === "partner" || medium.indexOf("affiliate") !== -1)) return "Partner / Referral";
    if (referrer.indexOf("google.") !== -1) return "Google Organic";
    if (referrer.indexOf("yandex.") !== -1) return "Yandex Organic";
    if (referrer.indexOf("bing.") !== -1) return "Bing Organic";
    if (referrer.indexOf("instagram.") !== -1) return "Instagram Organic";
    if (referrer.indexOf("facebook.") !== -1) return "Facebook Organic";
    if (source) return clean(data.utm_source, 80);
    if (referrer) return "Referral: " + referrer;
    return "Direct / Website";
  }
  function campaignLabel(fallback) {
    var snapshot = attribution();
    var tagged = clean(snapshot.utm_campaign, 100);
    if (tagged) return tagged;
    var key = clean(fallback, 100);
    if (CAMPAIGN_LABELS[key]) return CAMPAIGN_LABELS[key];
    return key ? key.replace(/[_-]+/g, " ").replace(/\b\w/g, function (letter) { return letter.toUpperCase(); }) : "Website enquiry";
  }
  function whatsAppAttributionLines(result, fallbackCampaign, language) {
    var ru = language === "ru";
    var lines = [
      (ru ? "Источник: " : "Source: ") + channelLabel(),
      (ru ? "Кампания: " : "Campaign: ") + campaignLabel(fallbackCampaign)
    ];
    var requestId = clean(result && result.request_id, 80).replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase();
    if (requestId) lines.push((ru ? "Заявка: MR-" : "Reference: MR-") + requestId);
    return lines;
  }
  function attributedWhatsAppUrl(rawUrl, fallbackCampaign, language) {
    try {
      var url = new URL(rawUrl, location.href);
      if (!/(^|\.)wa\.me$|(^|\.)whatsapp\.com$/i.test(url.hostname)) return rawUrl;
      var existing = clean(url.searchParams.get("text"), 4000);
      if (/(^|\n)(Source|Источник):\s/i.test(existing)) return url.toString();
      if (!existing) existing = language === "ru" ? "Здравствуйте! Пишу в Mister Ride с сайта." : "Hello! I am contacting Mister Ride from the website.";
      var lines = [existing].concat(whatsAppAttributionLines(null, fallbackCampaign, language));
      url.searchParams.set("text", lines.join("\n"));
      return url.toString();
    } catch (error) { return rawUrl; }
  }
  function appendAttribution(params) { var snapshot = attribution(); Object.keys(snapshot).forEach(function (key) { params.set(key, snapshot[key]); }); return params; }
  function appendMeasurementContext(params) { var cell = document.querySelector("meta[name='mrg-measurement-cell']"); var campaign = document.querySelector("meta[name='mrg-default-campaign']"); var cellId = clean(cell && cell.getAttribute("content"), 120); var campaignKey = clean(campaign && campaign.getAttribute("content"), 180); if (!cellId || !campaignKey) return false; params.set("cell_id", cellId); params.set("campaign_key", campaignKey); return true; }
  function newRequestId() { if (!window.crypto || typeof window.crypto.randomUUID !== "function") throw new Error("Secure request ID is unavailable"); return window.crypto.randomUUID(); }
  function createRequestState() { var current = { id: "", signature: "" }; return { get: function (params) { var copy = new URLSearchParams(params.toString()); copy.delete("request_id"); copy.delete("cf-turnstile-response"); var signature = copy.toString(); if (!current.id || current.signature !== signature) current = { id: newRequestId(), signature: signature }; return current.id; }, reset: function () { current = { id: "", signature: "" }; } }; }
  function challengeSiteKey(root) { var node = (root || document).querySelector("[data-mrg-turnstile-sitekey]") || document.querySelector("meta[name='mister-ride-turnstile-site-key']"); return clean(node && (node.getAttribute("data-mrg-turnstile-sitekey") || node.getAttribute("content")), 200); }
  function loadChallengeScript() { if (window.turnstile && typeof window.turnstile.render === "function") return Promise.resolve(window.turnstile); if (challengeScriptPromise) return challengeScriptPromise; challengeScriptPromise = new Promise(function (resolve, reject) { var existing = document.querySelector("script[data-mrg-turnstile-script]"); function ready() { if (window.turnstile && typeof window.turnstile.render === "function") resolve(window.turnstile); else reject(new Error("challenge_unavailable")); } if (existing) { existing.addEventListener("load", ready, { once: true }); existing.addEventListener("error", reject, { once: true }); return; } var script = document.createElement("script"); script.async = true; script.defer = true; script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; script.dataset.mrgTurnstileScript = "true"; script.addEventListener("load", ready, { once: true }); script.addEventListener("error", reject, { once: true }); document.head.appendChild(script); }); return challengeScriptPromise; }
  function mountChallenge(root) { var host = root || document; var siteKey = challengeSiteKey(host); if (!siteKey) return Promise.resolve(null); var container = host.querySelector("[data-mrg-turnstile]"); if (!container) { container = document.createElement("div"); container.setAttribute("data-mrg-turnstile", ""); var submit = host.querySelector("button[type='submit'],input[type='submit'],[data-whatsapp-request]"); if (submit && submit.parentNode) submit.parentNode.insertBefore(container, submit); else host.appendChild(container); } if (container.dataset.mrgTurnstileWidgetId) return Promise.resolve(container.dataset.mrgTurnstileWidgetId); return loadChallengeScript().then(function (turnstile) { var widgetId = turnstile.render(container, { sitekey: siteKey, action: CHALLENGE_ACTION, theme: "auto" }); container.dataset.mrgTurnstileWidgetId = String(widgetId); return widgetId; }); }
  function mountAudienceMarket(root, language) { var form = root || document; var existing = form.querySelector("[name='audience_market_key']"); if (existing) return existing; var phone = form.querySelector("[name='phone']"); if (!phone) throw new Error("market_capture_phone_anchor_missing"); var anchor = phone.closest ? phone.closest(".mrg-field,.quote-field,.booking-field,.field,label") : phone.parentNode; anchor = anchor || phone.parentNode; var tag = anchor && anchor.tagName && String(anchor.tagName).toLowerCase() === "label" ? "label" : "div"; var wrapper = document.createElement(tag); wrapper.setAttribute("data-mrg-audience-market", ""); if (anchor && anchor.className) wrapper.className = anchor.className; var ru = language === "ru"; var ar = language === "ar"; var caption = document.createElement(tag === "label" ? "span" : "label"); caption.textContent = ru ? "Ваш регион *" : ar ? "منطقتك *" : "Your region *"; var select = document.createElement("select"); select.name = "audience_market_key"; select.required = true; var empty = document.createElement("option"); empty.value = ""; empty.disabled = true; empty.selected = true; empty.textContent = ru ? "Выберите регион" : ar ? "اختر المنطقة" : "Select your region"; select.appendChild(empty); AUDIENCE_MARKETS.forEach(function (row) { var option = document.createElement("option"); option.value = row[0]; option.textContent = ru ? row[2] : row[1]; select.appendChild(option); }); wrapper.appendChild(caption); wrapper.appendChild(select); if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrapper, anchor); else form.appendChild(wrapper); return select; }
  function appendChallengeToken(params, root) { var host = root || document; var input = host.querySelector("input[name='cf-turnstile-response']"); var token = clean(input && input.value, 2049); if (token) params.set("cf-turnstile-response", token); else params.delete("cf-turnstile-response"); return params; }
  function resetChallenge(root) { var host = root || document; var container = host.querySelector("[data-mrg-turnstile]"); var input = host.querySelector("input[name='cf-turnstile-response']"); if (input) input.value = ""; try { if (container && container.dataset.mrgTurnstileWidgetId && window.turnstile && typeof window.turnstile.reset === "function") window.turnstile.reset(container.dataset.mrgTurnstileWidgetId); } catch (error) {} }
  function safeTrack(name, payload, yandexOnly) { var data = Object.assign({}, payload || {}); if (!yandexOnly) { try { if (typeof window.gtag === "function") window.gtag("event", name, data); } catch (error) {} } try { if (typeof window.ym === "function") window.ym(111032054, "reachGoal", name, data); } catch (error) {} }
  function markFormStart(form, payload) { if (!form) return; mountChallenge(form).catch(function () {}); if (form.dataset.mrgFormStarted === "true") return; form.dataset.mrgFormStarted = "true"; safeTrack("form_start", Object.assign({}, payload || {}, attribution(), { lead_saved: false, request_id: null, duplicate: false }), true); }
  async function post(endpoint, params, requestId) { var payload = new URLSearchParams(params.toString()); appendAttribution(payload); payload.set("request_id", requestId); var response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: payload.toString() }); var result = await response.json().catch(function () { return {}; }); var valid = response.ok && result.ok === true && result.saved === true && result.skipped === false && typeof result.duplicate === "boolean" && result.request_id === requestId; if (!valid) { var error = new Error(clean(result.code, 80) || "lead_not_saved"); error.status = response.status; error.code = clean(result.code, 80) || "lead_not_saved"; if (error.code === "verification_failed") resetChallenge(document); throw error; } return result; }
  function complete(result, payload, navigate) { var data = Object.assign({}, payload || {}, attribution(), { lead_saved: true, request_id: result.request_id, duplicate: result.duplicate }); if (result.duplicate) safeTrack("lead_request_duplicate", data); else { if (window.MisterRideAdsMeasurement) window.MisterRideAdsMeasurement.savedLead(result); safeTrack("lead_request_saved", data); safeTrack("generate_lead", data); } safeTrack("lead_whatsapp_open", data); resetChallenge(document); try { navigate(); } catch (error) {} }
  function trackUnsaved(payload) { safeTrack("unsaved_whatsapp_click", Object.assign({}, payload || {}, attribution(), { lead_saved: false, request_id: null, duplicate: false })); }
  window.MisterRideLeadContract = { appendAttribution: appendAttribution, appendChallengeToken: appendChallengeToken, appendMeasurementContext: appendMeasurementContext, attributedWhatsAppUrl: attributedWhatsAppUrl, attribution: attribution, channelLabel: channelLabel, complete: complete, createRequestState: createRequestState, markFormStart: markFormStart, mountAudienceMarket: mountAudienceMarket, mountChallenge: mountChallenge, post: post, resetChallenge: resetChallenge, safeTrack: safeTrack, trackUnsaved: trackUnsaved, whatsAppAttributionLines: whatsAppAttributionLines };
})();

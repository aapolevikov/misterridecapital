(function () {
  "use strict";

  var WHATSAPP_NUMBER = "971568178590";
  var GA_MEASUREMENT_ID = "G-FKBG3R7M7Q";
  var GOOGLE_ADS_ID = "AW-18275277175";
  var GOOGLE_ADS_FORM_COMPLETED_SEND_TO = "AW-18275277175/EqIyCIKdztAcEPeyqopE";
  var leadContract = window.MisterRideLeadContract;

  function consentChoice() {
    try { return localStorage.getItem("mrg_consent"); }
    catch (error) { return null; }
  }

  function hasConsent() {
    return consentChoice() === "accepted";
  }

  function loadGoogleAnalytics() {
    if (!hasConsent() || window.mrgGoogleAnalyticsLoaded) return false;
    window.mrgGoogleAnalyticsLoaded = true;
    window["ga-disable-" + GA_MEASUREMENT_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID, { anonymize_ip: true });
    window.gtag("config", GOOGLE_ADS_ID);
    var script = document.createElement("script");
    script.id = "mrg-ga4";
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(script);
    return true;
  }

  function stopAnalytics() {
    window["ga-disable-" + GA_MEASUREMENT_ID] = true;
    try { if (typeof window.disableMisterRideMetrika === "function") window.disableMisterRideMetrika(); } catch (error) {}
  }

  function saveConsent(choice) {
    try { localStorage.setItem("mrg_consent", choice); } catch (error) {}
    if (choice === "accepted") {
      loadGoogleAnalytics();
      try { if (typeof window.loadMisterRideMetrika === "function") window.loadMisterRideMetrika(); } catch (error) {}
    } else {
      stopAnalytics();
    }
  }

  function showConsentBanner(force) {
    if (!force && consentChoice()) return;
    var existing = document.querySelector("[data-investment-consent]");
    if (existing) { existing.hidden = false; return; }

    var language = document.documentElement.lang === "ru" ? "ru" : "en";
    var copy = language === "ru" ? {
      title: "Настройки аналитики",
      text: "С вашего согласия Google Analytics и Яндекс Метрика помогают понять, какие страницы приводят запросы. Форма и WhatsApp работают и без аналитики.",
      accept: "Принять",
      decline: "Отклонить"
    } : {
      title: "Analytics settings",
      text: "With your consent, Google Analytics and Yandex Metrica help us understand which pages lead to information requests. The form and WhatsApp work without analytics.",
      accept: "Accept",
      decline: "Decline"
    };
    var banner = document.createElement("section");
    banner.className = "investment-consent";
    banner.setAttribute("data-investment-consent", "");
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", copy.title);
    banner.innerHTML = '<div><b>' + copy.title + '</b><p>' + copy.text + '</p></div><div class="investment-consent-actions"><button type="button" class="mrgc-ok">' + copy.accept + '</button><button type="button" class="mrgc-no">' + copy.decline + '</button></div>';
    document.body.appendChild(banner);
    banner.querySelector(".mrgc-ok").addEventListener("click", function () { saveConsent("accepted"); banner.hidden = true; });
    banner.querySelector(".mrgc-no").addEventListener("click", function () { saveConsent("declined"); banner.hidden = true; });
  }

  function addConsentSettingsButton() {
    var footer = document.querySelector(".footer-bottom");
    if (!footer || footer.querySelector("[data-consent-settings]")) return;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "consent-settings";
    button.setAttribute("data-consent-settings", "");
    button.textContent = document.documentElement.lang === "ru" ? "Настройки аналитики" : "Analytics settings";
    button.addEventListener("click", function () { showConsentBanner(true); });
    footer.appendChild(document.createTextNode(" · "));
    footer.appendChild(button);
  }

  function track(name, payload) {
    if (!hasConsent()) return;
    try { if (typeof window.gtag === "function") window.gtag("event", name, payload || {}); } catch (error) {}
    try { if (typeof window.ym === "function") window.ym(111032054, "reachGoal", name, payload || {}); } catch (error) {}
  }

  function trackGoogleAdsConversion(sendTo, transactionId, callback) {
    var completed = false;
    var fallbackTimer = null;
    function done() {
      if (completed) return;
      completed = true;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      if (typeof callback === "function") callback();
    }
    if (!hasConsent() || typeof window.gtag !== "function") {
      done();
      return false;
    }
    try {
      var eventData = {
        send_to: sendTo,
        value: 1.0,
        currency: "AED",
        transaction_id: transactionId
      };
      if (typeof callback === "function") {
        eventData.event_callback = done;
        eventData.event_timeout = 1000;
        fallbackTimer = window.setTimeout(done, 1200);
      }
      window.gtag("event", "conversion", eventData);
      return true;
    } catch (error) {
      done();
      return false;
    }
  }

  function numberValue(id) {
    var input = document.getElementById(id);
    if (!input || input.value === "") return null;
    var parsed = Number(String(input.value).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }

  function money(value) {
    if (!Number.isFinite(value)) return "—";
    return Math.round(value).toLocaleString("en-US") + " AED";
  }

  function calculate() {
    var cost = numberValue("assetCost");
    var revenue = numberValue("monthlyRevenue");
    var costs = numberValue("monthlyCosts");
    var reserve = numberValue("monthlyReserve");
    var months = numberValue("termMonths");
    var resale = numberValue("resaleValue");
    var ready = [cost, revenue, costs, reserve, months, resale].every(function (value) { return value !== null; });
    var ids = ["monthlyNet", "termCash", "termOutcome", "annualisedScenario"];
    if (!ready || cost <= 0 || months <= 0) {
      ids.forEach(function (id) { document.getElementById(id).textContent = "—"; });
      return;
    }
    var monthlyNet = revenue - costs - reserve;
    var termCash = monthlyNet * months;
    var outcome = termCash + resale - cost;
    var annualised = (outcome / cost) * (12 / months) * 100;
    document.getElementById("monthlyNet").textContent = money(monthlyNet);
    document.getElementById("termCash").textContent = money(termCash);
    document.getElementById("termOutcome").textContent = money(outcome);
    document.getElementById("annualisedScenario").textContent = Number.isFinite(annualised) ? annualised.toFixed(1) + "%" : "—";
  }

  ["assetCost", "monthlyRevenue", "monthlyCosts", "monthlyReserve", "termMonths", "resaleValue"].forEach(function (id) {
    var input = document.getElementById(id);
    if (input) input.addEventListener("input", calculate);
  });

  function comparisonScenario(prefix, months) {
    var initial = numberValue(prefix + "Initial");
    var income = numberValue(prefix + "Income");
    var costs = numberValue(prefix + "Costs");
    var exit = numberValue(prefix + "Exit");
    var oneTime = numberValue(prefix + "OneTime");
    var outcomeEl = document.getElementById(prefix + "Outcome");
    var annualisedEl = document.getElementById(prefix + "Annualised");
    var ready = [initial, income, costs, exit, oneTime, months].every(function (value) { return value !== null; });
    if (!outcomeEl || !annualisedEl || !ready || initial <= 0 || months <= 0) {
      if (outcomeEl) outcomeEl.textContent = "—";
      if (annualisedEl) annualisedEl.textContent = "—";
      return;
    }
    var outcome = (income - costs) * months + exit - initial - oneTime;
    var annualised = (outcome / initial) * (12 / months) * 100;
    outcomeEl.textContent = money(outcome);
    annualisedEl.textContent = Number.isFinite(annualised) ? annualised.toFixed(1) + "%" : "—";
  }

  var comparisonStarted = false;
  function calculateComparison() {
    var months = numberValue("compareMonths");
    comparisonScenario("fleet", months);
    comparisonScenario("property", months);
    if (!comparisonStarted) {
      comparisonStarted = true;
      track("investment_comparison_started", { event_category: "investment", event_label: document.documentElement.lang, source: "fleet_vs_real_estate" });
    }
  }

  ["compareMonths", "fleetInitial", "fleetIncome", "fleetCosts", "fleetExit", "fleetOneTime", "propertyInitial", "propertyIncome", "propertyCosts", "propertyExit", "propertyOneTime"].forEach(function (id) {
    var input = document.getElementById(id);
    if (input) input.addEventListener("input", calculateComparison);
  });

  function field(data, name) { return String(data.get(name) || "").trim(); }

  function makeFunnelReference() {
    var token = "";
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") token = window.crypto.randomUUID().replace(/-/g, "").slice(-10);
      else if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        var values = new Uint32Array(2);
        window.crypto.getRandomValues(values);
        token = values[0].toString(36) + values[1].toString(36);
      }
    } catch (error) {}
    if (!token) token = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return "MR-I-" + token.slice(-10).toUpperCase();
  }

  function buildWhatsApp(data, language, funnel) {
    var labels = language === "ru" ? {
      investment_role: "Роль", country: "Страна", objective: "Цель", structure_interest: "Что хочу изучить", budget_range: "Диапазон капитала", timeframe: "Срок решения", experience: "Опыт", name: "Имя", phone: "Телефон", email: "Email", questions: "Вопросы"
    } : {
      investment_role: "Role", country: "Country", objective: "Objective", structure_interest: "Area to review", budget_range: "Capital range", timeframe: "Decision timeframe", experience: "Experience", name: "Name", phone: "Phone", email: "Email", questions: "Questions"
    };
    var lines = [language === "ru" ? "Здравствуйте! Хочу получить информацию о модели автопарка Mister Ride." : "Hello! I would like information about the Mister Ride fleet model."];
    if (funnel && funnel.reference) lines.push((language === "ru" ? "Номер запроса: " : "Request reference: ") + funnel.reference);
    Object.keys(labels).forEach(function (key) { var value = field(data, key); if (value) lines.push(labels[key] + ": " + value); });
    leadContract.whatsAppAttributionLines(null, funnel && funnel.campaign, language).forEach(function (line) { lines.push(line); });
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  function inferAudienceMarket(country) {
    var token = String(country || "").trim().toLowerCase();
    if (!token) return "other_global";
    if (/uae|united arab emirates|emirates|dubai|abu dhabi|оаэ|дубай|эмират/.test(token)) return "ae_local";
    if (/saudi|qatar|kuwait|bahrain|oman|gcc|сауд|катар|кувейт|бахрейн|оман/.test(token)) return "gcc";
    if (/russia|russian|kazakh|uzbek|belarus|armenia|azerbaijan|georgia|kyrgyz|tajik|moldova|росси|казах|узбек|беларус|армен|азербайдж|грузи|кыргыз|таджик|молдов/.test(token)) return "cis_russian_speaking";
    if (/united kingdom|uk|britain|england|europe|germany|france|italy|spain|netherlands|switzerland|великобритан|европ|герман|франц|итал|испан|нидерланд|швейцар/.test(token)) return "uk_europe";
    if (/india|pakistan|bangladesh|sri lanka|nepal|индия|пакистан|бангладеш|шри-ланк|непал/.test(token)) return "south_asia";
    if (/united states|usa|canada|america|сша|канада|америк/.test(token)) return "north_america";
    return "other_global";
  }

  function configureProgressiveInvestmentForm(form) {
    var language = form.dataset.lang === "ru" ? "ru" : "en";
    var grid = form.querySelector(".field-grid");
    if (!grid || form.dataset.progressiveReady === "true") return null;
    form.dataset.progressiveReady = "true";

    var copy = language === "ru" ? {
      stepOne: "4 обязательных поля",
      stepTwo: "Дополнительные детали — по желанию",
      qualification: "Добавить необязательные детали",
      submit: "Открыть WhatsApp с заявкой →"
    } : {
      stepOne: "4 required fields",
      stepTwo: "Optional context if useful",
      qualification: "Add optional details",
      submit: "Open WhatsApp with request →"
    };

    var intro = form.querySelector(".form-intro");
    if (intro) intro.textContent = language === "ru"
      ? "Первый шаг — только четыре поля. Банковские реквизиты, документы и конфиденциальные финансовые данные не отправляйте."
      : "The first step has four fields only. Do not submit bank details, IDs or confidential financial documents.";

    var step = document.createElement("div");
    step.className = "form-step";
    step.innerHTML = "<span>" + copy.stepOne + "</span><span>" + copy.stepTwo + "</span>";
    if (intro) intro.insertAdjacentElement("afterend", step);

    function fieldNode(name) {
      var input = form.querySelector('[name="' + name + '"]');
      return input ? input.closest(".field") : null;
    }

    var firstStep = ["name", "phone", "country", "objective"].map(fieldNode).filter(Boolean);

    var qualification = document.createElement("details");
    qualification.className = "qualification-panel";
    var qualificationIntro = document.createElement("summary");
    qualificationIntro.className = "qualification-intro";
    qualificationIntro.textContent = copy.qualification;
    qualification.appendChild(qualificationIntro);
    ["investment_role", "structure_interest", "budget_range", "timeframe", "experience", "email", "questions"].forEach(function (name) {
      var input = form.querySelector('[name="' + name + '"]');
      var node = input ? input.closest(".field") : null;
      if (!input || !node) return;
      input.required = false;
      var label = node.querySelector("label");
      if (label) label.textContent = label.textContent.replace(/\s*\*\s*$/, "");
      qualification.appendChild(node);
    });

    var consentInput = form.querySelector('[name="risk_acknowledgement"]');
    var consentField = consentInput ? consentInput.closest(".field") : null;
    if (consentField) grid.insertBefore(qualification, consentField);
    else grid.appendChild(qualification);
    grid.prepend.apply(grid, firstStep);

    var legal = document.createElement("p");
    legal.className = "form-legal-links";
    legal.innerHTML = language === "ru"
      ? 'Отправляя форму, вы соглашаетесь с обработкой запроса по <a href="/privacy.html">Политике конфиденциальности</a> и принимаете <a href="/terms.html">Условия использования сайта</a>.'
      : 'By submitting, you agree to request processing under the <a href="/privacy.html">Privacy Policy</a> and accept the website <a href="/terms.html">Terms</a>.';
    if (consentField) consentField.appendChild(legal);

    var submit = form.querySelector('button[type="submit"]');
    if (submit) submit.textContent = copy.submit;

    document.querySelectorAll("[data-investment-intent]").forEach(function (link) {
      link.addEventListener("click", function () {
        var objective = form.querySelector('[name="objective"]');
        if (!objective) return;
        var wanted = link.dataset.investmentIntent === "vehicle"
          ? (language === "ru" ? "Изучить возможную модель одного автомобиля" : "Review a possible vehicle-level arrangement")
          : (language === "ru" ? "Изучить возможное участие в операционной компании" : "Explore possible participation in the operating company");
        objective.value = wanted;
        track("investment_intent_selected", { event_category: "investment", event_label: link.dataset.investmentIntent, language: language });
      });
    });

    return qualification;
  }

  var attributionKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid", "msclkid", "yclid"];
  var currentQuery = new URLSearchParams(location.search);

  function externalReferrerHost() {
    if (!document.referrer) return "";
    try {
      var referrerUrl = new URL(document.referrer);
      return referrerUrl.origin === location.origin ? "" : referrerUrl.hostname.toLowerCase();
    } catch (referrerError) { return ""; }
  }

  var firstTouch = leadContract.attribution();
  var firstLandingPage = firstTouch.first_landing_page;
  var firstReferrerHost = firstTouch.first_referrer_host;

  function acquisitionChannel(attribution) {
    var host = String(attribution.first_referrer_host || externalReferrerHost() || "").toLowerCase();
    var medium = String(attribution.utm_medium || "").toLowerCase();
    var source = String(attribution.utm_source || "").toLowerCase();
    if (attribution.gclid) return "paid_search";
    if (attribution.fbclid) return "paid_social";
    if (/chatgpt|openai|perplexity|gemini|copilot|claude|you\.com/.test(host + " " + source) || /^(ai|ai_referral|llm)$/.test(medium)) return "ai_referral";
    if (/google|yandex|bing|duckduckgo/.test(host + " " + source) || medium === "organic") return "organic_search";
    if (/cpc|ppc|paidsearch|paid_search/.test(medium)) return "paid_search";
    if (/social|facebook|instagram|linkedin|tiktok/.test(host + " " + source + " " + medium)) return "social_or_paid_social";
    return host ? "referral" : "direct";
  }

  var landingChannel = acquisitionChannel(firstTouch);

  document.querySelectorAll('a[href^="/investors"]').forEach(function (link) {
    if (location.pathname === "/investors.html" || location.pathname === "/investors.ru.html" || location.pathname === "/investors" || location.pathname === "/investors.ru") return;
    var target = new URL(link.getAttribute("href"), location.origin);
    if (!target.searchParams.get("source_page")) target.searchParams.set("source_page", location.pathname);
    if (!target.searchParams.get("first_landing_page")) target.searchParams.set("first_landing_page", firstLandingPage);
    if (firstReferrerHost && !target.searchParams.get("first_referrer_host")) target.searchParams.set("first_referrer_host", firstReferrerHost);
    attributionKeys.forEach(function (key) {
      var value = firstTouch[key];
      if (value && !target.searchParams.get(key)) target.searchParams.set(key, value);
    });
    link.href = target.pathname + target.search + target.hash;
  });

  function enhanceFleetGallery() {
    var gallery = document.querySelector(".gallery");
    if (!gallery) return;

    var language = document.documentElement.lang === "ru" ? "ru" : "en";
    var copy = language === "ru" ? {
      aria: "Интерактивный обзор классов автомобилей",
      eyebrow: "Интерактивный обзор",
      hint: "Ведите мышью по фото или перетаскивайте пальцем",
      previous: "Предыдущий ракурс",
      next: "Следующий ракурс",
      views: "ракурсов",
      selector: "Выберите автомобиль",
      request: "Получить расчёт по автомобилю →",
      requestPrefix: "Получить расчёт по",
      offerBadge: "Параметры для проверки",
      targetRange: "По документам",
      targetLabel: "сценарий, не прогноз",
      entryLabel: "Конструкция и капитал",
      entryAmount: "Подтверждаются отдельно",
      vehicleAmountLabel: "Данные по автомобилю",
      vehicleLevel: "Модель отдельного автомобиля · условия фиксируются в письменном договоре",
      offerNote: "* Этот обзор не устанавливает доходность, сумму участия или стоимость автомобиля. Любые цифры требуют актуальных документов, проверки расходов, загрузки и отдельного письменного договора.",
      currentQuote: "Нужны актуальные данные",
      note: "Изображения иллюстрируют класс автомобиля и не подтверждают наличие, собственность или доходность.",
      viewLabel: "Ракурс"
    } : {
      aria: "Interactive vehicle class viewer",
      eyebrow: "Interactive vehicle review",
      hint: "Move across the image or drag on touch",
      previous: "Previous view",
      next: "Next view",
      views: "views",
      selector: "Select a vehicle",
      request: "Get a vehicle calculation →",
      requestPrefix: "Get a calculation for",
      offerBadge: "Review inputs",
      targetRange: "Evidence-led",
      targetLabel: "scenario, not a forecast",
      entryLabel: "Structure and capital",
      entryAmount: "Confirmed separately",
      vehicleAmountLabel: "Selected vehicle inputs",
      vehicleLevel: "Vehicle-level model · terms are set out in a separate written agreement",
      offerNote: "* This viewer does not state a target return, participation amount or vehicle value. Any figures require current documents, verified costs, utilisation evidence and a separate written agreement.",
      currentQuote: "Current evidence required",
      note: "Images illustrate a vehicle class and do not prove availability, ownership or financial performance.",
      viewLabel: "View"
    };

    var vehicles = [
      {
        name: "Mercedes-Benz S-Class",
        type: language === "ru" ? "Представительский седан" : "Executive sedan",
        description: language === "ru" ? "Три внешних ракурса и два вида салона для первичного визуального знакомства." : "Three exterior angles and two cabin views for an initial visual review.",
        capital: null,
        thumb: "/img/cars/mercedes-s-class-1.jpg",
        views: [
          ["/img/cars/mercedes-s-class-1.jpg", language === "ru" ? "Спереди" : "Front three-quarter"],
          ["/img/cars/mercedes-s-class-2.jpg", language === "ru" ? "Профиль" : "Side profile"],
          ["/img/cars/mercedes-s-class-3.jpg", language === "ru" ? "Сзади" : "Rear three-quarter"],
          ["/img/cars/mercedes-s-class-int-1.jpg", language === "ru" ? "Передняя часть салона" : "Front cabin"],
          ["/img/cars/mercedes-s-class-int-2.jpg", language === "ru" ? "Пассажирский салон" : "Passenger cabin"]
        ]
      },
      {
        name: "BMW 7 Series",
        type: language === "ru" ? "Представительский седан" : "Executive sedan",
        description: language === "ru" ? "Новый класс в подборке: внешний вид, набор ракурсов и пассажирский салон." : "New to the selection: exterior, angle set and passenger-cabin views.",
        capital: null,
        thumb: "/img/cars/bmw-7-1.jpg",
        views: [
          ["/img/cars/bmw-7-1.jpg", language === "ru" ? "Внешний вид" : "Exterior"],
          ["/img/cars/bmw-7-collage-1.jpg", language === "ru" ? "Набор ракурсов" : "Angle set"],
          ["/img/cars/bmw-7-int-1.jpg", language === "ru" ? "Салон" : "Cabin"]
        ]
      },
      {
        name: "Cadillac Escalade",
        type: language === "ru" ? "Премиальный SUV" : "Premium SUV",
        description: language === "ru" ? "Большой пассажирский автомобиль; экономика и загрузка оцениваются отдельно от седанов." : "A large passenger vehicle whose utilisation and economics should be modelled separately from sedans.",
        capital: null,
        thumb: "/img/cars/cadillac-escalade-1.jpg",
        views: [
          ["/img/cars/cadillac-escalade-1.jpg", language === "ru" ? "Внешний вид" : "Exterior"],
          ["/img/cars/cadillac-escalade-collage-1.jpg", language === "ru" ? "Обзор автомобиля" : "Vehicle overview"]
        ]
      },
      {
        name: "Mercedes-Benz Vito",
        type: language === "ru" ? "Пассажирский минивэн" : "Passenger van",
        description: language === "ru" ? "Несколько внешних ракурсов и салон для сравнения с представительскими седанами." : "Multiple exterior angles and a cabin view for comparison with executive sedans.",
        capital: null,
        thumb: "/img/cars/mercedes-vito-1.jpg",
        views: [
          ["/img/cars/mercedes-vito-1.jpg", language === "ru" ? "Спереди" : "Front three-quarter"],
          ["/img/cars/mercedes-vito-2.jpg", language === "ru" ? "Профиль" : "Side profile"],
          ["/img/cars/mercedes-vito-3.jpg", language === "ru" ? "Сзади" : "Rear three-quarter"],
          ["/img/cars/mercedes-vito-int-1.jpg", language === "ru" ? "Салон" : "Cabin"]
        ]
      },
      {
        name: "Mercedes-Benz EQE",
        type: language === "ru" ? "Электрический седан" : "Electric sedan",
        description: language === "ru" ? "Электрический класс: при расчёте отдельно учитываются зарядка, простой и амортизация." : "Electric class: charging, downtime and depreciation require separate assumptions.",
        capital: null,
        thumb: "/img/cars/mercedes-eqe-1.jpg",
        views: [
          ["/img/cars/mercedes-eqe-1.jpg", language === "ru" ? "Внешний вид" : "Exterior"],
          ["/img/cars/mercedes-eqe-2.jpg", language === "ru" ? "Другой ракурс" : "Alternate angle"],
          ["/img/cars/mercedes-eqe-collage-1.jpg", language === "ru" ? "Обзор автомобиля" : "Vehicle overview"],
          ["/img/cars/mercedes-eqe-int-1.jpg", language === "ru" ? "Салон" : "Cabin"]
        ]
      },
      {
        name: "GMC Yukon",
        type: language === "ru" ? "Большой SUV" : "Large SUV",
        description: language === "ru" ? "Три внешних ракурса и интерьер; разрешения и фактический спрос требуют проверки." : "Three exterior angles and an interior view; permits and actual demand require verification.",
        capital: null,
        thumb: "/img/cars/gmc-yukon-1.jpg",
        views: [
          ["/img/cars/gmc-yukon-1.jpg", language === "ru" ? "Спереди" : "Front three-quarter"],
          ["/img/cars/gmc-yukon-2.jpg", language === "ru" ? "Профиль" : "Side profile"],
          ["/img/cars/gmc-yukon-3.jpg", language === "ru" ? "Сзади" : "Rear three-quarter"],
          ["/img/cars/gmc-yukon-int-1.jpg", language === "ru" ? "Салон" : "Cabin"]
        ]
      }
    ];

    gallery.classList.add("fleet-explorer");
    gallery.setAttribute("aria-label", copy.aria);
    gallery.innerHTML = '<div class="fleet-shell">' +
      '<div class="fleet-main">' +
        '<div class="fleet-stage" tabindex="0" role="group" aria-label="' + copy.aria + '">' +
          '<img class="fleet-stage-image" src="" alt="" width="1200" height="670" draggable="false">' +
          '<div class="fleet-stage-top"><span class="fleet-live-dot" aria-hidden="true"></span><span>' + copy.eyebrow + '</span></div>' +
          '<div class="fleet-stage-bottom"><span class="fleet-view-name"></span><span class="fleet-hint">↔ ' + copy.hint + '</span></div>' +
          '<button class="fleet-arrow fleet-arrow-prev" type="button" aria-label="' + copy.previous + '">←</button>' +
          '<button class="fleet-arrow fleet-arrow-next" type="button" aria-label="' + copy.next + '">→</button>' +
        '</div>' +
        '<aside class="fleet-copy">' +
          '<span class="card-kicker fleet-type"></span>' +
          '<h3 class="fleet-title"></h3>' +
          '<p class="fleet-description"></p>' +
          '<div class="fleet-offer">' +
            '<div class="fleet-offer-head"><span>' + copy.offerBadge + '</span><b>' + copy.targetRange + '<small>' + copy.targetLabel + '</small></b></div>' +
            '<div class="fleet-offer-grid">' +
              '<div><span>' + copy.entryLabel + '</span><b>' + copy.entryAmount + '</b></div>' +
              '<div><span>' + copy.vehicleAmountLabel + '</span><b class="fleet-capital"></b></div>' +
            '</div>' +
            '<p class="fleet-offer-structure">' + copy.vehicleLevel + '</p>' +
          '</div>' +
          '<div class="fleet-view-tabs" role="tablist" aria-label="' + copy.aria + '"></div>' +
          '<div class="fleet-count"></div>' +
          '<a class="btn btn-primary fleet-request" href="#request">' + copy.request + '</a>' +
          '<p class="fleet-offer-note">' + copy.offerNote + '</p>' +
          '<p class="fleet-note">' + copy.note + '</p>' +
        '</aside>' +
      '</div>' +
      '<div class="fleet-selector-label">' + copy.selector + '</div>' +
      '<div class="fleet-vehicle-list" role="tablist"></div>' +
      '<span class="sr-only fleet-status" aria-live="polite"></span>' +
    '</div>';

    var stage = gallery.querySelector(".fleet-stage");
    var image = gallery.querySelector(".fleet-stage-image");
    var title = gallery.querySelector(".fleet-title");
    var type = gallery.querySelector(".fleet-type");
    var description = gallery.querySelector(".fleet-description");
    var capital = gallery.querySelector(".fleet-capital");
    var viewName = gallery.querySelector(".fleet-view-name");
    var viewTabs = gallery.querySelector(".fleet-view-tabs");
    var count = gallery.querySelector(".fleet-count");
    var vehicleList = gallery.querySelector(".fleet-vehicle-list");
    var requestLink = gallery.querySelector(".fleet-request");
    var status = gallery.querySelector(".fleet-status");
    var vehicleIndex = 0;
    var viewIndex = 0;
    var dragging = false;
    var dragStart = 0;
    var dragView = 0;

    vehicles.forEach(function (vehicle, index) {
      var button = document.createElement("button");
      button.className = "fleet-vehicle";
      button.type = "button";
      button.setAttribute("role", "tab");
      button.dataset.vehicleIndex = String(index);
      button.innerHTML = '<img src="' + vehicle.thumb + '" alt="" width="180" height="110" loading="lazy"><span><b>' + vehicle.name + '</b><small>' + vehicle.type + '</small></span>';
      button.addEventListener("click", function () { renderVehicle(index, true); });
      vehicleList.appendChild(button);
    });

    function renderView(nextIndex, announce) {
      var vehicle = vehicles[vehicleIndex];
      var total = vehicle.views.length;
      viewIndex = (nextIndex + total) % total;
      var view = vehicle.views[viewIndex];
      image.classList.add("is-changing");
      image.src = view[0];
      image.alt = vehicle.name + " — " + view[1];
      viewName.textContent = view[1];
      image.onload = function () { image.classList.remove("is-changing"); };
      Array.prototype.forEach.call(viewTabs.children, function (button, index) {
        var active = index === viewIndex;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (announce) status.textContent = vehicle.name + ": " + copy.viewLabel + " " + (viewIndex + 1) + " — " + view[1];
    }

    function renderVehicle(nextIndex, announce) {
      vehicleIndex = nextIndex;
      viewIndex = 0;
      var vehicle = vehicles[vehicleIndex];
      title.textContent = vehicle.name;
      type.textContent = vehicle.type;
      description.textContent = vehicle.description;
      capital.textContent = vehicle.capital || copy.currentQuote;
      requestLink.textContent = copy.requestPrefix + " " + vehicle.name + " →";
      count.textContent = vehicle.views.length + " " + copy.views;
      viewTabs.innerHTML = "";
      vehicle.views.forEach(function (view, index) {
        var button = document.createElement("button");
        button.className = "fleet-view-tab";
        button.type = "button";
        button.setAttribute("role", "tab");
        button.textContent = view[1];
        button.addEventListener("click", function () { renderView(index, true); });
        viewTabs.appendChild(button);
      });
      Array.prototype.forEach.call(vehicleList.children, function (button, index) {
        var active = index === vehicleIndex;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
      });
      renderView(0, false);
      if (announce) {
        status.textContent = vehicle.name + ", " + vehicle.views.length + " " + copy.views;
        track("investment_vehicle_viewed", { event_category: "investment", event_label: vehicle.name, language: language });
      }
    }

    function moveView(direction) { renderView(viewIndex + direction, true); }
    gallery.querySelector(".fleet-arrow-prev").addEventListener("click", function () { moveView(-1); });
    gallery.querySelector(".fleet-arrow-next").addEventListener("click", function () { moveView(1); });
    requestLink.addEventListener("click", function () {
      var vehicle = vehicles[vehicleIndex];
      var investorForm = document.querySelector("[data-investment-form]");
      if (investorForm) {
        var structure = investorForm.querySelector('[name="structure_interest"]');
        var questions = investorForm.querySelector('[name="questions"]');
        var structureValue = language === "ru" ? "Экономика отдельного автомобиля" : "Vehicle-level economics";
        if (structure) structure.value = structureValue;
        if (questions && !String(questions.value || "").trim()) {
          questions.value = language === "ru"
            ? "Интересует расчёт и условия по автомобилю " + vehicle.name + "."
            : "I would like the calculation and terms for " + vehicle.name + ".";
        }
      }
      track("investment_vehicle_offer_clicked", { event_category: "investment", event_label: vehicle.name, language: language });
    });

    stage.addEventListener("pointerdown", function (event) {
      if (event.target.closest && event.target.closest(".fleet-arrow")) return;
      dragging = true;
      dragStart = event.clientX;
      dragView = viewIndex;
      stage.classList.add("is-dragging");
      if (stage.setPointerCapture) stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener("pointermove", function (event) {
      if (event.target.closest && event.target.closest(".fleet-arrow")) return;
      var total = vehicles[vehicleIndex].views.length;
      if (!dragging && event.pointerType === "mouse" && event.buttons === 0) {
        var rect = stage.getBoundingClientRect();
        var hoverIndex = Math.min(total - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * total)));
        if (hoverIndex !== viewIndex) renderView(hoverIndex, false);
        return;
      }
      if (!dragging) return;
      var steps = Math.round((dragStart - event.clientX) / 68);
      var nextIndex = dragView + steps;
      if (((nextIndex % total) + total) % total !== viewIndex) renderView(nextIndex, false);
    });
    function finishDrag() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
      status.textContent = vehicles[vehicleIndex].name + ": " + viewName.textContent;
    }
    stage.addEventListener("pointerup", finishDrag);
    stage.addEventListener("pointercancel", finishDrag);
    stage.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") { event.preventDefault(); moveView(-1); }
      if (event.key === "ArrowRight") { event.preventDefault(); moveView(1); }
    });

    renderVehicle(0, false);
  }

  enhanceFleetGallery();

  function compactInvestorRisks() {
    var investorForm = document.querySelector("[data-investment-form]");
    var riskGrid = document.querySelector(".risk-grid");
    var legal = document.querySelector(".legal");
    if (!investorForm || !riskGrid || !legal) return;

    var language = investorForm.dataset.lang === "ru" ? "ru" : "en";
    var riskSection = riskGrid.closest(".section");
    var riskHead = riskSection ? riskSection.querySelector(".section-head") : null;
    var legalSection = legal.closest(".section");
    var legalWrap = legalSection ? legalSection.querySelector(".wrap") : null;
    if (!riskSection || !riskHead || !legalSection || !legalWrap) return;

    var disclosure = document.createElement("details");
    disclosure.className = "risk-disclosure";
    disclosure.id = "important-information";

    var summary = document.createElement("summary");
    summary.innerHTML = language === "ru"
      ? "<span><b>Важная информация</b><small>Общие условия и существенные риски</small></span><i aria-hidden=\"true\">+</i>"
      : "<span><b>Important information</b><small>General terms and material risks</small></span><i aria-hidden=\"true\">+</i>";

    var body = document.createElement("div");
    body.className = "risk-disclosure-body";
    riskHead.classList.add("risk-disclosure-head");
    body.appendChild(legal);
    body.appendChild(riskHead);
    body.appendChild(riskGrid);
    disclosure.appendChild(summary);
    disclosure.appendChild(body);
    legalWrap.appendChild(disclosure);
    legalSection.classList.add("legal-section");

    var heroNotice = document.querySelector(".hero-note");
    if (heroNotice) heroNotice.remove();
    riskSection.remove();

    var acknowledgement = investorForm.querySelector('[name="risk_acknowledgement"] + span');
    if (acknowledgement) {
      acknowledgement.textContent = language === "ru"
        ? "Я ознакомился(ась) с важной информацией ниже и понимаю, что этот запрос не является офертой или гарантией. *"
        : "I have read the important information below and understand that this request is not an offer or guarantee. *";
    }
  }

  compactInvestorRisks();

  var form = document.querySelector("[data-investment-form]");
  if (form) {
    var started = false;
    configureProgressiveInvestmentForm(form);
    var sourcePage = currentQuery.get("source_page") || "";
    if (!sourcePage && document.referrer) {
      try {
        var referrerUrl = new URL(document.referrer);
        if (referrerUrl.origin === location.origin && referrerUrl.pathname !== location.pathname) sourcePage = referrerUrl.pathname;
      } catch (referrerError) {}
    }
    form.addEventListener("focusin", function () {
      if (started) return;
      started = true;
      track("investment_form_started", { event_category: "investment", event_label: form.dataset.service, source: sourcePage || "investor_page" });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var language = form.dataset.lang === "ru" ? "ru" : "en";
      var error = form.querySelector(".form-error");
      var success = form.querySelector(".form-success");
      var submit = form.querySelector('button[type="submit"]');
      var invalid = Array.prototype.slice.call(form.querySelectorAll("[required]")).find(function (input) {
        return input.type === "checkbox" ? !input.checked : !String(input.value || "").trim();
      });
      if (invalid) {
        error.textContent = language === "ru" ? "Заполните обязательные поля и подтвердите ознакомление с рисками." : "Complete the required fields and confirm the risk acknowledgement.";
        invalid.focus();
        return;
      }
      error.textContent = "";
      success.style.display = "none";
      submit.disabled = true;

      var data = new FormData(form);
      var funnelReference = makeFunnelReference();
      var analytics = {
        event_category: "investment",
        event_label: form.dataset.service,
        service: form.dataset.service,
        source: sourcePage || "investor_page",
        source_page: sourcePage || location.pathname,
        audience_market_key: inferAudienceMarket(field(data, "country")),
        audience_market_status: "inferred_from_country",
        acquisition_channel: landingChannel,
        funnel_reference: funnelReference,
        first_landing_page: firstLandingPage,
        first_referrer_host: firstReferrerHost,
        destination: "whatsapp"
      };
      success.textContent = language === "ru"
        ? "Открываем WhatsApp. Отправьте сообщение с номером " + funnelReference + ", чтобы команда получила заявку."
        : "Opening WhatsApp. Send the message with reference " + funnelReference + " so the team receives your request.";
      success.style.display = "block";
      track("investment_whatsapp_request", analytics);
      form.reset();
      var openWhatsApp = function () {
        submit.disabled = false;
        window.location.assign(buildWhatsApp(data, language, { reference: funnelReference, campaign: form.dataset.service }));
      };
      trackGoogleAdsConversion(GOOGLE_ADS_FORM_COMPLETED_SEND_TO, funnelReference, openWhatsApp);
    });
  }

  document.querySelectorAll('a[href*="wa.me/971568178590"]').forEach(function (link) {
    link.addEventListener("click", function () {
      link.href = leadContract.attributedWhatsAppUrl(link.href, document.documentElement.lang === "ru" ? "investment_interest_ru" : "investment_interest_en", document.documentElement.lang);
      leadContract.trackUnsaved({ event_category: "investment", event_label: document.documentElement.lang, source: "investor_page" });
    });
  });

  document.querySelectorAll("[data-investment-cta]").forEach(function (link) {
    link.addEventListener("click", function () {
      track("investment_cta_click", {
        event_category: "investment",
        event_label: link.dataset.investmentCta,
        language: document.documentElement.lang,
      });
    });
  });

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
  loadGoogleAnalytics();
  if (landingChannel === "organic_search" || landingChannel === "ai_referral") {
    track("investment_attributed_landing", {
      event_category: "investment",
      acquisition_channel: landingChannel,
      first_landing_page: firstLandingPage,
      first_referrer_host: firstReferrerHost
    });
  }
  showConsentBanner(false);
  addConsentSettingsButton();
})();

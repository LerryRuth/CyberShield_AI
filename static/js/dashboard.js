(function () {
  var htmlEl = document.documentElement;
  var mainHeadingEl = document.getElementById('main-heading');
  var quickSuggestionsEl = document.getElementById('quick-suggestions');

  var textInput = document.getElementById('prompt-text-input');
  var fileInput = document.getElementById('input-screenshot-file');
  var attachedBar = document.getElementById('attached-image-bar');
  var attachedThumb = document.getElementById('attached-thumb');
  var attachedName = document.getElementById('attached-filename');
  var attachedOcrHint = document.getElementById('attached-ocr-hint');
  var btnRemove = document.getElementById('btn-remove-attachment');
  var btnSubmit = document.getElementById('btn-submit-scan');
  var btnNewScan = document.getElementById('btn-new-scan');
  var sampleThreatBtn = document.getElementById('sample-threat-btn');
  var sampleSafeBtn = document.getElementById('sample-safe-btn');

  var pillTextMode = document.getElementById('pill-text-mode');
  var pillOcrLabel = document.getElementById('pill-ocr-label');
  var pillOcrContainer = pillOcrLabel ? pillOcrLabel.closest('label') : null;

  var railHistoryBtn = document.getElementById('rail-history-btn');
  var btnCloseHistory = document.getElementById('btn-close-history');
  var btnClearHistory = document.getElementById('btn-clear-history');
  var historyPanel = document.getElementById('history-panel');
  var historyList = document.getElementById('history-list');
  var historyCountLabel = document.getElementById('history-count-label');
  var railHistoryDots = document.getElementById('rail-history-dots');

  var analyzingCard = document.getElementById('analyzing-card');
  var analyzingStatusText = document.getElementById('analyzing-status-text');
  var resultCard = document.getElementById('result-card');

  var settingsBtn = document.getElementById('rail-settings-btn');
  var accountBtn = document.getElementById('rail-account-btn');
  var settingsPopover = document.getElementById('rail-settings-popover');
  var accountPopover = document.getElementById('rail-account-popover');
  var closeSettingsBtn = document.getElementById('btn-close-settings');
  var closeAccountBtn = document.getElementById('btn-close-account');
  var toggleLoginBtn = document.getElementById('btn-toggle-login');
  var accountStatusLabel = document.getElementById('account-status-label');
  var accountSubtitle = document.getElementById('account-subtitle');
  var railAccountInitial = document.getElementById('rail-account-initial');

  var btnModeLight = document.getElementById('btn-mode-light');
  var btnModeDark = document.getElementById('btn-mode-dark');
  var btnLangEn = document.getElementById('btn-lang-en');
  var btnLangMy = document.getElementById('btn-lang-my');

  var hasImage = false;
  var isLoggedIn = false;
  var currentUser = null;
  var currentLang = 'en'; // UI language only
  var scanHistory = [];
  var threadItems = [];
  var lastOutcome = null;
  var isScanning = false;
  var threadContainer = null;

  var pdfModalBackdrop = null;
  var pdfModalPlatformInput = null;
  var pdfModalTimeInput = null;
  var pdfModalSuspectInput = null;
  var pendingPdfExport = null;

  var i18n = {
    en: {
      mainHeading: 'What would you like to check?',
      placeholder: 'Paste suspicious text or upload a screenshot...',
      legalSupport: 'Legal Support',
      newBtn: 'New',
      pillText: 'Text Check',
      pillOcr: 'Screenshot OCR',
      quickOcr: 'Upload a screenshot image for OCR threat detection',
      quickThreat: 'Check a threatening DM or abusive comment',
      quickSafe: 'Verify if a social media post is safe',
      historyHeading: 'Recent Activity',
      clearAll: 'Clear All',
      deleteItem: 'Delete item',
      historyEmpty: 'No checks yet. Enter text or upload a screenshot to analyze.',
      savedChecksSuffix: ' saved checks',
      savedCheckSingle: '1 saved check',
      settingsTitle: 'Settings',
      themeLabel: 'Appearance',
      langLabel: 'Language',
      ocrReady: 'OCR text extraction ready',
      analyzingText: 'Running AI threat classification...',
      analyzingOcr: 'Running OCR extraction & AI threat classification...',
      guestUser: 'Guest User',
      signedInUser: 'Signed In (User)',
      signInHint: 'Sign in to sync scan history',
      signInBtn: 'Sign In',
      signOutBtn: 'Sign Out',
      loginRequiredMsg: 'Please sign in first to run a scan and save history.',
      editBtn: 'Edit',
      cancelBtn: 'Cancel',
      pdfEnBtn: 'PDF (EN)',
      pdfMyBtn: 'PDF (မြန်မာ)',
      pdfModalTitleEn: 'Optional Incident Details for PDF',
      pdfModalTitleMy: 'PDF အစီရင်ခံစာအတွက် ဖြည့်စွက်အချက်အလက် (ချန်လှပ်နိုင်သည်)',
      pdfPlatformPhEn: 'Platform / Source (e.g. Facebook, Telegram)',
      pdfPlatformPhMy: 'Platform / ရင်းမြစ် (ဥပမာ - Facebook, Telegram)',
      pdfTimePhEn: 'Incident Time (e.g. 2026-12-10 20:30)',
      pdfTimePhMy: 'ဖြစ်ပွားချိန် (ဥပမာ - 2026-12-10 20:30)',
      pdfSuspectPhEn: 'Suspect Account / Link / Phone',
      pdfSuspectPhMy: 'သံသယဖြစ်ဖွယ် အကောင့် / လင့်ခ် / ဖုန်းနံပါတ်',
      pdfConfirmEn: 'Download PDF',
      pdfConfirmMy: 'PDF ထုတ်ယူမည်',
      pdfCloseEn: 'Close',
      pdfCloseMy: 'ပိတ်မည်'
    },
    my: {
      mainHeading: 'ဘာကို စစ်ဆေးချင်ပါသလဲ?',
      placeholder: 'သံသယဖြစ်ဖွယ် စာသားထည့်ပါ သို့မဟုတ် screenshot တင်ပါ...',
      legalSupport: 'ဥပဒေအကူအညီ',
      newBtn: 'အသစ်',
      pillText: 'စာသားစစ်ဆေးရန်',
      pillOcr: 'Screenshot OCR',
      quickOcr: 'OCR ဖြင့် ခြိမ်းခြောက်မှုစစ်ဆေးရန် screenshot ပုံတင်ပါ',
      quickThreat: 'ခြိမ်းခြောက်သော DM သို့မဟုတ် စော်ကားမှတ်ချက်ကို စစ်ဆေးပါ',
      quickSafe: 'လူမှုကွန်ရက်ပို့စ် ဘေးကင်းမှုရှိမရှိ စစ်ဆေးပါ',
      historyHeading: 'လတ်တလော စစ်ဆေးမှုများ',
      clearAll: 'အကုန်ဖျက်ရန်',
      deleteItem: 'ဖျက်ရန်',
      historyEmpty: 'စစ်ဆေးထားသော မှတ်တမ်းမရှိသေးပါ။ စာသား သို့မဟုတ် screenshot ထည့်၍ စစ်ဆေးပါ။',
      savedChecksSuffix: ' ခု သိမ်းထားသည်',
      savedCheckSingle: '၁ ခု သိမ်းထားသည်',
      settingsTitle: 'ဆက်တင်များ',
      themeLabel: 'မျက်နှာပြင်အရောင်',
      langLabel: 'ဘာသာစကား',
      ocrReady: 'OCR စာသားဖတ်ရန် အဆင်သင့်ဖြစ်ပါပြီ',
      analyzingText: 'AI ဖြင့် အမျိုးအစားခွဲခြား စစ်ဆေးနေပါသည်...',
      analyzingOcr: 'OCR စာသားထုတ်ယူပြီး AI ဖြင့် စစ်ဆေးနေပါသည်...',
      guestUser: 'ဧည့်သည်အကောင့်',
      signedInUser: 'ဝင်ရောက်ထားသည်',
      signInHint: 'မှတ်တမ်းသိမ်းဆည်းရန် Login ဝင်ပါ',
      signInBtn: 'Login ဝင်ရန်',
      signOutBtn: 'ထွက်ရန်',
      loginRequiredMsg: 'စစ်ဆေးမှုနှင့် မှတ်တမ်းသိမ်းဆည်းရန် အရင် Login ဝင်ပါ။',
      editBtn: 'ပြင်ရန်',
      cancelBtn: 'ပယ်ဖျက်ရန်',
      pdfEnBtn: 'PDF (EN)',
      pdfMyBtn: 'PDF (မြန်မာ)',
      pdfModalTitleEn: 'Optional Incident Details for PDF',
      pdfModalTitleMy: 'PDF အစီရင်ခံစာအတွက် ဖြည့်စွက်အချက်အလက် (ချန်လှပ်နိုင်သည်)',
      pdfPlatformPhEn: 'Platform / Source (e.g. Facebook, Telegram)',
      pdfPlatformPhMy: 'Platform / ရင်းမြစ် (ဥပမာ - Facebook, Telegram)',
      pdfTimePhEn: 'Incident Time (e.g. 2026-12-10 20:30)',
      pdfTimePhMy: 'ဖြစ်ပွားချိန် (ဥပမာ - 2026-12-10 20:30)',
      pdfSuspectPhEn: 'Suspect Account / Link / Phone',
      pdfSuspectPhMy: 'သံသယဖြစ်ဖွယ် အကောင့် / လင့်ခ် / ဖုန်းနံပါတ်',
      pdfConfirmEn: 'Download PDF',
      pdfConfirmMy: 'PDF ထုတ်ယူမည်',
      pdfCloseEn: 'Close',
      pdfCloseMy: 'ပိတ်မည်'
    }
  };

  function applyModePillsStyle() {
    var basePillClass = 'rounded-full px-gutter-md py-gutter-xs theme-container border theme-border font-label text-label-md theme-text hover:border-gold-accent cursor-pointer transition-colors duration-state-change ease-state-change';
    if (pillTextMode) {
      pillTextMode.className = basePillClass;
    }
    if (pillOcrContainer) {
      pillOcrContainer.className = basePillClass;
    }
  }

  if (pillTextMode) {
    pillTextMode.addEventListener('click', function () {
      if (textInput) textInput.focus();
    });
  }

  function detectContentLang(sampleText) {
    if (!sampleText) return 'en';
    if (/[\u1000-\u109F\uAA60-\uAA7F]/.test(sampleText)) return 'my';
    return 'en';
  }

  function formatStepsSpaced(text) {
    if (!text) return '';
    var s = String(text).replace(/\r\n?/g, '\n').trim();
    s = s.replace(/(?:^|\n|\s+)([၀-၉0-9]+\s*(?:။|\.))(?=\s|\S)/g, '\n\n$1');
    s = s.replace(/\n{3,}/g, '\n\n').trim();
    return s;
  }

  function formatLawEntry(lawObj, lang) {
    if (!lawObj) return '';
    if (lang === 'my' && lawObj.formatted_law_my) return lawObj.formatted_law_my;
    if (lang !== 'my' && lawObj.formatted_law_en) return lawObj.formatted_law_en;

    var lawName = lang === 'my'
      ? (lawObj.law_name_my || lawObj.law_name_en || '')
      : (lawObj.law_name_en || lawObj.law_name_my || '');
    var secNum = lawObj.section_number
      ? ((lang === 'my' ? 'ပုဒ်မ ' : 'Section ') + String(lawObj.section_number).trim())
      : '';
    var secTitle = lang === 'my'
      ? (lawObj.section_title_my || lawObj.section_title_en || '')
      : (lawObj.section_title_en || lawObj.section_title_my || '');

    return [lawName.trim(), secNum.trim(), secTitle.trim()].filter(Boolean).join(' — ');
  }

  function ensureThreadContainer() {
    if (threadContainer) return threadContainer;
    if (!resultCard || !resultCard.parentNode) return null;

    var el = document.createElement('div');
    el.id = 'chat-thread-stream';
    el.className = 'w-full flex flex-col gap-gutter-md';
    resultCard.parentNode.insertBefore(el, resultCard);

    resultCard.classList.add('hidden');
    threadContainer = el;
    return threadContainer;
  }

  function setChatStreamMode(active) {
    if (mainHeadingEl) mainHeadingEl.classList.toggle('hidden', active);
    if (quickSuggestionsEl) quickSuggestionsEl.classList.toggle('hidden', active);
  }

  function clearAttachment() {
    hasImage = false;
    if (fileInput) fileInput.value = '';
    if (attachedThumb) attachedThumb.src = '';
    if (attachedBar) {
      attachedBar.classList.add('hidden');
      attachedBar.classList.remove('flex');
    }
  }

  function resetForNewScan() {
    lastOutcome = null;
    threadItems = [];
    if (analyzingCard) analyzingCard.classList.add('hidden');
    if (resultCard) resultCard.classList.add('hidden');
    if (threadContainer) threadContainer.innerHTML = '';
    if (textInput) {
      textInput.value = '';
      textInput.focus();
    }
    clearAttachment();
    setChatStreamMode(false);
  }

  if (btnNewScan) {
    btnNewScan.addEventListener('click', resetForNewScan);
  }

  if (btnRemove) {
    btnRemove.addEventListener('click', function () {
      clearAttachment();
      if (!lastOutcome && (!textInput || !textInput.value.trim())) {
        setChatStreamMode(false);
      }
    });
  }

  function updateAccountUI() {
    var t = i18n[currentLang];
    if (accountStatusLabel) {
      accountStatusLabel.textContent = isLoggedIn
        ? ((currentUser && currentUser.full_name) || t.signedInUser)
        : t.guestUser;
    }
    if (accountSubtitle) {
      accountSubtitle.textContent = isLoggedIn
        ? ((currentUser && currentUser.email) || t.signInHint)
        : t.signInHint;
    }
    if (toggleLoginBtn) {
      toggleLoginBtn.textContent = isLoggedIn ? t.signOutBtn : t.signInBtn;
    }
    if (railAccountInitial) {
      if (isLoggedIn) {
        var initial = (currentUser && currentUser.full_name && currentUser.full_name.trim()[0])
          ? currentUser.full_name.trim()[0].toUpperCase()
          : 'U';
        railAccountInitial.className = 'font-label text-label-md';
        railAccountInitial.textContent = initial;
      } else {
        railAccountInitial.className = 'material-symbols-outlined text-[20px]';
        railAccountInitial.textContent = 'login';
      }
    }
  }

  function applyTheme(mode) {
    var isDark = mode === 'dark';
    htmlEl.classList.toggle('dark', isDark);
    if (btnModeDark && btnModeLight) {
      btnModeDark.className = 'px-gutter-sm py-1 rounded-md font-label text-label-sm transition-colors ' + (isDark ? 'theme-btn-primary' : 'theme-text-muted');
      btnModeLight.className = 'px-gutter-sm py-1 rounded-md font-label text-label-sm transition-colors ' + (!isDark ? 'theme-btn-primary' : 'theme-text-muted');
    }
  }

  function setTextById(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function applyLanguage(lang) {
    currentLang = lang === 'my' ? 'my' : 'en';
    htmlEl.setAttribute('lang', currentLang);
    var t = i18n[currentLang];

    setTextById('main-heading', t.mainHeading);
    if (textInput) textInput.setAttribute('placeholder', t.placeholder);
    setTextById('legal-support-label', t.legalSupport);
    setTextById('btn-new-scan-label', t.newBtn);
    setTextById('pill-text-label', t.pillText);
    setTextById('pill-ocr-label', t.pillOcr);
    setTextById('quick-ocr-text', t.quickOcr);
    setTextById('quick-threat-text', t.quickThreat);
    setTextById('quick-safe-text', t.quickSafe);
    setTextById('history-heading-label', t.historyHeading);
    if (btnClearHistory) btnClearHistory.textContent = t.clearAll;
    setTextById('history-empty-msg', t.historyEmpty);
    setTextById('settings-title-label', t.settingsTitle);
    setTextById('theme-mode-label', t.themeLabel);
    setTextById('lang-mode-label', t.langLabel);
    if (attachedOcrHint) attachedOcrHint.textContent = t.ocrReady;

    applyModePillsStyle();
    updateAccountUI();

    if (btnLangEn && btnLangMy) {
      btnLangEn.className = 'px-gutter-sm py-1 rounded-md font-label text-label-sm transition-colors ' + (currentLang === 'en' ? 'theme-btn-primary' : 'theme-text-muted');
      btnLangMy.className = 'px-gutter-sm py-1 rounded-md font-label text-label-sm transition-colors ' + (currentLang === 'my' ? 'theme-btn-primary' : 'theme-text-muted');
    }

    renderHistory();
    renderThread();
  }

  function toggleHistory(show) {
    if (!historyPanel || !railHistoryBtn) return;
    var isOpen = typeof show === 'boolean' ? show : historyPanel.classList.contains('hidden');
    historyPanel.classList.toggle('hidden', !isOpen);
    railHistoryBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  if (railHistoryBtn) {
    railHistoryBtn.addEventListener('click', function () { toggleHistory(); });
  }
  if (btnCloseHistory) {
    btnCloseHistory.addEventListener('click', function () { toggleHistory(false); });
  }

  function normalizeCategoryKey(rawCategory, isThreat) {
    var c = String(rawCategory === undefined || rawCategory === null ? '' : rawCategory)
      .trim()
      .toLowerCase();

    if (c === '2' || c.indexOf('scam') !== -1 || c.indexOf('fraud') !== -1 || c.indexOf('phish') !== -1) {
      return 'OnlineScam';
    }
    if (c === '3' || c.indexOf('misinfo') !== -1 || c.indexOf('disinfo') !== -1 || c.indexOf('rumor') !== -1 || c.indexOf('hoax') !== -1) {
      return 'Misinformation';
    }
    if (c === '1' || c.indexOf('harass') !== -1 || c.indexOf('sexual') !== -1 || c.indexOf('abus') !== -1 || c.indexOf('hate') !== -1) {
      return 'Harassment';
    }
    if (c === '0' || c.indexOf('bull') !== -1 || c.indexOf('threat') !== -1 || c.indexOf('coerce') !== -1 || c.indexOf('dox') !== -1) {
      return 'CyberBullying';
    }
    if (c === '4' || !isThreat || c === 'safe' || c === 'safety' || c === 'normal' || c === 'none') {
      return 'Safety';
    }
    return 'CyberBullying';
  }

  function buildOutcomeFromApi(data, fallbackRawText, imageAttached, fileName) {
    var rawText = (data.raw_text || fallbackRawText || '').trim();
    var ocrText = (data.ocr_extracted_text || '').trim();
    var displayText = rawText || ocrText || (fileName ? ('[Screenshot: ' + fileName + ']') : '[Screenshot OCR]');
    var hasText = Boolean(rawText || ocrText);
    var modeLabel = imageAttached && hasText ? 'Text + OCR' : (imageAttached || data.input_type === 'screenshot') ? 'OCR' : 'Text';

    var contentLang = detectContentLang((rawText || '') + ' ' + (ocrText || ''));

    var isThreat = Boolean(data.is_threat);
    var key = normalizeCategoryKey(data.category, isThreat);
    var categoryEn = data.category || key;

    var confNum = typeof data.confidence === 'number' ? data.confidence : null;
    var confidenceLabel = data.confidence_pct
      || (confNum !== null ? Math.round(Math.max(0, Math.min(confNum, 1)) * 100) + '%' : 'N/A');

    var level = 'safe';
    if (isThreat && key !== 'Safety') {
      level = (confNum !== null && confNum < 0.75) || key === 'Harassment' || key === 'Misinformation' ? 'moderate' : 'high';
    }

    var lawList = Array.isArray(data.laws) && data.laws.length
      ? data.laws
      : (data.law_section ? [data.law_section] : []);
    var guidelineObj = data.guideline || (Array.isArray(data.guidelines) && data.guidelines[0]) || null;

    var lawTextEn = lawList
      .map(function (item) { return formatLawEntry(item, 'en'); })
      .filter(Boolean)
      .join('\n');
    var lawTextMy = lawList
      .map(function (item) { return formatLawEntry(item, 'my'); })
      .filter(Boolean)
      .join('\n');

    var guideTextEn = (guidelineObj && (guidelineObj.description_en || guidelineObj.description))
      ? formatStepsSpaced(guidelineObj.description_en || guidelineObj.description)
      : '';
    var guideTextMy = (guidelineObj && guidelineObj.description_my)
      ? formatStepsSpaced(guidelineObj.description_my)
      : '';
    var guideText = contentLang === 'my'
      ? (guideTextMy || guideTextEn)
      : (guideTextEn || guideTextMy);

    var titleEn;
    var summaryEn;
    var titleMy;
    var summaryMy;

    if (!isThreat || key === 'Safety') {
      titleEn = 'Safe Content — No Threat Detected';
      summaryEn = 'Analysis completed. No cyberbullying, online/sexual harassment, online scam, or misinformation indicators were found.';
      titleMy = 'ဘေးကင်းသော အကြောင်းအရာ (Safety) ဖြစ်သည်';
      summaryMy = 'စစ်ဆေးမှု ပြီးစီးပါပြီ။ အွန်လိုင်းအနိုင်ကျင့်မှု၊ အွန်လိုင်း/လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်မှု၊ လိမ်လည်မှု သို့မဟုတ် သတင်းမှား လက္ခဏာများ မတွေ့ရှိပါ။';
    } else if (key === 'OnlineScam') {
      titleEn = 'Online Scam / Fraud Detected';
      summaryEn = 'Classified as ' + categoryEn + ' after analysis. Avoid sharing personal details, OTPs, or sending money.';
      titleMy = 'အွန်လိုင်းလိမ်လည်မှု (Online Scam) တွေ့ရှိသည်';
      summaryMy = 'စစ်ဆေးမှုအရ အွန်လိုင်းလိမ်လည်မှု (Online Scam) ဖြစ်ပါသည်။ ကိုယ်ရေးအချက်အလက်၊ OTP သို့မဟုတ် ငွေကြေး မပေးပို့ပါနှင့်။';
    } else if (key === 'Misinformation') {
      titleEn = 'Misinformation Detected';
      summaryEn = 'Classified as ' + categoryEn + ' after analysis. Verify claims against trusted official sources before sharing.';
      titleMy = 'သတင်းမှား (Misinformation) တွေ့ရှိသည်';
      summaryMy = 'စစ်ဆေးမှုအရ သတင်းမှား (Misinformation) ဖြစ်နိုင်ပါသည်။ ယုံကြည်စိတ်ချရသော သတင်းရင်းမြစ်များနှင့် ပြန်လည်တိုက်ဆိုင် စစ်ဆေးပါ။';
    } else if (key === 'Harassment') {
      titleEn = 'Online & Sexual Harassment Detected';
      summaryEn = 'Classified as ' + categoryEn + ' after analysis. Contains abusive, derogatory, or unwanted sexual remarks.';
      titleMy = 'အွန်လိုင်းနှင့် လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်စော်ကားမှု တွေ့ရှိသည်';
      summaryMy = 'စစ်ဆေးမှုအရ စော်ကားနှောင့်ယှက်မှု သို့မဟုတ် လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်စော်ကားသော အသုံးအနှုန်းများ ပါဝင်နေပါသည်။';
    } else {
      titleEn = 'Cyberbullying Threat Detected';
      summaryEn = 'Classified as ' + categoryEn + ' after analysis. Contains intimidating, bullying, or coercive language.';
      titleMy = 'အွန်လိုင်းအနိုင်ကျင့်မှု (Cyber Bullying) တွေ့ရှိသည်';
      summaryMy = 'စစ်ဆေးမှုအရ အနိုင်ကျင့်မှု သို့မဟုတ် ခြိမ်းခြောက်ဖိအားပေးသော စကားလုံးများ ပါဝင်နေပါသည်။';
    }

    return {
      resultId: data.result_id || null,
      contentLang: contentLang,
      promptText: rawText || (fileName ? ('Screenshot: ' + fileName) : displayText),
      rawText: displayText,
      ocrText: ocrText,
      evidenceFilename: data.evidence_filename || fileName || '',
      evidenceSha256: data.evidence_sha256 || '',
      sourcePlatform: '',
      incidentTime: '',
      suspectInfo: '',
      rawLaws: lawList,
      rawGuidelines: Array.isArray(data.guidelines) && data.guidelines.length
        ? data.guidelines
        : (guidelineObj ? [guidelineObj] : []),
      lawText: contentLang === 'my' ? (lawTextMy || lawTextEn) : (lawTextEn || lawTextMy),
      lawTextEn: lawTextEn,
      lawTextMy: lawTextMy,
      guidelineText: guideText,
      guidelineTextEn: guideTextEn,
      guidelineTextMy: guideTextMy,
      modeLabel: modeLabel,
      key: key,
      categoryEn: categoryEn,
      categoryMy: data.translated_category || null,
      level: level,
      confidence: confidenceLabel,
      titleEn: titleEn,
      summaryEn: summaryEn,
      titleMy: titleMy,
      summaryMy: summaryMy
    };
  }

  function localizeOutcome(entry) {
    var lang = entry.contentLang || detectContentLang((entry.rawText || '') + ' ' + (entry.ocrText || ''));
    var resolvedLaw = lang === 'my'
      ? (entry.lawTextMy || entry.lawTextEn || entry.lawText || '')
      : (entry.lawTextEn || entry.lawTextMy || entry.lawText || '');
    var resolvedGuideline = formatStepsSpaced(
      lang === 'my'
        ? (entry.guidelineTextMy || entry.guidelineTextEn || entry.guidelineText || '')
        : (entry.guidelineTextEn || entry.guidelineTextMy || entry.guidelineText || '')
    );

    if (lang === 'my') {
      var map = {
        CyberBullying: {
          category: entry.categoryMy || 'အွန်လိုင်းအနိုင်ကျင့်မှု (Cyber Bullying)',
          title: entry.titleMy || 'အွန်လိုင်းအနိုင်ကျင့်မှု (Cyber Bullying) တွေ့ရှိသည်',
          summary: entry.summaryMy || 'စစ်ဆေးမှုအရ အနိုင်ကျင့်မှု သို့မဟုတ် ခြိမ်းခြောက်ဖိအားပေးသော စကားလုံးများ ပါဝင်နေပါသည်။'
        },
        Harassment: {
          category: entry.categoryMy || 'အွန်လိုင်းနှင့် လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်မှု (Harassment)',
          title: entry.titleMy || 'အွန်လိုင်းနှင့် လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်စော်ကားမှု တွေ့ရှိသည်',
          summary: entry.summaryMy || 'စစ်ဆေးမှုအရ စော်ကားနှောင့်ယှက်မှု သို့မဟုတ် လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်စော်ကားသော အသုံးအနှုန်းများ ပါဝင်နေပါသည်။'
        },
        OnlineScam: {
          category: entry.categoryMy || 'အွန်လိုင်းလိမ်လည်မှု (Online Scam)',
          title: entry.titleMy || 'အွန်လိုင်းလိမ်လည်မှု (Online Scam) တွေ့ရှိသည်',
          summary: entry.summaryMy || 'စစ်ဆေးမှုအရ အွန်လိုင်းလိမ်လည်မှု (Online Scam) ဖြစ်ပါသည်။ ကိုယ်ရေးအချက်အလက်၊ OTP သို့မဟုတ် ငွေကြေး မပေးပို့ပါနှင့်။'
        },
        Misinformation: {
          category: entry.categoryMy || 'သတင်းမှား (Misinformation)',
          title: entry.titleMy || 'သတင်းမှား (Misinformation) တွေ့ရှိသည်',
          summary: entry.summaryMy || 'စစ်ဆေးမှုအရ သတင်းမှား (Misinformation) ဖြစ်နိုင်ပါသည်။ ယုံကြည်စိတ်ချရသော သတင်းရင်းမြစ်များနှင့် ပြန်လည်တိုက်ဆိုင် စစ်ဆေးပါ။'
        },
        Safety: {
          category: entry.categoryMy || 'ဘေးကင်းသည် (Safety)',
          title: entry.titleMy || 'ဘေးကင်းသော အကြောင်းအရာ (Safety) ဖြစ်သည်',
          summary: entry.summaryMy || 'စစ်ဆေးမှု ပြီးစီးပါပြီ။ အွန်လိုင်းအနိုင်ကျင့်မှု၊ အွန်လိုင်း/လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်မှု၊ လိမ်လည်မှု သို့မဟုတ် သတင်းမှား လက္ခဏာများ မတွေ့ရှိပါ။'
        }
      };
      var item = map[entry.key] || {
        category: entry.categoryMy || entry.categoryEn,
        title: entry.titleMy || entry.titleEn,
        summary: entry.summaryMy || entry.summaryEn
      };
      return {
        category: item.category,
        title: item.title,
        summary: item.summary,
        lawText: resolvedLaw,
        guidelineText: resolvedGuideline,
        badgeText: item.category
      };
    }

    return {
      category: entry.categoryEn,
      title: entry.titleEn,
      summary: entry.summaryEn,
      lawText: resolvedLaw,
      guidelineText: resolvedGuideline,
      badgeText: entry.categoryEn
    };
  }

  function formatResultBody(entry) {
    var lang = entry.contentLang || detectContentLang((entry.rawText || '') + ' ' + (entry.ocrText || ''));
    var isMy = lang === 'my';
    var loc = localizeOutcome(entry);
    var lines = [];

    lines.push(loc.summary);

    if (entry.ocrText && entry.modeLabel.indexOf('OCR') !== -1) {
      lines.push((isMy ? 'OCR မှ ဖတ်ရသော စာသား៖ ' : 'Extracted Text: ') + entry.ocrText);
    }

    if (entry.evidenceSha256) {
      lines.push((isMy ? 'သက်သေ SHA-256៖ ' : 'Evidence SHA-256: ') + entry.evidenceSha256);
    }

    if (loc.lawText) {
      lines.push((isMy ? 'သက်ဆိုင်ရာ ဥပဒေ៖ ' : 'Relevant Law: ') + loc.lawText);
    }

    if (loc.guidelineText) {
      lines.push((isMy ? 'အကြံပြု လုပ်ဆောင်ချက်៖ ' : 'Recommended Action: ') + loc.guidelineText);
    }

    return lines.join('\n\n');
  }

  function ensurePdfModal() {
    if (pdfModalBackdrop) return pdfModalBackdrop;

    var backdrop = document.createElement('div');
    backdrop.id = 'pdf-export-modal';
    backdrop.className = 'hidden fixed inset-0 z-50 flex items-center justify-center p-4';
    backdrop.style.backgroundColor = 'rgba(0, 0, 0, 0.65)';

    var box = document.createElement('div');
    box.className = 'w-full max-w-md rounded-xl theme-container-high border border-gold-accent p-gutter-lg flex flex-col gap-gutter-md shadow-xl';

    var titleEl = document.createElement('h3');
    titleEl.id = 'pdf-modal-title';
    titleEl.className = 'font-headline text-headline-sm theme-text';

    pdfModalPlatformInput = document.createElement('input');
    pdfModalPlatformInput.type = 'text';
    pdfModalPlatformInput.className = 'w-full rounded-lg theme-container border theme-border px-gutter-sm py-gutter-xs font-body text-body-md theme-text focus:outline-none focus:border-gold-accent';

    pdfModalTimeInput = document.createElement('input');
    pdfModalTimeInput.type = 'text';
    pdfModalTimeInput.className = 'w-full rounded-lg theme-container border theme-border px-gutter-sm py-gutter-xs font-body text-body-md theme-text focus:outline-none focus:border-gold-accent';

    pdfModalSuspectInput = document.createElement('input');
    pdfModalSuspectInput.type = 'text';
    pdfModalSuspectInput.className = 'w-full rounded-lg theme-container border theme-border px-gutter-sm py-gutter-xs font-body text-body-md theme-text focus:outline-none focus:border-gold-accent';

    var actionsRow = document.createElement('div');
    actionsRow.className = 'flex items-center justify-end gap-gutter-sm pt-1';

    var closeBtn = document.createElement('button');
    closeBtn.id = 'pdf-modal-close';
    closeBtn.type = 'button';
    closeBtn.className = 'rounded-full border theme-border px-gutter-md py-gutter-xs font-label text-label-sm theme-text-muted hover:theme-text transition-colors';

    var confirmBtn = document.createElement('button');
    confirmBtn.id = 'pdf-modal-confirm';
    confirmBtn.type = 'button';
    confirmBtn.className = 'rounded-full theme-btn-primary px-gutter-md py-gutter-xs font-label text-label-sm transition-colors';

    closeBtn.addEventListener('click', function () {
      backdrop.classList.add('hidden');
      pendingPdfExport = null;
    });

    confirmBtn.addEventListener('click', async function () {
      if (!pendingPdfExport) return;
      var target = pendingPdfExport;
      target.entry.sourcePlatform = pdfModalPlatformInput ? pdfModalPlatformInput.value.trim() : '';
      target.entry.incidentTime = pdfModalTimeInput ? pdfModalTimeInput.value.trim() : '';
      target.entry.suspectInfo = pdfModalSuspectInput ? pdfModalSuspectInput.value.trim() : '';

      backdrop.classList.add('hidden');
      pendingPdfExport = null;
      await executePdfDownload(target.entry, target.reportLang, target.triggerBtn);
    });

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) {
        backdrop.classList.add('hidden');
        pendingPdfExport = null;
      }
    });

    actionsRow.appendChild(closeBtn);
    actionsRow.appendChild(confirmBtn);

    box.appendChild(titleEl);
    box.appendChild(pdfModalPlatformInput);
    box.appendChild(pdfModalTimeInput);
    box.appendChild(pdfModalSuspectInput);
    box.appendChild(actionsRow);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);

    pdfModalBackdrop = backdrop;
    return pdfModalBackdrop;
  }

  function openPdfExportModal(entry, reportLang, triggerBtn) {
    var t = i18n[currentLang];
    var isMyModal = reportLang === 'my' || currentLang === 'my';
    var modal = ensurePdfModal();

    var titleEl = document.getElementById('pdf-modal-title');
    var closeBtn = document.getElementById('pdf-modal-close');
    var confirmBtn = document.getElementById('pdf-modal-confirm');

    if (titleEl) titleEl.textContent = isMyModal ? t.pdfModalTitleMy : t.pdfModalTitleEn;
    if (pdfModalPlatformInput) {
      pdfModalPlatformInput.placeholder = isMyModal ? t.pdfPlatformPhMy : t.pdfPlatformPhEn;
      pdfModalPlatformInput.value = entry.sourcePlatform || '';
    }
    if (pdfModalTimeInput) {
      pdfModalTimeInput.placeholder = isMyModal ? t.pdfTimePhMy : t.pdfTimePhEn;
      pdfModalTimeInput.value = entry.incidentTime || '';
    }
    if (pdfModalSuspectInput) {
      pdfModalSuspectInput.placeholder = isMyModal ? t.pdfSuspectPhMy : t.pdfSuspectPhEn;
      pdfModalSuspectInput.value = entry.suspectInfo || '';
    }
    if (closeBtn) closeBtn.textContent = isMyModal ? t.pdfCloseMy : t.pdfCloseEn;
    if (confirmBtn) confirmBtn.textContent = isMyModal ? t.pdfConfirmMy : t.pdfConfirmEn;

    pendingPdfExport = {
      entry: entry,
      reportLang: reportLang,
      triggerBtn: triggerBtn
    };
    modal.classList.remove('hidden');
    if (pdfModalPlatformInput) pdfModalPlatformInput.focus();
  }

  async function executePdfDownload(entry, reportLang, triggerBtn) {
    var origLabel = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) triggerBtn.disabled = true;

    try {
      var iframeName = 'cybershield_pdf_frame';
      var iframe = document.getElementById(iframeName);
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = iframeName;
        iframe.name = iframeName;
        iframe.style.display = 'none';
        document.body.appendChild(iframe);
      }

      var form = document.createElement('form');
      form.method = 'POST';
      form.action = '/api/scan/report.pdf';
      form.target = iframeName;
      form.style.display = 'none';

      var payload = {
        result_id: entry.resultId || '',
        category: entry.categoryEn || '',
        is_threat: entry.key !== 'Safety' ? 'true' : 'false',
        confidence_pct: entry.confidence || '',
        input_type: entry.modeLabel || '',
        source_platform: entry.sourcePlatform || '',
        incident_time: entry.incidentTime || '',
        suspect_info: entry.suspectInfo || '',
        evidence_filename: entry.evidenceFilename || '',
        evidence_sha256: entry.evidenceSha256 || '',
        raw_text: entry.rawText || '',
        ocr_extracted_text: entry.ocrText || '',
        lang: reportLang || 'my',
        laws: JSON.stringify(entry.rawLaws || []),
        guidelines: JSON.stringify(entry.rawGuidelines || [])
      };

      Object.keys(payload).forEach(function (key) {
        var input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = payload[key];
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();

      setTimeout(function () {
        if (form && form.parentNode) {
          form.remove();
        }
      }, 5000);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setTimeout(function () {
        if (triggerBtn) {
          triggerBtn.disabled = false;
          triggerBtn.textContent = origLabel;
        }
      }, 2000);
    }
  }

  function createTurnElement(entry, turnIndex) {
    var t = i18n[currentLang];
    var loc = localizeOutcome(entry);

    var wrapper = document.createElement('div');
    wrapper.className = 'w-full flex flex-col gap-gutter-sm';

    var userRow = document.createElement('div');
    userRow.className = 'w-full flex justify-end';

    var userBubble = document.createElement('div');
    userBubble.className = 'max-w-[85%] rounded-2xl theme-container-high border theme-border px-gutter-md py-gutter-sm font-body text-body-md theme-text text-pretty';
    userBubble.textContent = entry.promptText || entry.rawText || '[Scan]';
    userRow.appendChild(userBubble);
    wrapper.appendChild(userRow);

    var card = document.createElement('article');
    card.className = 'w-full rounded-xl theme-container border border-gold-accent p-gutter-lg flex flex-col gap-gutter-md';

    var header = document.createElement('header');
    header.className = 'flex items-center justify-between gap-gutter-md flex-wrap';

    var leftHead = document.createElement('div');
    leftHead.className = 'flex items-center gap-gutter-sm min-w-0';

    var icon = document.createElement('span');
    icon.className = 'material-symbols-outlined text-[20px] text-gold-accent shrink-0';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = 'shield';

    var h2 = document.createElement('h2');
    h2.className = 'font-headline text-headline-sm theme-text';
    h2.textContent = loc.title;

    leftHead.appendChild(icon);
    leftHead.appendChild(h2);

    var rightHead = document.createElement('div');
    rightHead.className = 'flex items-center gap-gutter-xs shrink-0 flex-wrap';

    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'inline-flex items-center gap-1 rounded-full border theme-border theme-container-high px-gutter-sm py-gutter-xs font-label text-label-sm theme-text hover:border-gold-accent transition-colors';
    editBtn.textContent = t.editBtn;
    editBtn.addEventListener('click', function () {
      if (!textInput) return;
      var editable = (entry.ocrText && entry.modeLabel.indexOf('OCR') !== -1)
        ? entry.ocrText
        : (entry.rawText || '');
      textInput.value = editable;
      clearAttachment();
      textInput.focus();
    });

    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'inline-flex items-center gap-1 rounded-full border theme-border px-gutter-sm py-gutter-xs font-label text-label-sm theme-text-muted hover:theme-text transition-colors';
    cancelBtn.textContent = t.cancelBtn;
    cancelBtn.addEventListener('click', function () {
      threadItems.splice(turnIndex, 1);
      if (threadItems.length === 0) {
        setChatStreamMode(false);
      }
      renderThread();
    });

    var pdfEnBtn = document.createElement('button');
    pdfEnBtn.type = 'button';
    pdfEnBtn.className = 'inline-flex items-center gap-1 rounded-full border theme-border theme-container-high px-gutter-sm py-gutter-xs font-label text-label-sm theme-text hover:border-gold-accent transition-colors';
    pdfEnBtn.textContent = t.pdfEnBtn;
    pdfEnBtn.addEventListener('click', function () {
      openPdfExportModal(entry, 'en', pdfEnBtn);
    });

    var pdfMyBtn = document.createElement('button');
    pdfMyBtn.type = 'button';
    pdfMyBtn.className = 'inline-flex items-center gap-1 rounded-full border theme-border theme-container-high px-gutter-sm py-gutter-xs font-label text-label-sm theme-text hover:border-gold-accent transition-colors';
    pdfMyBtn.textContent = t.pdfMyBtn;
    pdfMyBtn.addEventListener('click', function () {
      openPdfExportModal(entry, 'my', pdfMyBtn);
    });

    var badge = document.createElement('span');
    if (entry.level === 'high') {
      badge.className = 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full theme-error-badge font-label text-label-sm tabular-nums';
    } else if (entry.level === 'moderate') {
      badge.className = 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning text-on-warning font-label text-label-sm tabular-nums';
    } else {
      badge.className = 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-success text-on-success font-label text-label-sm tabular-nums';
    }
    badge.textContent = loc.badgeText;

    rightHead.appendChild(editBtn);
    rightHead.appendChild(cancelBtn);
    rightHead.appendChild(pdfEnBtn);
    rightHead.appendChild(pdfMyBtn);
    rightHead.appendChild(badge);

    header.appendChild(leftHead);
    header.appendChild(rightHead);

    var bodyP = document.createElement('p');
    bodyP.className = 'font-body text-body-md theme-text-muted text-pretty';
    bodyP.style.whiteSpace = 'pre-line';
    bodyP.textContent = formatResultBody(entry);

    card.appendChild(header);
    card.appendChild(bodyP);
    wrapper.appendChild(card);

    return wrapper;
  }

  function renderThread() {
    var container = ensureThreadContainer();
    if (!container) return;
    container.innerHTML = '';

    if (threadItems.length === 0) {
      return;
    }

    setChatStreamMode(true);
    threadItems.forEach(function (item, idx) {
      container.appendChild(createTurnElement(item, idx));
    });
  }

  function appendOutcomeToThread(entry) {
    lastOutcome = entry;
    threadItems.push(entry);
    renderThread();
  }

  function showSingleOutcomeInThread(entry) {
    lastOutcome = entry;
    threadItems = [entry];
    renderThread();
  }

  async function deleteHistoryAt(index) {
    if (index < 0 || index >= scanHistory.length) return;
    var removed = scanHistory[index];

    if (removed && removed.resultId) {
      try {
        await fetch('/api/history/' + encodeURIComponent(removed.resultId), {
          method: 'DELETE'
        });
      } catch (err) {
        console.error('Failed to delete history item:', err);
      }
    }

    scanHistory.splice(index, 1);
    if (lastOutcome === removed) {
      lastOutcome = null;
      threadItems = threadItems.filter(function (tItem) { return tItem !== removed; });
      if (threadItems.length === 0) setChatStreamMode(false);
      renderThread();
    }
    renderHistory();
  }

  if (btnClearHistory) {
    btnClearHistory.addEventListener('click', async function () {
      try {
        await fetch('/api/history', { method: 'DELETE' });
      } catch (err) {
        console.error('Failed to clear history:', err);
      }
      scanHistory = [];
      resetForNewScan();
      renderHistory();
    });
  }

  function renderHistory() {
    var t = i18n[currentLang];
    if (historyCountLabel) {
      if (scanHistory.length === 1) {
        historyCountLabel.textContent = t.savedCheckSingle;
      } else {
        historyCountLabel.textContent = scanHistory.length + t.savedChecksSuffix;
      }
    }

    if (btnClearHistory) {
      btnClearHistory.classList.toggle('hidden', scanHistory.length === 0);
    }

    if (railHistoryDots) {
      railHistoryDots.innerHTML = '';
      scanHistory.slice(0, 5).forEach(function (item, idx) {
        var loc = localizeOutcome(item);
        var dotBtn = document.createElement('button');
        dotBtn.type = 'button';
        dotBtn.title = loc.title;
        dotBtn.setAttribute('aria-label', loc.title);
        dotBtn.className = 'w-7 h-7 rounded-lg theme-low hover:theme-container flex items-center justify-center transition-colors';

        var dot = document.createElement('span');
        dot.className = 'w-2 h-2 rounded-full ' + (item.level === 'high' ? 'theme-error-dot' : item.level === 'moderate' ? 'bg-warning' : 'bg-success');
        dotBtn.appendChild(dot);

        dotBtn.addEventListener('click', function () {
          if (analyzingCard) analyzingCard.classList.add('hidden');
          showSingleOutcomeInThread(scanHistory[idx]);
        });
        railHistoryDots.appendChild(dotBtn);
      });
    }

    if (historyList) {
      historyList.innerHTML = '';
      if (scanHistory.length === 0) {
        var emptyP = document.createElement('p');
        emptyP.className = 'font-body text-body-sm theme-text-muted py-gutter-sm';
        emptyP.textContent = t.historyEmpty;
        historyList.appendChild(emptyP);
        return;
      }

      scanHistory.forEach(function (item, idx) {
        var loc = localizeOutcome(item);

        var row = document.createElement('div');
        row.className = 'group w-full rounded-lg p-gutter-sm hover:theme-container transition-colors flex items-start justify-between gap-1';

        var selectBtn = document.createElement('button');
        selectBtn.type = 'button';
        selectBtn.className = 'flex-1 min-w-0 text-left flex flex-col gap-gutter-xs';

        var topRow = document.createElement('div');
        topRow.className = 'flex items-center gap-gutter-xs';

        var badgeDot = document.createElement('span');
        badgeDot.className = 'w-2 h-2 rounded-full shrink-0 ' + (item.level === 'high' ? 'theme-error-dot' : item.level === 'moderate' ? 'bg-warning' : 'bg-success');

        var titleSpan = document.createElement('span');
        titleSpan.className = 'font-label text-label-md theme-text truncate';
        titleSpan.textContent = loc.title;

        var metaSpan = document.createElement('span');
        metaSpan.className = 'font-body text-body-sm theme-text-muted truncate';
        metaSpan.textContent = loc.category + ' · ' + item.modeLabel;

        topRow.appendChild(badgeDot);
        topRow.appendChild(titleSpan);
        selectBtn.appendChild(topRow);
        selectBtn.appendChild(metaSpan);

        selectBtn.addEventListener('click', function () {
          if (analyzingCard) analyzingCard.classList.add('hidden');
          showSingleOutcomeInThread(scanHistory[idx]);
        });

        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.title = t.deleteItem;
        delBtn.setAttribute('aria-label', t.deleteItem);
        delBtn.className = 'w-6 h-6 shrink-0 rounded-md theme-text-muted hover:theme-error-text hover:theme-container-high flex items-center justify-center transition-colors';

        var delIcon = document.createElement('span');
        delIcon.className = 'material-symbols-outlined text-[16px]';
        delIcon.setAttribute('aria-hidden', 'true');
        delIcon.textContent = 'delete';
        delBtn.appendChild(delIcon);

        delBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          deleteHistoryAt(idx);
        });

        row.appendChild(selectBtn);
        row.appendChild(delBtn);
        historyList.appendChild(row);
      });
    }
  }

  async function restoreUserHistory() {
    try {
      var res = await fetch('/api/history?limit=20');
      if (!res.ok) {
        scanHistory = [];
        renderHistory();
        return;
      }
      var data = await res.json();
      if (data && data.ok && Array.isArray(data.history)) {
        scanHistory = data.history.map(function (row) {
          return buildOutcomeFromApi(row, row.display_text || row.raw_text || '', row.input_type === 'screenshot', '');
        });
      } else {
        scanHistory = [];
      }
    } catch (err) {
      console.error('Failed to restore history:', err);
      scanHistory = [];
    }
    renderHistory();
  }

  async function checkSessionAndRestore() {
    try {
      var res = await fetch('/api/auth/session');
      if (res.ok) {
        var data = await res.json();
        isLoggedIn = Boolean(data && data.authenticated);
        currentUser = (data && data.user) || null;
      }
    } catch (err) {
      isLoggedIn = false;
      currentUser = null;
    }
    updateAccountUI();
    if (isLoggedIn) {
      await restoreUserHistory();
    } else {
      scanHistory = [];
      renderHistory();
    }
  }

  async function startAnalysis() {
    if (isScanning) return;
    var rawText = textInput ? textInput.value.trim() : '';
    var selectedFile = (fileInput && fileInput.files && fileInput.files[0]) ? fileInput.files[0] : null;
    var imageAttached = Boolean(hasImage && selectedFile);
    var fileName = selectedFile ? selectedFile.name : '';

    if (!rawText && !imageAttached) {
      if (textInput) textInput.focus();
      return;
    }

    var reqLang = detectContentLang(rawText) || currentLang;
    var t = i18n[currentLang];
    isScanning = true;
    setChatStreamMode(true);
    if (btnSubmit) btnSubmit.disabled = true;
    if (analyzingCard) {
      analyzingCard.classList.remove('hidden');
      if (analyzingStatusText) {
        analyzingStatusText.textContent = imageAttached ? t.analyzingOcr : t.analyzingText;
      }
    }

    var formData = new FormData();
    formData.append('text', rawText);
    formData.append('lang', reqLang);
    if (imageAttached && selectedFile) {
      formData.append('screenshot', selectedFile);
    }

    try {
      var res = await fetch('/api/scan', {
        method: 'POST',
        body: formData
      });
      var data = await res.json().catch(function () { return {}; });

      if (analyzingCard) analyzingCard.classList.add('hidden');

      if (res.status === 401) {
        appendOutcomeToThread({
          contentLang: reqLang,
          promptText: rawText || ('Screenshot: ' + fileName),
          rawText: rawText || fileName,
          ocrText: '',
          evidenceFilename: fileName,
          evidenceSha256: '',
          sourcePlatform: '',
          incidentTime: '',
          suspectInfo: '',
          rawLaws: [],
          rawGuidelines: [],
          lawText: '',
          lawTextEn: '',
          lawTextMy: '',
          guidelineText: '',
          guidelineTextEn: '',
          guidelineTextMy: '',
          modeLabel: imageAttached ? 'OCR' : 'Text',
          key: 'Safety',
          categoryEn: '401',
          categoryMy: '401',
          level: 'moderate',
          confidence: '401',
          titleEn: 'Sign In Required',
          summaryEn: i18n[reqLang].loginRequiredMsg,
          titleMy: 'Login လိုအပ်ပါသည်',
          summaryMy: i18n[reqLang].loginRequiredMsg
        });
        isScanning = false;
        if (btnSubmit) btnSubmit.disabled = false;
        return;
      }

      if (!res.ok || !data.ok) {
        appendOutcomeToThread({
          contentLang: reqLang,
          promptText: rawText || ('Screenshot: ' + fileName),
          rawText: rawText || fileName,
          ocrText: '',
          evidenceFilename: data.evidence_filename || fileName,
          evidenceSha256: data.evidence_sha256 || '',
          sourcePlatform: '',
          incidentTime: '',
          suspectInfo: '',
          rawLaws: [],
          rawGuidelines: [],
          lawText: '',
          lawTextEn: '',
          lawTextMy: '',
          guidelineText: '',
          guidelineTextEn: '',
          guidelineTextMy: '',
          modeLabel: imageAttached ? 'OCR' : 'Text',
          key: 'Harassment',
          categoryEn: data.error || 'Error',
          categoryMy: data.error || 'Error',
          level: 'high',
          confidence: 'Err',
          titleEn: 'Scan Error',
          summaryEn: data.message || 'Could not complete threat analysis.',
          titleMy: 'စစ်ဆေးမှု မအောင်မြင်ပါ',
          summaryMy: data.message || 'အကြောင်းအရာကို စစ်ဆေးရာတွင် အမှားဖြစ်ပွားခဲ့ပါသည်။'
        });
        isScanning = false;
        if (btnSubmit) btnSubmit.disabled = false;
        return;
      }

      var outcome = buildOutcomeFromApi(data, rawText, imageAttached, fileName);
      appendOutcomeToThread(outcome);
      scanHistory.unshift(outcome);
      renderHistory();

      if (textInput) textInput.value = '';
      clearAttachment();
    } catch (err) {
      console.error('Scan failed:', err);
      if (analyzingCard) analyzingCard.classList.add('hidden');
      appendOutcomeToThread({
        contentLang: reqLang,
        promptText: rawText || ('Screenshot: ' + fileName),
        rawText: rawText || fileName,
        ocrText: '',
        evidenceFilename: fileName,
        evidenceSha256: '',
        sourcePlatform: '',
        incidentTime: '',
        suspectInfo: '',
        rawLaws: [],
        rawGuidelines: [],
        lawText: '',
        lawTextEn: '',
        lawTextMy: '',
        guidelineText: '',
        guidelineTextEn: '',
        guidelineTextMy: '',
        modeLabel: imageAttached ? 'OCR' : 'Text',
        key: 'Harassment',
        categoryEn: 'Network',
        categoryMy: 'Network',
        level: 'high',
        confidence: 'Net',
        titleEn: 'Connection Error',
        summaryEn: 'Unable to reach server. Please try again.',
        titleMy: 'ချိတ်ဆက်မှု အမှား',
        summaryMy: 'ဆာဗာသို့ ချိတ်ဆက်၍ မရပါ။ ထပ်မံကြိုးစားပါ။'
      });
    } finally {
      isScanning = false;
      if (btnSubmit) btnSubmit.disabled = false;
    }
  }

  if (fileInput) {
    fileInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      hasImage = true;
      if (attachedName) attachedName.textContent = file.name;
      var reader = new FileReader();
      reader.onload = function (ev) {
        if (attachedThumb && ev.target && typeof ev.target.result === 'string') {
          attachedThumb.src = ev.target.result;
        }
        if (attachedBar) {
          attachedBar.classList.remove('hidden');
          attachedBar.classList.add('flex');
        }
      };
      reader.readAsDataURL(file);
    });
  }

  if (btnSubmit) {
    btnSubmit.addEventListener('click', startAnalysis);
  }

  if (textInput) {
    textInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        startAnalysis();
      }
    });
  }

  if (sampleThreatBtn) {
    sampleThreatBtn.addEventListener('click', function () {
      if (textInput) textInput.value = 'Delete your account tonight or we will leak your home address to everyone.';
      startAnalysis();
    });
  }

  if (sampleSafeBtn) {
    sampleSafeBtn.addEventListener('click', function () {
      if (textInput) textInput.value = 'Thanks for sharing the online safety checklist today!';
      startAnalysis();
    });
  }

  function closeAllPopovers() {
    if (settingsPopover) settingsPopover.classList.add('hidden');
    if (accountPopover) accountPopover.classList.add('hidden');
    if (settingsBtn) settingsBtn.setAttribute('aria-expanded', 'false');
    if (accountBtn) accountBtn.setAttribute('aria-expanded', 'false');
  }

  if (settingsBtn && settingsPopover) {
    settingsBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = settingsPopover.classList.contains('hidden');
      closeAllPopovers();
      if (willOpen) {
        settingsPopover.classList.remove('hidden');
        settingsBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  if (accountBtn && accountPopover) {
    accountBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = accountPopover.classList.contains('hidden');
      closeAllPopovers();
      if (willOpen) {
        accountPopover.classList.remove('hidden');
        accountBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeAllPopovers);
  if (closeAccountBtn) closeAccountBtn.addEventListener('click', closeAllPopovers);

  if (btnModeLight) {
    btnModeLight.addEventListener('click', function () { applyTheme('light'); });
  }
  if (btnModeDark) {
    btnModeDark.addEventListener('click', function () { applyTheme('dark'); });
  }
  if (btnLangEn) {
    btnLangEn.addEventListener('click', function () { applyLanguage('en'); });
  }
  if (btnLangMy) {
    btnLangMy.addEventListener('click', function () { applyLanguage('my'); });
  }

  if (toggleLoginBtn) {
    toggleLoginBtn.addEventListener('click', function () {
      if (isLoggedIn) {
        window.location.href = '/logout';
      } else {
        window.location.href = '/login';
      }
    });
  }

  document.addEventListener('click', function (e) {
    var target = e.target;
    var insideSettings = settingsPopover && settingsPopover.contains(target);
    var insideAccount = accountPopover && accountPopover.contains(target);
    var onSettingsBtn = settingsBtn && settingsBtn.contains(target);
    var onAccountBtn = accountBtn && accountBtn.contains(target);
    if (!insideSettings && !insideAccount && !onSettingsBtn && !onAccountBtn) {
      closeAllPopovers();
    }
  });

  applyModePillsStyle();
  applyTheme('dark');
  applyLanguage('en');
  checkSessionAndRestore();
})();

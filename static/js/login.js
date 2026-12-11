document.addEventListener("DOMContentLoaded", () => {
  const translations = {
    en: {
      back_home: "← Back to Home",
      theme_light: "Light",
      theme_dark: "Dark",
      portal_label: "SECURE ACCESS PORTAL",
      login_title: "Welcome Back",
      login_subtitle: "Sign in to monitor your social feeds and access your legal vault.",
      register_title: "Create Your Account",
      register_subtitle: "Join CyberShield AI to detect threats and protect your digital space.",
      tab_login: "Sign In",
      tab_register: "Create Account",
      label_fullname: "Full Name",
      label_email: "Email Address",
      label_password: "Password",
      forgot_pw: "Forgot password?",
      pw_hint: "6–12 characters: uppercase (A-Z), lowercase (a-z), number (0-9) & special symbol (!@#$%).",
      keep_signed_in: "Keep me signed in on this device",
      cta_login: "Sign In to CyberShield",
      cta_register: "Create CyberShield Account",
      or_continue: "or continue with",
      msg_name_req: "Please enter your full name.",
      msg_email_req: "Please enter a valid email address.",
      msg_pw_req: "Please enter your password (6–12 characters).",
      msg_login_ok: "Signed in successfully!",
      msg_register_ok: "Account created successfully!",
      msg_forgot: "Password reset instructions have been sent.",
      msg_sso: "Continuing with Google..."
    },
    my: {
      back_home: "← ပင်မစာမျက်နှာသို့",
      theme_light: "အလင်း",
      theme_dark: "အမှောင်",
      portal_label: "လုံခြုံသော ဝင်ရောက်ခွင့်စနစ်",
      login_title: "ပြန်လည်ကြိုဆိုပါသည်",
      login_subtitle: "သင့်လူမှုကွန်ရက်များကို စောင့်ကြည့်ရန်နှင့် ဥပဒေရေးရာ အချက်အလက်များကို ကြည့်ရှုရန် အကောင့်ဝင်ပါ။",
      register_title: "အကောင့်အသစ် ဖွင့်ရန်",
      register_subtitle: "ဆိုက်ဘာခြိမ်းခြောက်မှုများကို ကာကွယ်ရန် CyberShield AI တွင် အကောင့်ဖွင့်ပါ။",
      tab_login: "အကောင့်ဝင်ရန်",
      tab_register: "အကောင့်ဖွင့်ရန်",
      label_fullname: "အမည်အပြည့်အစုံ",
      label_email: "အီးမေးလ်လိပ်စာ",
      label_password: "စကားဝှက်",
      forgot_pw: "စကားဝှက် မေ့နေပါသလား?",
      pw_hint: "စာလုံး ၆ လုံးမှ ၁၂ လုံးအတွင်း៖ စာလုံးကြီး (A-Z)၊ စာလုံးသေး (a-z)၊ ဂဏန်း (0-9) နှင့် သင်္ကေတ (!@#$%) ပါဝင်ရမည်။",
      keep_signed_in: "ဤစက်တွင် အကောင့်ဝင်ထားလျက် ဆက်ထားမည်",
      cta_login: "CyberShield သို့ ဝင်ရန်",
      cta_register: "အကောင့်အသစ် ဖန်တီးရန်",
      or_continue: "သို့မဟုတ် ဖြင့် ဆက်သွားရန်",
      msg_name_req: "ကျေးဇူးပြု၍ သင့်အမည်အပြည့်အစုံကို ထည့်သွင်းပါ။",
      msg_email_req: "ကျေးဇူးပြု၍ မှန်ကန်သော အီးမေးလ်လိပ်စာ ထည့်သွင်းပါ။",
      msg_pw_req: "ကျေးဇူးပြု၍ စကားဝှက် (၆ လုံးမှ ၁၂ လုံး) ထည့်သွင်းပါ။",
      msg_login_ok: "အကောင့်ဝင်ခြင်း အောင်မြင်ပါသည်။",
      msg_register_ok: "အကောင့်ဖွင့်ခြင်း အောင်မြင်ပါသည်။",
      msg_forgot: "စကားဝှက်ပြန်လည်သတ်မှတ်ရန် အချက်အလက်များ ပို့ပြီးပါပြီ။",
      msg_sso: "Google ဖြင့် ဆက်သွားနေပါသည်..."
    }
  };

  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const fullNameGroup = document.getElementById("fullNameGroup");
  const fullNameInput = document.getElementById("fullName");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const eyeToggle = document.getElementById("eyeToggle");
  const submitCtaText = document.getElementById("submitCtaText");
  const loginForm = document.getElementById("loginForm");
  const statusBox = document.getElementById("statusBox");
  const authTitle = document.getElementById("authTitle");
  const authSubtitle = document.getElementById("authSubtitle");
  const forgotPasswordLink = document.getElementById("forgotPasswordLink");
  const themeToggleBtn = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const themeLabel = document.getElementById("themeLabel");

  let currentMode = "login";
  let currentLang = "en";
  let currentTheme = "dark";
  let isSubmitting = false;

  function t(key) {
    return (translations[currentLang] && translations[currentLang][key]) || translations.en[key] || "";
  }

  function showStatus(type, message) {
    statusBox.className = "status-box " + type;
    statusBox.textContent = message;
  }

  function clearStatus() {
    statusBox.className = "status-box";
    statusBox.textContent = "";
  }

  function updateThemeButtonLabel() {
    if (!themeIcon || !themeLabel) return;
    if (currentTheme === "light") {
      themeIcon.className = "bi bi-moon-stars-fill";
      themeLabel.textContent = t("theme_dark");
    } else {
      themeIcon.className = "bi bi-sun-fill";
      themeLabel.textContent = t("theme_light");
    }
  }

  function applyTheme(theme) {
    currentTheme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", currentTheme);
    updateThemeButtonLabel();
    try {
      localStorage.setItem("cybershield_theme", currentTheme);
    } catch (e) {}
  }

  function setMode(mode) {
    currentMode = mode === "register" ? "register" : "login";
    clearStatus();

    const isRegister = currentMode === "register";
    if (tabLogin) {
      tabLogin.classList.toggle("active", !isRegister);
      tabLogin.setAttribute("aria-selected", String(!isRegister));
    }
    if (tabRegister) {
      tabRegister.classList.toggle("active", isRegister);
      tabRegister.setAttribute("aria-selected", String(isRegister));
    }
    if (fullNameGroup) {
      fullNameGroup.classList.toggle("hidden", !isRegister);
    }
    if (authTitle) {
      authTitle.textContent = isRegister ? t("register_title") : t("login_title");
    }
    if (authSubtitle) {
      authSubtitle.textContent = isRegister ? t("register_subtitle") : t("login_subtitle");
    }
    if (submitCtaText) {
      submitCtaText.textContent = isRegister ? t("cta_register") : t("cta_login");
    }
  }

  function setLanguage(lang) {
    currentLang = lang === "my" ? "my" : "en";
    document.documentElement.lang = currentLang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key === "login_title" || key === "login_subtitle" || key === "cta_login") return;
      const val = t(key);
      if (val) el.textContent = val;
    });

    setMode(currentMode);
    updateThemeButtonLabel();

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === currentLang);
    });

    try {
      localStorage.setItem("cybershield_lang", currentLang);
    } catch (e) {}
  }

  if (tabLogin) {
    tabLogin.addEventListener("click", () => setMode("login"));
  }

  if (tabRegister) {
    tabRegister.addEventListener("click", () => setMode("register"));
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      setLanguage(btn.getAttribute("data-lang"));
    });
  });

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", (e) => {
      e.preventDefault();
      applyTheme(currentTheme === "dark" ? "light" : "dark");
    });
  }

  if (eyeToggle && passwordInput) {
    eyeToggle.addEventListener("click", () => {
      passwordInput.type = passwordInput.type === "password" ? "text" : "password";
    });
  }

  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener("click", (e) => {
      e.preventDefault();
      showStatus("success", t("msg_forgot"));
    });
  }

  document.querySelectorAll(".sso-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      showStatus("success", t("msg_sso"));
    });
  });

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;
      clearStatus();

      const isRegister = currentMode === "register";
      const fullNameVal = fullNameInput ? fullNameInput.value.trim() : "";

      if (isRegister && !fullNameVal) {
        showStatus("error", t("msg_name_req"));
        return;
      }

      const emailVal = emailInput ? emailInput.value.trim() : "";
      if (!emailVal || !emailVal.includes("@")) {
        showStatus("error", t("msg_email_req"));
        return;
      }

      const pwVal = passwordInput ? passwordInput.value : "";
      if (pwVal.length < 6 || pwVal.length > 12) {
        showStatus("error", t("msg_pw_req"));
        return;
      }

      isSubmitting = true;
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { fullName: fullNameVal, email: emailVal, password: pwVal, keepSignedIn: true }
        : { email: emailVal, password: pwVal, keepSignedIn: true };

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.ok) {
          let errMsg = isRegister ? "Could not create account." : "Invalid email or password.";
          if (data.error === "email_exists") {
            errMsg = currentLang === "my"
              ? "ဤအီးမေးလ်ဖြင့် အကောင့်ဖွင့်ပြီးသား ဖြစ်ပါသည်။"
              : "This email is already registered.";
          } else if (data.error === "invalid_email") {
            errMsg = t("msg_email_req");
          } else if (data.error === "invalid_password") {
            errMsg = t("msg_pw_req");
          } else if (data.error === "full_name_required") {
            errMsg = t("msg_name_req");
          }
          showStatus("error", errMsg);
          isSubmitting = false;
          if (submitBtn) submitBtn.disabled = false;
          return;
        }

        showStatus("success", isRegister ? t("msg_register_ok") : t("msg_login_ok"));
        window.location.href = data.redirect_url || "/dashboard";
      } catch (err) {
        console.error("Auth error:", err);
        showStatus(
          "error",
          currentLang === "my"
            ? "ဆာဗာသို့ ချိတ်ဆက်၍ မရပါ။"
            : "Unable to reach server. Please try again."
        );
        isSubmitting = false;
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  try {
    currentLang = localStorage.getItem("cybershield_lang") || "en";
    currentTheme = localStorage.getItem("cybershield_theme") || "dark";
  } catch (e) {
    currentLang = "en";
    currentTheme = "dark";
  }

  applyTheme(currentTheme);
  setLanguage(currentLang);

  const params = new URLSearchParams(window.location.search);
  if (params.get("mode") === "register") {
    setMode("register");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const translations = {
    en: {
      nav_home: "Home",
      nav_about: "About Us",
      nav_features: "Features",
      nav_how: "How It Works",
      nav_legal: "Legal Support",
      nav_login: "Login",
      theme_light: "Light",
      theme_dark: "Dark",

      // Home
      hero_eyebrow: "AI-POWERED SOCIAL MEDIA SAFETY",
      hero_h2_main: "Intelligent Cyber Threats",
      hero_h2_gold: "Detection And Reporting System",
      hero_desc: "Detect harmful content, get legal support, and stay safe in the digital world.",
      btn_start: "Get Started",
      btn_learn: "Learn More",
      how_title: "How It Works",
      how_desc: "Submit suspicious text or screenshots, get AI threat classification, and review legal & safety guidance.",
      legal_title: "Legal Support",
      legal_desc: "Access relevant Myanmar legal sections, evidence preservation steps, and structured reporting guidance.",
      modal_title: "CyberShield AI Demo",
      modal_heading: "Stay Safe Online",
      modal_body: "CyberShield AI helps detect harmful content and provides digital safety support.",

      // About Us
      about_eyebrow: "ABOUT CYBERSHIELD AI",
      about_h1: "Protecting the Digital World with AI Intelligence",
      about_hero_desc: "Building a safer digital environment through intelligent technology, advanced threat detection and responsible digital protection.",
      about_discover_btn: "Discover More",
      about_visual_sub: "Intelligent Digital Protection",
      who_label: "WHO WE ARE",
      who_title: "Your Digital Safety is Our Priority",
      who_p1: "CyberShield AI is an AI-powered digital safety system designed to detect and analyze harmful online activities.",
      who_p2: "The system focuses on identifying cyberbullying, harassment, online scams and misinformation through intelligent technologies.",
      who_p3: "Our goal is to help users understand potential online threats, assess their severity and access relevant legal information and guidance.",
      who_highlight: "Promoting a safer and more responsible digital world.",
      purpose_label: "OUR PURPOSE",
      purpose_title: "Mission & Vision",
      purpose_sub: "The principles that guide our digital protection system.",
      mission_title: "Our Mission",
      mission_desc: "To use artificial intelligence to identify online threats, analyze harmful content and help users protect themselves from digital risks through accessible and intelligent technology.",
      vision_title: "Our Vision",
      vision_desc: "To create a safer, more trustworthy and responsible digital environment where everyone can interact online with greater awareness and confidence.",
      services_label: "OUR SERVICES",
      services_title: "What We Do",
      services_sub: "Smart solutions designed to improve online safety.",
      srv1_title: "AI Threat Detection",
      srv1_desc: "Detect harmful online activities and potential digital threats using AI.",
      srv2_title: "Content Analysis",
      srv2_desc: "Analyze text and digital content to identify harmful or suspicious information.",
      srv3_title: "Severity Assessment",
      srv3_desc: "Evaluate detected threats and classify their potential severity levels.",
      srv4_title: "Legal Support",
      srv4_desc: "Provide relevant legal information, guidance and report-related support.",
      values_label: "WHAT WE BELIEVE IN",
      values_title: "Our Core Values",
      values_sub: "The values behind every step toward digital safety.",
      val1_title: "Safety",
      val1_desc: "Prioritizing user protection and digital security.",
      val2_title: "Privacy",
      val2_desc: "Respecting and protecting users' personal information.",
      val3_title: "Justice",
      val3_desc: "Encouraging responsible responses to online abuse.",
      val4_title: "Innovation",
      val4_desc: "Using advanced technology to improve digital protection.",
      contact_label: "GET IN TOUCH",
      contact_title: "Contact Us",
      contact_sub: "Have questions or need assistance? We are here to help you.",
      connect_title: "Let's Connect",
      connect_desc: "Feel free to contact us for questions, feedback or support related to CyberShield AI.",
      email_label: "Email Address",
      loc_label: "Location",
      loc_val: "Myanmar",
      sup_label: "Our Support",
      sup_val: "CyberShield AI Support Team",
      msg_form_title: "Send Us a Message",
      lbl_name: "Your Name",
      ph_name: "Enter your name",
      lbl_email: "Email Address",
      ph_email: "Enter your email",
      lbl_subject: "Subject",
      ph_subject: "Enter subject",
      lbl_message: "Message",
      ph_message: "Write your message...",
      btn_send: "Send Message",
      footer_desc: "Intelligent protection for a safer digital world.",
      footer_rights: "All Rights Reserved.",

      // Features
      feat_eyebrow: "OUR PROTECTION SYSTEM",
      feat_h1: "Advanced Cyber Threat Detection",
      feat_sub: "Protecting users from harmful online activities through intelligent AI-powered technology.",
      btn_see_more: "See More",
      f1_title: "Cyberbullying",
      f1_desc: "Detect online bullying, abusive messages and harmful communication.",
      f1_badge: "AI Detection",
      f1_det_title: "Cyberbullying Detection",
      f1_li1: "Detect insulting and abusive messages.",
      f1_li2: "Identify repeated online bullying.",
      f1_li3: "Analyze harmful comments and posts.",
      f1_li4: "Detect public humiliation.",
      f1_li5: "Analyze bullying severity levels.",
      f2_title: "Harassment",
      f2_desc: "Identify threats, sexual harassment and inappropriate interactions.",
      f2_badge: "Threat Analysis",
      f2_det_title: "Types of Harassment",
      f2_sub1_title: "01. Online Harassment",
      f2_sub1_li1: "Detect threatening messages.",
      f2_sub1_li2: "Identify repeated unwanted contact.",
      f2_sub1_li3: "Analyze intimidation and targeted abuse.",
      f2_sub1_li4: "Detect online stalking behavior.",
      f2_sub2_title: "02. Sexual Harassment",
      f2_sub2_li1: "Identify sexually inappropriate messages.",
      f2_sub2_li2: "Detect unwanted sexual comments.",
      f2_sub2_li3: "Analyze sexually threatening language.",
      f2_sub2_li4: "Identify inappropriate online interactions.",
      f3_title: "Online Scam",
      f3_desc: "Identify phishing messages, suspicious links and fraudulent content.",
      f3_badge: "Scam Detection",
      f3_det_title: "Online Scam Detection",
      f3_li1: "Detect phishing messages and links.",
      f3_li2: "Identify suspicious online offers.",
      f3_li3: "Analyze fake account activities.",
      f3_li4: "Recognize fraudulent messages.",
      f3_li5: "Provide scam risk analysis.",
      f4_title: "Misinformation",
      f4_desc: "Analyze misleading information and potentially false online content.",
      f4_badge: "Content Analysis",
      f4_det_title: "Misinformation Detection",
      f4_li1: "Analyze suspicious news content.",
      f4_li2: "Identify misleading statements.",
      f4_li3: "Detect potentially manipulated information.",
      f4_li4: "Analyze text and image-based content.",
      f4_li5: "Provide AI-based content analysis."
    },
    my: {
      nav_home: "ပင်မ",
      nav_about: "ကျွန်ုပ်တို့အကြောင်း",
      nav_features: "ဝန်ဆောင်မှုများ",
      nav_how: "လုပ်ဆောင်ပုံ",
      nav_legal: "ဥပဒေအကူအညီ",
      nav_login: "ဝင်ရန်",
      theme_light: "အလင်း",
      theme_dark: "အမှောင်",

      // Home
      hero_eyebrow: "AI လူမှုကွန်ရက် လုံခြုံရေး",
      hero_h2_main: "စမတ်ကျသော ဆိုက်ဘာခြိမ်းခြောက်မှု",
      hero_h2_gold: "ထောက်လှမ်းရေးနှင့် တိုင်ကြားမှုစနစ်",
      hero_desc: "အန္တရာယ်ရှိသော အကြောင်းအရာများကို ဖော်ထုတ်ပါ၊ ဥပဒေအကူအညီရယူပါ၊ ဒစ်ဂျစ်တယ်လောကတွင် လုံခြုံစွာ နေထိုင်ပါ။",
      btn_start: "စတင်ရန်",
      btn_learn: "ပိုမိုသိရှိရန်",
      how_title: "လုပ်ဆောင်ပုံ",
      how_desc: "သံသယဖြစ်ဖွယ် စာသား သို့မဟုတ် screenshot များကို တင်သွင်းပြီး AI ခြိမ်းခြောက်မှု ခွဲခြားမှုနှင့် ဥပဒေ/လုံခြုံရေး လမ်းညွှန်ချက်များကို ရယူပါ။",
      legal_title: "ဥပဒေအကူအညီ",
      legal_desc: "သက်ဆိုင်ရာ မြန်မာဥပဒေပုဒ်မများ၊ သက်သေထိန်းသိမ်းနည်းများနှင့် တိုင်ကြားမှုလမ်းညွှန်ချက်များကို ကြည့်ရှုနိုင်ပါသည်။",
      modal_title: "CyberShield AI အကြောင်း",
      modal_heading: "အွန်လိုင်းတွင် လုံခြုံစွာ နေထိုင်ပါ",
      modal_body: "CyberShield AI သည် အန္တရာယ်ရှိသော အကြောင်းအရာများကို ဖော်ထုတ်ပြီး ဒစ်ဂျစ်တယ်လုံခြုံရေးနှင့် ဥပဒေအကူအညီများကို ပေးပါသည်။",

      // About Us
      about_eyebrow: "CYBERSHIELD AI အကြောင်း",
      about_h1: "AI နည်းပညာဖြင့် ဒစ်ဂျစ်တယ်လောကကို ကာကွယ်ခြင်း",
      about_hero_desc: "စမတ်ကျသော နည်းပညာ၊ ဆိုက်ဘာခြိမ်းခြောက်မှု ဖော်ထုတ်ခြင်းနှင့် တာဝန်ယူမှုရှိသော ကာကွယ်မှုများဖြင့် ပိုမိုလုံခြုံသော ဒစ်ဂျစ်တယ်ပတ်ဝန်းကျင်ကို တည်ဆောက်ခြင်း။",
      about_discover_btn: "ပိုမိုလေ့လာရန်",
      about_visual_sub: "စမတ်ကျသော ဒစ်ဂျစ်တယ် ကာကွယ်မှု",
      who_label: "ကျွန်ုပ်တို့ မည်သူနည်း",
      who_title: "သင့်ဒစ်ဂျစ်တယ် လုံခြုံရေးသည် ကျွန်ုပ်တို့၏ ဦးစားပေးဖြစ်သည်",
      who_p1: "CyberShield AI သည် အွန်လိုင်းပေါ်ရှိ အန္တရာယ်ရှိသော လုပ်ဆောင်ချက်များကို ထောက်လှမ်းပြီး ခွဲခြားစိစစ်ပေးသည့် AI နည်းပညာသုံး လုံခြုံရေးစနစ် ဖြစ်ပါသည်။",
      who_p2: "ဆိုက်ဘာအနိုင်ကျင့်မှု (Cyberbullying)၊ နှောင့်ယှက်မှု (Harassment)၊ အွန်လိုင်းလိမ်လည်မှု (Scam) နှင့် သတင်းမှားများကို ဖော်ထုတ်ရန် အဓိကထား လုပ်ဆောင်ပါသည်။",
      who_p3: "အသုံးပြုသူများအနေဖြင့် ဖြစ်နိုင်ခြေရှိသော ခြိမ်းခြောက်မှုများကို သိရှိနားလည်ပြီး ပြင်းထန်မှုအဆင့်နှင့် သက်ဆိုင်ရာ ဥပဒေအချက်အလက်၊ လမ်းညွှန်ချက်များကို လွယ်ကူစွာ ရယူနိုင်ရန် ရည်ရွယ်ပါသည်။",
      who_highlight: "ပိုမိုလုံခြုံပြီး တာဝန်ယူမှုရှိသော ဒစ်ဂျစ်တယ်လောကကို မြှင့်တင်ခြင်း။",
      purpose_label: "ကျွန်ုပ်တို့၏ ရည်ရွယ်ချက်",
      purpose_title: "မစ်ရှင် နှင့် မျှော်မှန်းချက်",
      purpose_sub: "ကျွန်ုပ်တို့၏ ဒစ်ဂျစ်တယ်ကာကွယ်ရေးစနစ်ကို လမ်းညွှန်သည့် အခြေခံမူများ။",
      mission_title: "ကျွန်ုပ်တို့၏ မစ်ရှင်",
      mission_desc: "ဉာဏ်ရည်တုနည်းပညာ (AI) ကို အသုံးပြု၍ အွန်လိုင်းခြိမ်းခြောက်မှုများကို ဖော်ထုတ်ရန်၊ အန္တရာယ်ရှိသော အကြောင်းအရာများကို ခွဲခြားစိစစ်ရန်နှင့် အသုံးပြုသူများ မိမိကိုယ်ကို ကာကွယ်နိုင်စေရန် ကူညီပေးပါသည်။",
      vision_title: "ကျွန်ုပ်တို့၏ မျှော်မှန်းချက်",
      vision_desc: "လူတိုင်း အွန်လိုင်းတွင် ပိုမိုသတိပြုမိပြီး ယုံကြည်စိတ်ချစွာ ဆက်သွယ်အသုံးပြုနိုင်သည့် လုံခြုံပြီး ယုံကြည်ရသော ဒစ်ဂျစ်တယ်ပတ်ဝန်းကျင်တစ်ခု ဖန်တီးရန် ဖြစ်ပါသည်။",
      services_label: "ကျွန်ုပ်တို့၏ ဝန်ဆောင်မှုများ",
      services_title: "ကျွန်ုပ်တို့ လုပ်ဆောင်ချက်များ",
      services_sub: "အွန်လိုင်းလုံခြုံရေးကို ပိုမိုကောင်းမွန်စေရန် စီစဉ်ထားသော စမတ်ဖြေရှင်းချက်များ။",
      srv1_title: "AI ခြိမ်းခြောက်မှု ဖော်ထုတ်ခြင်း",
      srv1_desc: "AI ကို အသုံးပြု၍ အန္တရာယ်ရှိသော အွန်လိုင်းလုပ်ဆောင်ချက်နှင့် ခြိမ်းခြောက်မှုများကို ဖော်ထုတ်ပါသည်။",
      srv2_title: "အကြောင်းအရာ ခွဲခြားစိစစ်ခြင်း",
      srv2_desc: "စာသားနှင့် ဒစ်ဂျစ်တယ် အကြောင်းအရာများကို ခွဲခြားစိစစ်ပြီး သံသယဖြစ်ဖွယ် အချက်အလက်များကို ရှာဖွေပါသည်။",
      srv3_title: "ပြင်းထန်မှု အဆင့်သတ်မှတ်ခြင်း",
      srv3_desc: "တွေ့ရှိရသော ခြိမ်းခြောက်မှုများကို တိုင်းတာပြီး ဖြစ်နိုင်ခြေရှိသော ပြင်းထန်မှုအဆင့်များကို ခွဲခြားပါသည်။",
      srv4_title: "ဥပဒေအကူအညီ",
      srv4_desc: "သက်ဆိုင်ရာ ဥပဒေအချက်အလက်များ၊ လမ်းညွှန်ချက်များနှင့် တိုင်ကြားမှုဆိုင်ရာ အထောက်အကူများကို ပေးပါသည်။",
      values_label: "ကျွန်ုပ်တို့ ယုံကြည်သည့် တန်ဖိုးများ",
      values_title: "အဓိက တန်ဖိုးများ",
      values_sub: "ဒစ်ဂျစ်တယ်လုံခြုံရေးအတွက် ခြေလှမ်းတိုင်း၏ နောက်ကွယ်မှ တန်ဖိုးများ။",
      val1_title: "လုံခြုံရေး",
      val1_desc: "အသုံးပြုသူများ၏ ကာကွယ်မှုနှင့် ဒစ်ဂျစ်တယ်လုံခြုံရေးကို ဦးစားပေးခြင်း။",
      val2_title: "ကိုယ်ရေးလုံခြုံမှု",
      val2_desc: "အသုံးပြုသူများ၏ ကိုယ်ရေးအချက်အလက်များကို လေးစားကာကွယ်ခြင်း။",
      val3_title: "တရားမျှတမှု",
      val3_desc: "အွန်လိုင်းအနိုင်ကျင့် နှောင့်ယှက်မှုများအပေါ် တာဝန်သိစွာ တုံ့ပြန်မှုကို အားပေးခြင်း။",
      val4_title: "ဆန်းသစ်တီထွင်မှု",
      val4_desc: "ဒစ်ဂျစ်တယ်ကာကွယ်မှုကို တိုးတက်စေရန် အဆင့်မြင့်နည်းပညာများ အသုံးပြုခြင်း။",
      contact_label: "ဆက်သွယ်ရန်",
      contact_title: "ကျွန်ုပ်တို့ကို ဆက်သွယ်ပါ",
      contact_sub: "မေးခွန်းများ သို့မဟုတ် အကူအညီလိုအပ်ပါက ကျွန်ုပ်တို့ ကူညီရန် အသင့်ရှိပါသည်။",
      connect_title: "ချိတ်ဆက်ကြပါစို့",
      connect_desc: "CyberShield AI နှင့် ပတ်သက်သော မေးခွန်းများ၊ အကြံပြုချက်များ သို့မဟုတ် အကူအညီများအတွက် ဆက်သွယ်နိုင်ပါသည်။",
      email_label: "အီးမေးလ်လိပ်စာ",
      loc_label: "တည်နေရာ",
      loc_val: "မြန်မာနိုင်ငံ",
      sup_label: "အကူအညီအဖွဲ့",
      sup_val: "CyberShield AI ပံ့ပိုးကူညီရေးအဖွဲ့",
      msg_form_title: "မက်ဆေ့ချ် ပေးပို့ရန်",
      lbl_name: "သင့်အမည်",
      ph_name: "သင့်အမည်ကို ထည့်ပါ",
      lbl_email: "အီးမေးလ်လိပ်စာ",
      ph_email: "သင့်အီးမေးလ်ကို ထည့်ပါ",
      lbl_subject: "အကြောင်းအရာ",
      ph_subject: "ခေါင်းစဉ် ထည့်ပါ",
      lbl_message: "မက်ဆေ့ချ်",
      ph_message: "သင့်မက်ဆေ့ချ်ကို ရေးပါ...",
      btn_send: "မက်ဆေ့ချ် ပို့မည်",
      footer_desc: "ပိုမိုလုံခြုံသော ဒစ်ဂျစ်တယ်လောကအတွက် စမတ်ကျသော ကာကွယ်မှု။",
      footer_rights: "မူပိုင်ခွင့်အားလုံး ရယူပြီး။",

      // Features
      feat_eyebrow: "ကျွန်ုပ်တို့၏ ကာကွယ်ရေးစနစ်",
      feat_h1: "အဆင့်မြင့် ဆိုက်ဘာခြိမ်းခြောက်မှု ဖော်ထုတ်ခြင်း",
      feat_sub: "ဉာဏ်ရည်တုနည်းပညာ (AI) ဖြင့် အန္တရာယ်ရှိသော အွန်လိုင်းလုပ်ဆောင်ချက်များမှ အသုံးပြုသူများကို ကာကွယ်ပေးခြင်း။",
      btn_see_more: "ပိုကြည့်ရန်",
      f1_title: "ဆိုက်ဘာအနိုင်ကျင့်မှု",
      f1_desc: "အွန်လိုင်းအနိုင်ကျင့်မှုများ၊ စော်ကားနှောင့်ယှက်သည့် မက်ဆေ့ချ်များနှင့် အန္တရာယ်ရှိသော ဆက်သွယ်မှုများကို ဖော်ထုတ်ပါသည်။",
      f1_badge: "AI ဖော်ထုတ်မှု",
      f1_det_title: "ဆိုက်ဘာအနိုင်ကျင့်မှု ဖော်ထုတ်ခြင်း",
      f1_li1: "စော်ကားပြီး ရိုင်းစိုင်းသော မက်ဆေ့ချ်များကို ဖော်ထုတ်ခြင်း။",
      f1_li2: "ထပ်ခါတလဲလဲ အွန်လိုင်းအနိုင်ကျင့်မှုများကို သိရှိခြင်း။",
      f1_li3: "အန္တရာယ်ရှိသော မှတ်ချက်များနှင့် ပို့စ်များကို ခွဲခြားစိစစ်ခြင်း။",
      f1_li4: "အများရှေ့တွင် ဂုဏ်သိက္ခာထိခိုက်စေမှုများကို ဖော်ထုတ်ခြင်း။",
      f1_li5: "အနိုင်ကျင့်မှု ပြင်းထန်မှုအဆင့်များကို ခွဲခြားခြင်း။",
      f2_title: "နှောင့်ယှက်မှု",
      f2_desc: "ခြိမ်းခြောက်မှုများ၊ လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်မှုများနှင့် မသင့်လျော်သော ဆက်ဆံမှုများကို ဖော်ထုတ်ပါသည်။",
      f2_badge: "ခြိမ်းခြောက်မှု ခွဲခြားစိစစ်ခြင်း",
      f2_det_title: "နှောင့်ယှက်မှု အမျိုးအစားများ",
      f2_sub1_title: "၀၁။ အွန်လိုင်း နှောင့်ယှက်မှု",
      f2_sub1_li1: "ခြိမ်းခြောက်သည့် မက်ဆေ့ချ်များကို ဖော်ထုတ်ခြင်း။",
      f2_sub1_li2: "မလိုလားအပ်သော ဆက်သွယ်မှု ထပ်ခါတလဲလဲပြုလုပ်ခြင်းကို သိရှိခြင်း။",
      f2_sub1_li3: "ခြောက်လှန့်မှုနှင့် ပစ်မှတ်ထား နှောင့်ယှက်မှုများကို စိစစ်ခြင်း။",
      f2_sub1_li4: "အွန်လိုင်းနောက်ယောင်ခံ နှောင့်ယှက်မှု အပြုအမူများကို ဖော်ထုတ်ခြင်း။",
      f2_sub2_title: "၀၂။ လိင်ပိုင်းဆိုင်ရာ နှောင့်ယှက်မှု",
      f2_sub2_li1: "လိင်ပိုင်းဆိုင်ရာ မသင့်လျော်သော မက်ဆေ့ချ်များကို ဖော်ထုတ်ခြင်း။",
      f2_sub2_li2: "မလိုလားအပ်သော လိင်ပိုင်းဆိုင်ရာ မှတ်ချက်များကို သိရှိခြင်း။",
      f2_sub2_li3: "လိင်ပိုင်းဆိုင်ရာ ခြိမ်းခြောက်သည့် စကားလုံးများကို ခွဲခြားစိစစ်ခြင်း။",
      f2_sub2_li4: "မသင့်လျော်သော အွန်လိုင်းဆက်ဆံမှုများကို ဖော်ထုတ်ခြင်း။",
      f3_title: "အွန်လိုင်းလိမ်လည်မှု",
      f3_desc: "Phishing မက်ဆေ့ချ်များ၊ သံသယဖြစ်ဖွယ် လင့်ခ်များနှင့် လိမ်လည်မှု အကြောင်းအရာများကို ဖော်ထုတ်ပါသည်။",
      f3_badge: "လိမ်လည်မှု ဖော်ထုတ်ခြင်း",
      f3_det_title: "အွန်လိုင်းလိမ်လည်မှု ဖော်ထုတ်ခြင်း",
      f3_li1: "Phishing မက်ဆေ့ချ်များနှင့် လင့်ခ်များကို ဖော်ထုတ်ခြင်း။",
      f3_li2: "သံသယဖြစ်ဖွယ် အွန်လိုင်းကမ်းလှမ်းချက်များကို သိရှိခြင်း။",
      f3_li3: "အကောင့်အတု လုပ်ဆောင်ချက်များကို ခွဲခြားစိစစ်ခြင်း။",
      f3_li4: "လိမ်လည်မှု မက်ဆေ့ချ်များကို မှတ်သားဖော်ထုတ်ခြင်း။",
      f3_li5: "လိမ်လည်ခံရနိုင်ခြေ (Scam Risk) ခွဲခြားမှုပေးခြင်း။",
      f4_title: "သတင်းမှားများ",
      f4_desc: "လမ်းလွဲစေသော အချက်အလက်များနှင့် မှားယွင်းနိုင်သော အွန်လိုင်းအကြောင်းအရာများကို ခွဲခြားစိစစ်ပါသည်။",
      f4_badge: "အကြောင်းအရာ ခွဲခြားစိစစ်ခြင်း",
      f4_det_title: "သတင်းမှား ဖော်ထုတ်ခြင်း",
      f4_li1: "သံသယဖြစ်ဖွယ် သတင်းအကြောင်းအရာများကို ခွဲခြားစိစစ်ခြင်း။",
      f4_li2: "လမ်းလွဲစေသော ဖော်ပြချက်များကို သိရှိခြင်း။",
      f4_li3: "ပြုပြင်ပြောင်းလဲထားနိုင်ဖွယ်ရှိသော အချက်အလက်များကို ဖော်ထုတ်ခြင်း။",
      f4_li4: "စာသားနှင့် ပုံပါ အကြောင်းအရာများကို စိစစ်ခြင်း။",
      f4_li5: "AI အခြေပြု အကြောင်းအရာ ခွဲခြားမှုပေးခြင်း။"
    }
  };

  let currentLang = "en";
  let currentTheme = "dark";

  const themeToggleBtn = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const themeLabel = document.getElementById("themeLabel");

  function updateThemeButtonLabel() {
    if (!themeIcon || !themeLabel) return;
    if (currentTheme === "light") {
      themeIcon.className = "bi bi-moon-stars-fill";
      themeLabel.textContent = translations[currentLang].theme_dark;
    } else {
      themeIcon.className = "bi bi-sun-fill";
      themeLabel.textContent = translations[currentLang].theme_light;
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

  function applyLanguage(lang) {
    currentLang = lang === "my" ? "my" : "en";
    const dict = translations[currentLang];
    document.documentElement.lang = currentLang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (dict[key]) {
        el.setAttribute("placeholder", dict[key]);
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === currentLang);
    });

    updateThemeButtonLabel();

    try {
      localStorage.setItem("cybershield_lang", currentLang);
    } catch (e) {}
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      applyLanguage(btn.getAttribute("data-lang"));
    });
  });

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", (e) => {
      e.preventDefault();
      applyTheme(currentTheme === "dark" ? "light" : "dark");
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
  applyLanguage(currentLang);

  const watchDemoBtn = document.getElementById("watchDemo");
  const demoModalEl = document.getElementById("demoModal");
  if (watchDemoBtn && demoModalEl && window.bootstrap) {
    const demoModal = new bootstrap.Modal(demoModalEl);
    watchDemoBtn.addEventListener("click", () => {
      demoModal.show();
    });
  }
});

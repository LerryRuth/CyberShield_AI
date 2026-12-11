import asyncio
from datetime import datetime
import html
from io import BytesIO
import os
import re
import sys
from typing import Any, Dict, List


def _clean_text(val: Any) -> str:
    if val is None:
        return ""
    text = str(val).replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _format_steps_for_pdf(text: str) -> str:
    if not text:
        return ""
    s = _clean_text(text)
    s = re.sub(r"(?:^|\n|\s+)([၀-၉0-9]+\s*(?:။|\.))(?=\s|\S)", r"\n\n\1", s)
    s = re.sub(r"\n{3,}", "\n\n", s).strip()
    return s


def _format_law_line(law: Dict[str, Any], lang: str = "my") -> str:
    if not isinstance(law, dict):
        return ""
    if lang == "my":
        law_name = _clean_text(law.get("law_name_my") or law.get("law_name_en") or "")
        sec_title = _clean_text(law.get("section_title_my") or law.get("section_title_en") or "")
        sec_num = _clean_text(law.get("section_number") or "")
        sec_label = f"ပုဒ်မ {sec_num}" if sec_num else ""
    else:
        law_name = _clean_text(law.get("law_name_en") or law.get("law_name_my") or "")
        sec_title = _clean_text(law.get("section_title_en") or law.get("section_title_my") or "")
        sec_num = _clean_text(law.get("section_number") or "")
        sec_label = f"Section {sec_num}" if sec_num else ""
    return " — ".join([p for p in (law_name, sec_label, sec_title) if p])


def _get_severity_label(category: str, is_threat: bool, confidence: Any, lang: str = "my") -> str:
    cat_l = (category or "").strip().lower()
    conf_val = None
    if confidence is not None:
        try:
            conf_val = float(confidence)
            if conf_val > 1.0:
                conf_val = conf_val / 100.0
        except Exception:
            conf_val = None

    if not is_threat or cat_l in ("safe", "safety", "normal", "none"):
        return "ဘေးကင်း (Safe)" if lang == "my" else "Safe"

    if any(k in cat_l for k in ("scam", "fraud", "phish", "bull", "threat", "coerce", "dox")):
        if conf_val is not None and conf_val < 0.65:
            return "အလယ်အလတ် (Medium)" if lang == "my" else "Medium"
        return "မြင့်မား (High)" if lang == "my" else "High"

    if conf_val is not None and conf_val >= 0.85:
        return "မြင့်မား (High)" if lang == "my" else "High"
    return "အလယ်အလတ် (Medium)" if lang == "my" else "Medium"


def _get_evidence_steps(lang: str = "my") -> List[str]:
    if lang == "my":
        return [
            "၁။ မူရင်း Screenshot နှင့် Screen Recording များကို မပြင်ဆင်ဘဲ (edit/crop မလုပ်ဘဲ) မူရင်းဖိုင်အတိုင်း သိမ်းဆည်းပါ။",
            "၂။ ခြိမ်းခြောက်သူ သို့မဟုတ် လိမ်လည်သူ၏ အကောင့်အမည်၊ Profile URL / Link၊ User ID၊ ဖုန်းနံပါတ် သို့မဟုတ် ငွေလွှဲမှတ်တမ်း (Transaction ID / Receipt) များကို မှတ်တမ်းယူပါ။",
            "၃။ စကားပြောမှတ်တမ်း (Chat history) သို့မဟုတ် ပို့စ်လင့်ခ်များကို မပျောက်ပျက်စေရန် အချိန်နှင့်တစ်ပြေးညီ မှတ်တမ်းတင်ထားပါ။",
            "၄။ ဖိုင်များကို လုံခြုံသော နေရာ (cloud သို့မဟုတ် external drive) တွင် backup ခွဲသိမ်းထားပါ။",
        ]
    return [
        "1. Keep original screenshots and screen recordings unedited (avoid cropping or altering metadata).",
        "2. Record the sender's account name, Profile URL/link, User ID, phone number, or payment/transaction reference details.",
        "3. Preserve chat logs, message timestamps, and post URLs before content is deleted or accounts are deactivated.",
        "4. Store a backup copy in a safe location so digital evidence remains intact.",
    ]


def _get_reporting_steps(category: str, lang: str = "my") -> List[str]:
    cat_l = (category or "").strip().lower()
    if lang == "my":
        steps = [
            "၁။ အသုံးပြုနေသော လူမှုကွန်ရက် သို့မဟုတ် Messaging Platform (Facebook, Messenger, Telegram, TikTok, Viber စသည်) ၏ In-App Report / Block လုပ်ဆောင်ချက်ကို အသုံးပြု၍ သက်ဆိုင်ရာ အကောင့် သို့မဟုတ် အကြောင်းအရာကို တိုင်ကြားပြီး Block ပြုလုပ်ပါ။",
            "၂။ ငွေကြေး သို့မဟုတ် OTP / ကိုယ်ရေးအချက်အလက် ပါဝင်ပတ်သက်ခဲ့ပါက သက်ဆိုင်ရာ ဘဏ် သို့မဟုတ် Mobile Money ဝန်ဆောင်မှုအဖွဲ့ထံ ချက်ချင်း ဆက်သွယ်၍ အကောင့်/လွှဲပြောင်းမှု လုံခြုံရေး အရေးယူမှု ရယူပါ။",
            "၃။ အကောင့်လုံခြုံရေး (Password, Two-Factor Authentication - 2FA, Recovery Email/Phone) များကို ချက်ချင်း ပြန်လည်စစ်ဆေးပြီး လိုအပ်ပါက ပြောင်းလဲပါ။",
            "၄။ တရားဝင် တိုင်ကြားမှု သို့မဟုတ် အကူအညီ ရယူလိုပါက စုဆောင်းထားသော သက်သေများ (SHA-256 ပါဝင်သော မှတ်တမ်း၊ screenshot၊ link၊ transaction slip) နှင့်အတူ သက်ဆိုင်ရာ ဥပဒေအကူအညီ သို့မဟုတ် တာဝန်ရှိ အဖွဲ့အစည်းများထံ ဆက်သွယ်တိုင်ကြားပါ။",
        ]
        if "scam" in cat_l or "fraud" in cat_l or "phish" in cat_l:
            steps.insert(
                1,
                "၁.က။ ငွေလွှဲခဲ့ပြီးဖြစ်ပါက Transaction ID၊ လွှဲပြောင်းသည့် အချိန်နှင့် လက်ခံသူ အချက်အလက်များကို သီးခြား စာရင်းပြုစု၍ သက်ဆိုင်ရာ ငွေကြေးဝန်ဆောင်မှုထံ အမြန်ဆုံး အကြောင်းကြားပါ။",
            )
        return steps

    steps = [
        "1. Use the platform's built-in Report and Block tools (Facebook, Messenger, Telegram, TikTok, Viber, etc.) to report the abusive/fraudulent account or post.",
        "2. If financial details, OTPs, or payments are involved, contact your bank or mobile money provider immediately to protect your account.",
        "3. Strengthen account security by updating passwords and enabling Two-Factor Authentication (2FA).",
        "4. When escalating to legal aid or relevant authorities/support channels, prepare your collected evidence (this report with SHA-256 hash, unedited screenshots, URLs, and receipts).",
    ]
    if "scam" in cat_l or "fraud" in cat_l or "phish" in cat_l:
        steps.insert(
            1,
            "1a. If money was transferred, document the transaction ID, timestamp, and recipient details immediately and notify the payment provider.",
        )
    return steps


def _render_html_report(payload: Dict[str, Any], lang: str = "my") -> str:
    is_my = lang == "my"
    report_code = _clean_text(payload.get("report_code") or payload.get("result_id") or "")
    if not report_code:
        report_code = f"CS-{datetime.now().strftime('%Y%m%d-%H%M%S')}"

    generated_at = _clean_text(payload.get("generated_at") or datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    category = _clean_text(payload.get("category") or "Unknown")
    is_threat = bool(payload.get("is_threat", False))

    conf_val = payload.get("confidence")
    conf_pct = _clean_text(payload.get("confidence_pct") or "")
    if not conf_pct and conf_val is not None:
        try:
            fval = float(conf_val)
            conf_pct = f"{round(fval * 100)}%" if fval <= 1.0 else f"{round(fval)}%"
        except Exception:
            conf_pct = "N/A"

    severity = _get_severity_label(category, is_threat, conf_val, "my" if is_my else "en")
    input_type = _clean_text(payload.get("input_type") or "text")
    source_platform = _clean_text(payload.get("source_platform") or ("မဖော်ပြထားပါ" if is_my else "Not specified"))
    incident_time = _clean_text(payload.get("incident_time") or ("မဖော်ပြထားပါ" if is_my else "Not specified"))
    suspect_info = _clean_text(payload.get("suspect_info") or ("မဖော်ပြထားပါ" if is_my else "Not specified"))
    evidence_filename = _clean_text(payload.get("evidence_filename") or "")
    evidence_sha256 = _clean_text(payload.get("evidence_sha256") or "")

    status_val = (
        ("ခြိမ်းခြောက်မှု တွေ့ရှိသည် (Threat)" if is_threat else "ဘေးကင်းသည် (Safe)")
        if is_my
        else ("Threat Detected" if is_threat else "Safe / No Threat")
    )

    meta_rows: List[List[str]] = [
        ["အစီရင်ခံစာ အမှတ် (Report ID)" if is_my else "Report ID", report_code],
        ["ထုတ်ပေးသည့် အချိန် (Generated)" if is_my else "Generated At", generated_at],
        ["အမျိုးအစား (Category)" if is_my else "Category", category],
        ["အန္တရာယ် အဆင့် (Severity)" if is_my else "Severity Level", severity],
        ["ခြိမ်းခြောက်မှု အခြေအနေ (Status)" if is_my else "Threat Status", status_val],
        ["ယုံကြည်မှုနှုန်း (Confidence)" if is_my else "Confidence", conf_pct or "N/A"],
        ["ထည့်သွင်းမှု အမျိုးအစား (Input Type)" if is_my else "Input Type", input_type],
        ["Platform / ရင်းမြစ် (Source)" if is_my else "Source Platform", source_platform],
        ["ဖြစ်ပွားချိန် (Incident Time)" if is_my else "Incident Timeframe", incident_time],
        ["သံသယဖြစ်ဖွယ် အကောင့်/လင့်ခ်" if is_my else "Suspect Account / Link", suspect_info],
    ]

    if evidence_filename:
        meta_rows.append([
            "သက်သေ ဖိုင်အမည် (Evidence File)" if is_my else "Evidence Filename",
            evidence_filename,
        ])
    if evidence_sha256:
        meta_rows.append([
            "သက်သေ SHA-256 Hash" if is_my else "Evidence SHA-256",
            evidence_sha256,
        ])

    table_rows_html = "".join(
        f"<tr><th>{html.escape(k)}</th><td>{html.escape(v)}</td></tr>"
        for k, v in meta_rows
    )

    raw_text = _clean_text(payload.get("raw_text") or "")
    ocr_text = _clean_text(payload.get("ocr_extracted_text") or "")
    content_parts = []
    if raw_text:
        prefix = "စာသား៖ " if is_my else "Input Text: "
        content_parts.append(f"<p><strong>{html.escape(prefix)}</strong>{html.escape(raw_text).replace(chr(10), '<br/>')}</p>")
    if ocr_text:
        prefix = "OCR စာသား៖ " if is_my else "OCR Extracted Text: "
        content_parts.append(f"<p><strong>{html.escape(prefix)}</strong>{html.escape(ocr_text).replace(chr(10), '<br/>')}</p>")
    content_html = "".join(content_parts)

    laws: List[Dict[str, Any]] = []
    if isinstance(payload.get("laws"), list) and payload["laws"]:
        laws = [x for x in payload["laws"] if isinstance(x, dict)]
    elif isinstance(payload.get("law_section"), dict):
        laws = [payload["law_section"]]

    laws_blocks = []
    for idx, law in enumerate(laws, start=1):
        label = _format_law_line(law, "my" if is_my else "en") or _format_law_line(law, "en")
        desc = _clean_text(
            (law.get("description_my") or law.get("description_en"))
            if is_my
            else (law.get("description_en") or law.get("description_my"))
        )
        punish = _clean_text(
            (law.get("punishment_my") or law.get("punishment_en"))
            if is_my
            else (law.get("punishment_en") or law.get("punishment_my"))
        )
        item_html = ""
        if label:
            item_html += f"<div><strong>{idx}. {html.escape(label)}</strong></div>"
        if desc:
            item_html += f"<div>{html.escape(desc).replace(chr(10), '<br/>')}</div>"
        if punish:
            p_label = "ပြစ်ဒဏ် — " if is_my else "Penalty — "
            item_html += f"<div><em>{html.escape(p_label)}{html.escape(punish)}</em></div>"
        if item_html:
            laws_blocks.append(f"<div class='block-item'>{item_html}</div>")
    laws_html = "".join(laws_blocks)

    guidelines: List[Dict[str, Any]] = []
    if isinstance(payload.get("guidelines"), list) and payload["guidelines"]:
        guidelines = [x for x in payload["guidelines"] if isinstance(x, dict)]
    elif isinstance(payload.get("guideline"), dict):
        guidelines = [payload["guideline"]]

    guide_blocks = []
    for g in guidelines:
        g_title = _clean_text(
            (g.get("title_my") or g.get("title") or g.get("title_en"))
            if is_my
            else (g.get("title_en") or g.get("title") or g.get("title_my"))
        )
        g_desc = _format_steps_for_pdf(
            (g.get("description_my") or g.get("description") or g.get("description_en"))
            if is_my
            else (g.get("description_en") or g.get("description") or g.get("description_my"))
        )
        item_html = ""
        if g_title:
            item_html += f"<div><strong>{html.escape(g_title)}</strong></div>"
        if g_desc:
            item_html += f"<div>{html.escape(g_desc).replace(chr(10), '<br/>')}</div>"
        if item_html:
            guide_blocks.append(f"<div class='block-item'>{item_html}</div>")
    guidelines_html = "".join(guide_blocks)

    evidence_html = "<br/>".join(
        html.escape(step) for step in _get_evidence_steps("my" if is_my else "en")
    )
    reporting_html = "<br/>".join(
        html.escape(step) for step in _get_reporting_steps(category, "my" if is_my else "en")
    )

    report_title = (
        "CyberShield AI — ခြိမ်းခြောက်မှု စစ်ဆေးမှု အစီရင်ခံစာ"
        if is_my
        else "CyberShield AI — Threat Scan & Evidence Report"
    )
    subtitle_text = (
        "AI ခွဲခြားစစ်ဆေးချက်၊ သက်သေထိန်းသိမ်းမှု၊ သက်ဆိုင်ရာ ဥပဒေနှင့် တိုင်ကြား/ကာကွယ်ရေး လမ်းညွှန်"
        if is_my
        else "AI threat classification, evidence integrity metadata, applicable legal sections, and response guidance."
    )
    sec1_title = "၁။ စစ်ဆေးခဲ့သော အကြောင်းအရာ (Analyzed Content)" if is_my else "1. Analyzed Content"
    sec2_title = "၂။ သက်ဆိုင်ရာ ဥပဒေပြဋ္ဌာန်းချက်များ (Relevant Laws)" if is_my else "2. Relevant Legal Sections"
    sec3_title = "၃။ ဘေးကင်းရေး လမ်းညွှန်ချက်များ (Safety Guidelines)" if is_my else "3. Recommended Safety Guidelines"
    sec4_title = "၄။ သက်သေ အထောက်အထား စုဆောင်းထိန်းသိမ်းနည်း (Evidence Collection)" if is_my else "4. Evidence Collection & Preservation"
    sec5_title = "၅။ တိုင်ကြားမှုနှင့် တုံ့ပြန်ဆောင်ရွက်နည်း လမ်းညွှန် (Reporting & Response)" if is_my else "5. Reporting & Response Steps"

    disclaimer_text = (
        "မှတ်ချက် / Disclaimer: ဤအစီရင်ခံစာသည် CyberShield AI စနစ်မှ အလိုအလျောက် ခွဲခြားစစ်ဆေးထားသော မှတ်တမ်းသာ ဖြစ်ပြီး အပြီးသတ် တရားဝင် ဥပဒေအကြံဉာဏ် (Legal Advice) မဟုတ်ပါ။"
        if is_my
        else "Disclaimer: This report is generated automatically by CyberShield AI for informational and documentation purposes only and does not constitute formal legal advice."
    )

    return f"""<!DOCTYPE html>
<html lang="{html.escape(lang)}">
<head>
<meta charset="utf-8">
<style>
  @page {{
    size: A4;
    margin: 15mm 15mm 18mm 15mm;
  }}
  body {{
    font-family: "Myanmar Text", "Noto Sans Myanmar", "Padauk", "DejaVu Sans", Arial, sans-serif;
    color: #111827;
    font-size: 10pt;
    line-height: 1.65;
    margin: 0;
    padding: 0;
  }}
  h1 {{
    font-size: 15pt;
    line-height: 1.4;
    color: #0F172A;
    margin: 0 0 4px 0;
  }}
  .subtitle {{
    font-size: 9.5pt;
    color: #475569;
    margin: 0 0 12px 0;
  }}
  table {{
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 12px;
  }}
  th, td {{
    border: 0.75pt solid #CBD5E1;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
    word-break: break-word;
    font-size: 9.5pt;
  }}
  th {{
    width: 35%;
    background-color: #F1F5F9;
    font-weight: 600;
    color: #0F172A;
  }}
  h2 {{
    font-size: 11pt;
    line-height: 1.45;
    color: #1E293B;
    margin: 12px 0 6px 0;
    border-bottom: 0.75pt solid #E2E8F0;
    padding-bottom: 3px;
  }}
  p, .block-item {{
    margin: 0 0 8px 0;
    word-break: break-word;
  }}
  .disclaimer {{
    margin-top: 12px;
    font-size: 8.8pt;
    line-height: 1.55;
    color: #475569;
  }}
</style>
</head>
<body>
  <h1>{html.escape(report_title)}</h1>
  <div class="subtitle">{html.escape(subtitle_text)}</div>
  <table>
    <tbody>
      {table_rows_html}
    </tbody>
  </table>
  {f"<h2>{html.escape(sec1_title)}</h2>{content_html}" if content_html else ""}
  {f"<h2>{html.escape(sec2_title)}</h2>{laws_html}" if laws_html else ""}
  {f"<h2>{html.escape(sec3_title)}</h2>{guidelines_html}" if guidelines_html else ""}
  <h2>{html.escape(sec4_title)}</h2>
  <p>{evidence_html}</p>
  <h2>{html.escape(sec5_title)}</h2>
  <p>{reporting_html}</p>
  <div class="disclaimer">{html.escape(disclaimer_text)}</div>
</body>
</html>"""


def _build_reportlab_fallback_pdf(payload: Dict[str, Any], lang: str = "my") -> bytes:
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.pdfgen import canvas

    font_name = "Helvetica"
    for path in (
        r"C:\Windows\Fonts\mmrtext.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        "/usr/share/fonts/truetype/noto/NotoSansMyanmar-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if os.path.exists(path):
            try:
                pdfmetrics.registerFont(TTFont("CyberPDFUnicode", path))
                font_name = "CyberPDFUnicode"
                break
            except Exception:
                continue

    buf = BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    _, height = A4
    y = height - 48
    c.setFont(font_name, 13)
    c.drawString(48, y, "CyberShield AI - Scan Report")
    y -= 24
    c.setFont(font_name, 10)

    lines = [
        f"Report ID: {_clean_text(payload.get('report_code') or payload.get('result_id') or 'N/A')}",
        f"Category: {_clean_text(payload.get('category') or 'Unknown')}",
        f"Status: {'Threat' if payload.get('is_threat') else 'Safe'}",
        f"Source: {_clean_text(payload.get('source_platform') or 'Not specified')}",
        f"Incident Time: {_clean_text(payload.get('incident_time') or 'Not specified')}",
        f"Suspect: {_clean_text(payload.get('suspect_info') or 'Not specified')}",
        f"Text: {_clean_text(payload.get('raw_text') or payload.get('ocr_extracted_text') or '')[:300]}",
    ]
    for line in lines:
        if y < 60:
            c.showPage()
            y = height - 48
            c.setFont(font_name, 10)
        c.drawString(48, y, line)
        y -= 16

    c.save()
    return buf.getvalue()


async def _html_to_pdf_bytes_async(html_str: str, report_code: str) -> bytes:
    from playwright.async_api import async_playwright

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        try:
            page = await browser.new_page()
            await page.set_content(html_str, wait_until="networkidle")
            pdf_bytes = await page.pdf(
                format="A4",
                print_background=True,
                display_header_footer=True,
                header_template="<div></div>",
                footer_template=(
                    f'<div style="width:100%;font-size:8pt;color:#64748B;padding:0 15mm;'
                    f'display:flex;justify-content:space-between;">'
                    f'<span>CyberShield AI  |  ID: {html.escape(report_code)}</span>'
                    f'<span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>'
                    f'</div>'
                ),
            )
            return pdf_bytes or b""
        finally:
            await browser.close()


def _run_async_in_fresh_loop(coro) -> bytes:
    if sys.platform.startswith("win"):
        try:
            asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
        except Exception:
            pass
    loop = asyncio.new_event_loop()
    try:
        asyncio.set_event_loop(loop)
        return loop.run_until_complete(coro)
    finally:
        loop.close()


def build_scan_report_pdf_bytes(payload: Dict[str, Any], lang: str = "my") -> bytes:
    """Generate a comprehensive PDF report for a scan / detection result."""
    clean_lang = "my" if lang == "my" else "en"
    report_code = _clean_text(payload.get("report_code") or payload.get("result_id") or "")
    if not report_code:
        report_code = f"CS-{datetime.now().strftime('%Y%m%d-%H%M%S')}"

    html_str = _render_html_report(payload, lang=clean_lang)

    try:
        try:
            running_loop = asyncio.get_running_loop()
        except RuntimeError:
            running_loop = None

        if running_loop and running_loop.is_running():
            import concurrent.futures

            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
                pdf_bytes = pool.submit(
                    _run_async_in_fresh_loop,
                    _html_to_pdf_bytes_async(html_str, report_code),
                ).result()
        else:
            pdf_bytes = _run_async_in_fresh_loop(
                _html_to_pdf_bytes_async(html_str, report_code)
            )

        if isinstance(pdf_bytes, (bytes, bytearray)) and len(pdf_bytes) > 100:
            return bytes(pdf_bytes)
        raise RuntimeError("Playwright returned empty PDF bytes.")
    except Exception as err:
        print(f"[PDF Warning] Playwright failed ({err}), falling back to ReportLab.")
        fallback_bytes = _build_reportlab_fallback_pdf(payload, lang=clean_lang)
        if isinstance(fallback_bytes, (bytes, bytearray)) and len(fallback_bytes) > 100:
            return bytes(fallback_bytes)
        raise RuntimeError(f"Failed to generate PDF bytes: {err}") from err
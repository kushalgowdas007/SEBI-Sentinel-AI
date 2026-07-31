export const demoUrls = [
  { url: "http://sbi-kyc-verify-login.xyz/update?otp=required", label: "Phishing URL" },
  { url: "https://sebi-investor-claim.top/bonus", label: "Phishing URL" },
  { url: "http://bit.ly/demat-unlock-now", label: "Phishing URL" },
  { url: "https://secure-nsdl-wallet-check.click/login", label: "Phishing URL" },
  { url: "http://192.168.22.14/ipo-allotment/verify", label: "Phishing URL" },
  { url: "https://www.sebi.gov.in/investors.html", label: "Safe URL" },
  { url: "https://investor.sebi.gov.in/", label: "Safe URL" },
  { url: "https://www.nseindia.com/invest", label: "Safe URL" },
  { url: "https://www.bseindia.com/investors.html", label: "Safe URL" },
  { url: "https://www.rbi.org.in/commonperson/English/Scripts/rbikehtahai.aspx", label: "Safe URL" },
];

export const demoEmails = [
  {
    label: "Phishing Email",
    sender: "alerts@sbi-verify-kyc.com",
    subject: "Urgent KYC verification required",
    content:
      "Your demat account will be blocked within 24 hours. Verify your account immediately and share OTP at http://bit.ly/kyc-verify.",
    attachments: ["kyc_form.zip"],
  },
  {
    label: "Phishing Email",
    sender: "ipo@sebi-bonus.top",
    subject: "IPO allotment guaranteed",
    content:
      "Congratulations. IPO allotment guaranteed with assured profit. Pay processing fee now and confirm your details.",
    attachments: ["allotment_receipt.pdf"],
  },
  {
    label: "Phishing Email",
    sender: "support@nsdl-secure-wallet.click",
    subject: "Wallet unlock request",
    content:
      "Your NSDL wallet is locked. Login password and one time password are required to unlock your profile.",
    attachments: [],
  },
  {
    label: "Phishing Email",
    sender: "tips@multibagger-club.live",
    subject: "Double your money this week",
    content:
      "Join our WhatsApp group for insider tip, guaranteed return, and risk-free profit. Limited time offer.",
    attachments: ["portfolio.xlsm"],
  },
  {
    label: "Phishing Email",
    sender: "verify@cdsl-update.work",
    subject: "Demat account update",
    content:
      "Update KYC immediately. Account will be blocked unless you confirm your card number, CVV, and netbanking details.",
    attachments: [],
  },
  {
    label: "Safe Email",
    sender: "newsletter@examplebroker.com",
    subject: "Monthly portfolio statement",
    content:
      "Your monthly statement is available in the official app. No action is required from this email.",
    attachments: ["statement.pdf"],
  },
  {
    label: "Safe Email",
    sender: "updates@nseindia.com",
    subject: "Investor education webinar",
    content:
      "Register for an investor education webinar through the official exchange website. We will never ask for OTP.",
    attachments: [],
  },
  {
    label: "Safe Email",
    sender: "support@bseindia.com",
    subject: "Ticket resolved",
    content:
      "Your support ticket has been resolved. Visit the official portal directly if you need more information.",
    attachments: [],
  },
  {
    label: "Safe Email",
    sender: "help@mutualfunds.example",
    subject: "SIP reminder",
    content:
      "This is a scheduled reminder for your SIP. Please review details inside the official application.",
    attachments: [],
  },
  {
    label: "Safe Email",
    sender: "alerts@sebi.gov.in",
    subject: "Investor awareness update",
    content:
      "SEBI investor awareness material is available on the official website. Do not share OTP or passwords with anyone.",
    attachments: [],
  },
];

export const demoAdvertisements = [
  {
    label: "Fake Advertisement",
    fileName: "guaranteed_return_whatsapp_group.png",
    ocrText: "Guaranteed return. Join WhatsApp group. Free tips. Share OTP to verify KYC.",
  },
  {
    label: "Fake Advertisement",
    fileName: "double_money_telegram_offer.jpg",
    ocrText: "Double money in 7 days. Telegram premium calls. Assured profit and zero risk.",
  },
  {
    label: "Fake Advertisement",
    fileName: "sebi_bonus_claim.png",
    ocrText: "SEBI bonus claim open now. Pay registration fee to unlock investor reward.",
  },
  {
    label: "Fake Advertisement",
    fileName: "ipo_allotment_guaranteed.jpg",
    ocrText: "IPO allotment guaranteed. Send demat details and payment screenshot immediately.",
  },
  {
    label: "Fake Advertisement",
    fileName: "kyc_unlock_offer.png",
    ocrText: "KYC blocked. Verify account and share one time password to restore access.",
  },
  {
    label: "Legitimate Advertisement",
    fileName: "investor_awareness_webinar.png",
    ocrText: "Investor awareness webinar. Learn risk management through the official portal.",
  },
  {
    label: "Legitimate Advertisement",
    fileName: "mutual_fund_education.jpg",
    ocrText: "Mutual fund education session. Market investments are subject to risk.",
  },
  {
    label: "Legitimate Advertisement",
    fileName: "exchange_holiday_notice.png",
    ocrText: "Exchange holiday notice. Check official website for settlement schedule.",
  },
  {
    label: "Legitimate Advertisement",
    fileName: "cyber_safety_campaign.jpg",
    ocrText: "Never share OTP, password, or CVV. Verify links before opening.",
  },
  {
    label: "Legitimate Advertisement",
    fileName: "portfolio_review_reminder.png",
    ocrText: "Quarterly portfolio review reminder. Consult registered investment advisers only.",
  },
];

export const suspiciousTerms = [
  "urgent",
  "blocked",
  "verify",
  "kyc",
  "otp",
  "guaranteed",
  "assured profit",
  "double money",
  "risk-free",
  "whatsapp",
  "telegram",
  "cvv",
  "password",
  "processing fee",
];

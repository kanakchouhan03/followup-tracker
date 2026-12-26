# 🥗 FollowUp Tracker – Health Coach Lead Manager

Instagram ad → WhatsApp pe aayi leads ko track karne ke liye: kisko call kiya, kiska follow-up kab hai, aur ready-made / AI-generated WhatsApp messages. Kai coaches apne-apne login se use kar sakte hain.

## Features
- **Login / Logout**: pehla account Admin (owner) banta hai. Admin, **Team** menu se baaki coaches ke account banata hai.
  - Coach ko sirf apni leads dikhti hain. Admin ko sabki dikhti hain, aur wo leads dusre coach ko assign kar sakta hai.
- **Lead tracker**: naam, phone, age, height, weight, target weight, BMI (auto), health problems, goal, status, call done ✓, follow-up date, visit/appointment date, notes, aur activity history.
- **Dashboard filters**: New (call pending) · Today's follow-ups · Overdue (laal mein) · Upcoming · Converted.
- **✅ Log call**: call ka result, agla follow-up date aur note save hota hai, phir seedha message bhejne ka option aata hai.
- **💬 Message generator**: 10 ready templates (welcome, call ke baad confirmation, health summary, appointment confirm, 1 din pehle reminder, usi din ka reminder, call nahi uthaya, follow-up, purani lead, join ke baad). Hinglish / हिंदी / English mein. Naam, date, height, weight, BMI, kitna weight kam karna hai, sab apne aap bhar jaata hai → **Copy** ya **Open in WhatsApp**. Apne templates bhi save kar sakte hain (admin unhe sab coaches ke saath share kar sakta hai).
- **🤖 AI Assistant (side chatbot)**: koi bhi situation likhiye ("lead bol rahi hai price zyada hai", "kal aane wali thi par aayi nahi"), aur custom message turant ready. Lead select karne par AI uski details use karta hai.
- **WhatsApp auto-capture**: WhatsApp Cloud API webhook. Naya message aate hi lead apne aap ban jaati hai (Instagram "Click-to-WhatsApp" ad ki details ke saath), aur unread 🟢 mark ho jaati hai.

## Kaise chalayein (apne computer pe)
1. [Node.js](https://nodejs.org) 20.12 ya usse naya install kariye.
2. Is folder mein terminal kholiye aur chalaiye:
   ```
   npm install
   copy .env.example .env      (Mac/Linux: cp .env.example .env)
   npm start
   ```
3. Browser mein **http://localhost:3000** kholiye. Pehli baar aapse admin account banwaya jayega.

### AI Assistant – free tareeke
- **Bina kisi key ke**: chatbot "🆓 Free offline mode" mein chalta hai. Aap jo situation likhte hain (reminder, nahi aayi, price zyada, reply nahi, health summary…), uske hisaab se lead ki details ke saath ready message banta hai. "aur ek" likhne par dusra version milta hai.
- **Free asli AI (Gemini)**: [aistudio.google.com/apikey](https://aistudio.google.com/apikey) se free key banaiye, `.env` mein `GEMINI_API_KEY=` ke aage daaliye, aur server restart kariye. Free limit khatam hone par chatbot apne aap offline mode pe chala jaata hai.
  - **Privacy**: free Gemini ka data Google apne products improve karne mein use kar sakta hai. Isliye lead ka naam, umar, city, height, weight, BMI, health problems, goal, plan, notes aur activity Gemini ko nahi bheje jaate. Gemini [Name], [Weight] jaisi jagah chhodta hai aur app khud bharta hai. Gender, status, follow-up/appointment dates aur "call kaisa laga" jaate hain, aur chat mein aap jo khud likhte hain wo bhi jaata hai.

### Paid AI (Claude), optional
`.env` file mein `ANTHROPIC_API_KEY=` ke aage apni key daaliye. Key [console.anthropic.com](https://console.anthropic.com) se milegi (ye claude.ai subscription se alag hai, aur API ka bill usage ke hisaab se aata hai). Agar is computer pe `ant auth login` pehle se kiya hua hai, to key ki zaroorat nahi. Uske baad server restart kariye.
AI model **Claude Opus 5.5** use hota hai. Messages chhote hote hain, isliye effort "low" rakha hai, taaki reply jaldi aaye.

## Dusre coaches ke liye + WhatsApp webhook: server online rakhna
Localhost sirf aapke computer pe chalta hai. Baaki coaches tabhi use kar payenge, aur WhatsApp leads tabhi aayengi, jab app internet pe ho:
- **Option A (aasaan hosting)**: [Render](https://render.com) / [Railway](https://railway.app) jaisi kisi service pe deploy kariye. Start command `npm start` hai. `.env` wale variables unke dashboard mein daaliye. Ek **persistent disk** lagaiye aur `DB_FILE` ko us disk ke path pe set kariye, warna restart pe data mit jayega.
- **Option B (testing)**: `ngrok http 3000` se ek public URL mil jayega.

### WhatsApp connect karna (har coach apna number jod sakta hai)
1. [developers.facebook.com](https://developers.facebook.com/apps) → App banaiye → **WhatsApp** product add kariye → business number jodiye.
2. WhatsApp → Configuration → Webhook:
   - Callback URL: `https://AAPKA-DOMAIN/webhook/whatsapp`
   - Verify token: wahi word jo `.env` mein `WHATSAPP_VERIFY_TOKEN` mein likha hai
   - **messages** field subscribe kariye
3. `.env` mein `WHATSAPP_APP_SECRET` daaliye (App → Settings → Basic). Isse fake requests block hoti hain.
4. App mein **Settings** kholiye aur us number ka **Phone Number ID** daaliye. Us number ki leads usi coach ke paas jayengi. Jo number kisi coach se juda nahi hai, uski leads Admin ke paas jaati hain.

> Note: WhatsApp Business **App** wala number Cloud API se tabhi judta hai jab Meta ka "coexistence" onboarding use ho. Webhook set na ho tab bhi aap leads **+ Add Lead** se daal sakte hain. Messages "Open in WhatsApp" button se aapke normal WhatsApp mein khulte hain.

## Data
Saara data `data/db.json` mein save hota hai. Iska backup rakhte rahiye. Passwords encrypted (scrypt hash) form mein save hote hain.

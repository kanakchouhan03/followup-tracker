# 🥗 FollowUp Tracker – Health Coach Lead Manager

Instagram ad → WhatsApp pe aayi leads ko track karne ke liye: kisko call kiya, kiska follow-up kab hai, aur ready-made / AI-generated WhatsApp messages. Kai coaches apne-apne login se use kar sakte hain.

## Features
- **Login / Logout**: pehla account Admin (owner) banta hai. Admin, **Team** menu se baaki coaches ke account banata hai.
  - Coach ko sirf apni leads dikhti hain. Admin ko sabki dikhti hain, aur wo leads dusre coach ko assign kar sakta hai.
- **Lead tracker**: naam, phone, age, height, weight, target weight, BMI (auto), health problems, goal, status, call done ✓, follow-up date, visit/appointment date, notes, aur activity history.
- **Dashboard filters**: New (call pending) · Today's follow-ups · Overdue (laal mein) · Upcoming · Converted.
- **🔑 Google login**: "Google se continue kariye" se sign up / login, naam aur email apne aap.
- **📅 Google Calendar**: har coach apna Google Calendar jod sakta hai; follow-up aur appointment phone pe notification ke saath aate hain (neeche setup dekhiye).
- **🔔 Reminder (free)**: din mein teen baar (subah 10, dopahar 2, shaam 6) app batata hai ki kiska follow-up baaki hai. Upar **Reminder** button on karne par computer ka notification bhi aata hai. App browser ke kisi tab mein khula hona chahiye.
- **⚠️ Duplicate number**: wahi number dobara daalne par app batata hai ki wo kiski list mein hai. Number +91, 0 ya space ke saath likha ho tab bhi pakda jaata hai. Zaroori ho to phir bhi save kar sakte hain.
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
- **Option A (free hosting): Render + MongoDB Atlas.** Render ke free plan pe files restart pe mit jaati hain, isliye data MongoDB Atlas (free) mein rakha jaata hai:
  1. [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) pe free **M0** cluster banaiye (region: Mumbai). **Database Access** mein ek user banaiye (Autogenerate password). **Network Access** mein `0.0.0.0/0` allow kariye (Render ka IP badalta rehta hai, isliye suraksha password se hoti hai). **Connect → Drivers** se connection link copy kariye.
  2. Purana data online le jaana hai? Link ko is computer ki `.env` mein `MONGODB_URI=` ke aage daaliye aur `node import-to-mongo.js` chalaiye. Phir `.env` se wo line hata dijiye, warna yahan ka app bhi online data badlega.
  3. [Render](https://render.com) → **New → Blueprint** → ye GitHub repo chuniye (`render.yaml` sab set kar deta hai). `MONGODB_URI` mein Atlas ka link daaliye.
  4. Free plan pe app 15 minute khaali rehne par so jaata hai; agli baar khulne mein ~30 second lagte hain. Data pe koi asar nahi.
- **Option B (testing)**: `ngrok http 3000` se ek public URL mil jayega.

### 🔑 Google se login / sign up
Login page pe **Google se continue kariye** button hai. Naya coach isse dabaye to uska naam aur email Google se apne aap aa jaata hai aur Admin ke paas approval ki request jaati hai. Approve hone ke baad wahi button dabakar login ho jaata hai, password ki zaroorat nahi. Jiska account pehle se email-password se bana hai, wo bhi usi email wale Google account se login kar sakta hai. Login ke baad app poochta hai: "Google Calendar jodein?" Google login aur Calendar dono ek hi Google setup se chalte hain (neeche).

### 📅 Google Calendar reminders (free, phone pe notification)
Har coach **Settings → Google Calendar jodiye** dabakar apna Google account jod sakta hai. App uske Google account mein ek alag **FollowUp Tracker** calendar banata hai (baaki calendar na dekhe jaate, na badle jaate) aur usme daalta hai:
- har follow-up aur appointment ka event, 30 minute pehle aur time pe notification ke saath
- har subah 9:30 baje din ka summary ("Aaj 5 follow-up: …")

Phone pe **Google Calendar app** ye notification deta hai. Calendar mein sirf lead ka naam, number aur status jaata hai, health details nahi.

**Ek baar ka setup (Admin):**
1. [console.cloud.google.com](https://console.cloud.google.com) → naya project → **APIs & Services → Library** → **Google Calendar API** → Enable.
2. **Google Auth Platform → Branding**: app name "FollowUp Tracker", apna email. **Audience**: External. **Data access**: scopes `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` (Google login ke liye) aur `.../auth/calendar.app.created` add kariye.
3. **Audience → Publish app** ("In production"). Testing mode mein Google permission 7 din mein khatam kar deta hai. Bina verification ke 100 users tak chalta hai; login pe Google "app verified nahi hai" dikha sakta hai → **Advanced → Go to FollowUp Tracker** dabaiye.
4. **Clients → Create client → Web application**. Authorized redirect URI: `https://AAPKA-DOMAIN/api/google/callback` (computer pe test ke liye `http://localhost:3000/api/google/callback`).
5. Client ID aur Secret ko Render (ya `.env`) mein `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` mein daaliye, aur `APP_URL` mein app ka address. Restart.

### 📱 Phone pe app ki tarah
Phone ke browser mein app kholiye → menu → **Add to Home screen** (iPhone: Share → Add to Home Screen). Icon home screen pe aa jayega aur app poori screen mein khulega.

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
Saara data `data/db.json` mein save hota hai, ya `MONGODB_URI` set ho to MongoDB mein. Passwords encrypted (scrypt hash) form mein save hote hain.

**💾 Backup download**: Admin **Team** menu mein **Backup download** dabakar saara data ek file mein apne computer pe le sakti hain (login sessions aur AI keys usme nahi hote). Hafte mein ek baar le lijiye. Wo file `data/db.json` ki jagah rakh kar ya `import-to-mongo.js` se wapas laayi ja sakti hai.

**Online (MongoDB) mode**: rozana ki copies MongoDB ke `backups` collection mein banti hain (pichhle 30 din). Wapas laane ke liye: Render mein app **Suspend** kariye, `.env` mein `MONGODB_URI` daal kar `node restore-backup.js` chalaiye, phir **Resume**. `reset-password.js` bhi isi tarah chalta hai.

### Automatic backup
- App chalte hi `data/backups` mein us din ki copy ban jaati hai (jaise `db-2026-12-28.json`) aur har ghante update hoti hai. Pichhle 30 din ki copies rehti hain. App band ho to backup nahi banta. **`data` folder delete mat kariye**, backup bhi usi ke andar hai.
- **Data wapas lana**: server band kariye, `restore-backup.bat` chalaiye aur tareekh chuniye. Abhi wala data bhi alag se bach jaata hai.
- **Laptop kharab ho jaye to?** `.env` mein `BACKUP_DIR=` ke aage kisi synced folder (Google Drive / OneDrive) ka path likh dijiye, phir copies wahan banengi. In files mein leads ke naam, number aur health details hain, isliye folder kisi ke saath share mat kariye.

// Ready-made WhatsApp messages. Placeholders get filled from the lead's details:
// {name} {coach} {date} {time} {height} {weight} {target} {toLose} {bmi} {issues} {goal} {age}
window.DEFAULT_TEMPLATES = [
  {
    id: 'welcome',
    title: '👋 Pehla reply (Ad lead)',
    hinglish: `Namaste {name} ji! 🙏
Main {coach} hoon, aapki Health & Nutrition Coach. Instagram pe humari post dekh ke message karne ke liye thank you! 😊

Aapki health journey shuru karne ke liye bas ye details bhej dijiye:
1️⃣ Age
2️⃣ Height & current weight
3️⃣ Koi health problem (thyroid, PCOD, BP, sugar, etc.)
4️⃣ Aapka goal – kitna weight loss / gain karna hai?

Details milte hi hum aapko call karenge. 📞`,
    hindi: `नमस्ते {name} जी! 🙏
मैं {coach} हूँ, आपकी हेल्थ और न्यूट्रिशन कोच। इंस्टाग्राम पर हमारी पोस्ट देखकर मैसेज करने के लिए धन्यवाद! 😊

आपकी हेल्थ जर्नी शुरू करने के लिए बस ये जानकारी भेज दीजिए:
1️⃣ उम्र
2️⃣ हाइट और अभी का वज़न
3️⃣ कोई हेल्थ प्रॉब्लम (थायरॉइड, PCOD, BP, शुगर आदि)
4️⃣ आपका लक्ष्य – कितना वज़न कम / ज़्यादा करना है?

जानकारी मिलते ही हम आपको कॉल करेंगे। 📞`,
    english: `Hello {name}! 🙏
I'm {coach}, your Health & Nutrition Coach. Thank you for reaching out after seeing our post on Instagram! 😊

To get started, please share:
1️⃣ Your age
2️⃣ Height & current weight
3️⃣ Any health concerns (thyroid, PCOD, BP, sugar, etc.)
4️⃣ Your goal – how much weight would you like to lose / gain?

We'll call you as soon as we receive your details. 📞`,
  },
  {
    id: 'after_call',
    title: '📞 Call ke baad – date confirm',
    hinglish: `Hi {name} ji 😊
Abhi aapse baat karke bahut accha laga! 🙏

Jaisa humne discuss kiya:
📅 Aapne *{date}* ko *{time}* baje ka time confirm kiya hai.

Agar koi change ho to please pehle se bata dijiye. Aapki health journey ke liye hum excited hain! 💪
– {coach}`,
    hindi: `नमस्ते {name} जी 😊
अभी आपसे बात करके बहुत अच्छा लगा! 🙏

जैसा हमने बात की:
📅 आपने *{date}* को *{time}* बजे का समय कन्फर्म किया है।

अगर कोई बदलाव हो तो कृपया पहले से बता दीजिए। आपकी हेल्थ जर्नी के लिए हम उत्साहित हैं! 💪
– {coach}`,
    english: `Hi {name} 😊
It was great speaking with you just now! 🙏

As discussed:
📅 You've confirmed *{date}* at *{time}*.

If anything changes, please let us know in advance. We're excited to start your health journey! 💪
– {coach}`,
  },
  {
    id: 'health_summary',
    title: '📋 Health summary (height / weight / BMI)',
    hinglish: `Hi {name} ji,
Aapki health details ka quick summary 📋

📏 Height: {height}
⚖️ Current weight: {weight} kg
📊 BMI: {bmi}
🎯 Target weight: {target} kg
🔻 Aapko lagbhag *{toLose} kg* weight kam karna zaroori hai.
🩺 Health concerns: {issues}

Sahi diet aur guidance ke saath ye bilkul possible hai — bina bhookha rahe! ✅
Aapka personalised plan discuss karne ke liye *{date}* ko *{time}* baje baat karte hain. 😊
– {coach}`,
    hindi: `नमस्ते {name} जी,
आपकी हेल्थ जानकारी का छोटा सा सारांश 📋

📏 हाइट: {height}
⚖️ अभी का वज़न: {weight} किलो
📊 BMI: {bmi}
🎯 लक्ष्य वज़न: {target} किलो
🔻 आपको लगभग *{toLose} किलो* वज़न कम करना ज़रूरी है।
🩺 हेल्थ समस्याएँ: {issues}

सही डाइट और गाइडेंस के साथ ये बिल्कुल संभव है — बिना भूखे रहे! ✅
आपका पर्सनल प्लान डिस्कस करने के लिए *{date}* को *{time}* बजे बात करते हैं। 😊
– {coach}`,
    english: `Hi {name},
Here's a quick summary of your health details 📋

📏 Height: {height}
⚖️ Current weight: {weight} kg
📊 BMI: {bmi}
🎯 Target weight: {target} kg
🔻 You need to lose about *{toLose} kg*.
🩺 Health concerns: {issues}

With the right diet and guidance this is absolutely achievable — without starving! ✅
Let's discuss your personalised plan on *{date}* at *{time}*. 😊
– {coach}`,
  },
  {
    id: 'appt_confirm',
    title: '✅ Appointment confirmation',
    hinglish: `Hi {name} ji 🙏
Aapka consultation *confirm* ho gaya hai ✅

📅 Date: {date}
⏰ Time: {time}

Please time pe available rahiye. Ho sake to apni recent reports (thyroid / sugar / BP etc.) saath rakhiye.
Confirm karne ke liye bas *YES* reply kar dijiye. 👍
– {coach}`,
    hindi: `नमस्ते {name} जी 🙏
आपका कंसल्टेशन *कन्फर्म* हो गया है ✅

📅 तारीख: {date}
⏰ समय: {time}

कृपया समय पर उपलब्ध रहिए। हो सके तो अपनी हाल की रिपोर्ट्स (थायरॉइड / शुगर / BP आदि) साथ रखिए।
कन्फर्म करने के लिए बस *YES* लिखकर भेज दीजिए। 👍
– {coach}`,
    english: `Hi {name} 🙏
Your consultation is *confirmed* ✅

📅 Date: {date}
⏰ Time: {time}

Please be available on time, and keep any recent reports (thyroid / sugar / BP etc.) handy.
Just reply *YES* to confirm. 👍
– {coach}`,
  },
  {
    id: 'reminder_day_before',
    title: '⏰ Reminder – 1 din pehle',
    hinglish: `Hi {name} ji 😊
Ek chhota sa reminder — kal *{date}* ko *{time}* baje aapka consultation hai. 📅

Aapne ye date confirm ki thi, hum aapka wait karenge! 💪
Agar time change karna ho to aaj hi bata dijiye. 🙏
– {coach}`,
    hindi: `नमस्ते {name} जी 😊
एक छोटा सा रिमाइंडर — कल *{date}* को *{time}* बजे आपका कंसल्टेशन है। 📅

आपने ये तारीख कन्फर्म की थी, हम आपका इंतज़ार करेंगे! 💪
अगर समय बदलना हो तो आज ही बता दीजिए। 🙏
– {coach}`,
    english: `Hi {name} 😊
A quick reminder — your consultation is tomorrow, *{date}* at *{time}*. 📅

You confirmed this date and we're looking forward to it! 💪
If you need to reschedule, please let us know today. 🙏
– {coach}`,
  },
  {
    id: 'reminder_same_day',
    title: '☀️ Reminder – aaj ka din',
    hinglish: `Good morning {name} ji ☀️
Yaad dila rahe hain — aaj *{time}* baje aapka session hai. 😊
Hum ready hain aapki health journey shuru karne ke liye! See you soon. 💚
– {coach}`,
    hindi: `सुप्रभात {name} जी ☀️
याद दिला रहे हैं — आज *{time}* बजे आपका सेशन है। 😊
हम आपकी हेल्थ जर्नी शुरू करने के लिए तैयार हैं! जल्द मिलते हैं। 💚
– {coach}`,
    english: `Good morning {name} ☀️
Just a reminder — your session is today at *{time}*. 😊
We're ready to kick off your health journey! See you soon. 💚
– {coach}`,
  },
  {
    id: 'call_back',
    title: '📞 Baad mein baat karne ko bola',
    hinglish: `Namaste {name} ji,

Abhi aapse thodi der baat hui thi, aur aapne baad mein baat karne ke liye kaha tha.

Jaisa tay hua, hum aapko *{date}* ko *{time}* baje call karenge. Agar ye samay aapke liye theek na ho, to kripya apna suvidhajanak samay bata dijiye.

Regards,
{coach}`,
    hindi: `नमस्ते {name} जी,

अभी आपसे थोड़ी देर बात हुई थी, और आपने बाद में बात करने के लिए कहा था।

जैसा तय हुआ, हम आपको *{date}* को *{time}* बजे कॉल करेंगे। अगर ये समय ठीक न हो, तो कृपया अपना सुविधाजनक समय बता दीजिए।

सादर,
{coach}`,
    english: `Hello {name},

Thank you for taking our call earlier — you had asked us to speak later.

As discussed, we will call you on *{date}* at *{time}*. If that time doesn't suit you, please let us know a better time.

Regards,
{coach}`,
  },
  {
    id: 'no_answer',
    title: '📵 Call nahi utha',
    hinglish: `Hi {name} ji 🙏
Humne aapko call kiya tha par baat nahi ho paayi. 📞
Aapke weight loss / health goal ke baare mein baat karni thi.
Aapke liye kaunsa time convenient rahega? Bas time reply kar dijiye, hum usi time call karenge. 😊
– {coach}`,
    hindi: `नमस्ते {name} जी 🙏
हमने आपको कॉल किया था पर बात नहीं हो पाई। 📞
आपके वज़न / हेल्थ लक्ष्य के बारे में बात करनी थी।
आपके लिए कौन सा समय ठीक रहेगा? बस समय लिखकर भेज दीजिए, हम उसी समय कॉल करेंगे। 😊
– {coach}`,
    english: `Hi {name} 🙏
We tried calling you but couldn't connect. 📞
We wanted to talk about your weight loss / health goal.
What time works best for you? Just reply with a time and we'll call you then. 😊
– {coach}`,
  },
  {
    id: 'followup_gentle',
    title: '🔁 Follow-up (jawab nahi aaya)',
    hinglish: `Hi {name} ji 😊
Bas check kar rahe the — kya aapne humari baat ke baare mein socha?
Aapke health goal ke liye jitna jaldi shuru karenge, utna jaldi results dikhenge. 💪
Koi bhi sawal ho to bejhijhak poochiye. 🙏
– {coach}`,
    hindi: `नमस्ते {name} जी 😊
बस जानना चाहते थे — क्या आपने हमारी बात के बारे में सोचा?
आपके हेल्थ लक्ष्य के लिए जितना जल्दी शुरू करेंगे, उतना जल्दी नतीजे दिखेंगे। 💪
कोई भी सवाल हो तो बेझिझक पूछिए। 🙏
– {coach}`,
    english: `Hi {name} 😊
Just checking in — have you had a chance to think about our conversation?
The sooner you start, the sooner you'll see results. 💪
Feel free to ask any questions. 🙏
– {coach}`,
  },
  {
    id: 're_engage',
    title: '💤 Purani lead ko wapas jodna',
    hinglish: `Namaste {name} ji 🙏
Kaafi din ho gaye baat hue! Kaise hain aap?
Aapne pehle weight loss / health ke liye enquiry ki thi. Is mahine hum kuch naye members ke saath personalised plan shuru kar rahe hain.
Kya aap ek chhoti si consultation call ke liye interested hain? Bas *YES* reply kariye. 😊
– {coach}`,
    hindi: `नमस्ते {name} जी 🙏
काफ़ी दिन हो गए बात हुए! आप कैसे हैं?
आपने पहले वज़न / हेल्थ के लिए पूछताछ की थी। इस महीने हम कुछ नए मेंबर्स के साथ पर्सनल प्लान शुरू कर रहे हैं।
क्या आप एक छोटी सी कंसल्टेशन कॉल के लिए इच्छुक हैं? बस *YES* लिखकर भेजिए। 😊
– {coach}`,
    english: `Hello {name} 🙏
It's been a while! How are you?
You had enquired about weight loss / health earlier. This month we're starting personalised plans with a few new members.
Would you be interested in a short consultation call? Just reply *YES*. 😊
– {coach}`,
  },
  {
    id: 'thank_you_joined',
    title: '🎉 Join karne ke baad',
    hinglish: `Congratulations {name} ji! 🎉
Aapne apni health ke liye sabse best decision liya hai. 💚
Aapka plan jaldi share kiya jayega. Roz paani, neend aur diet ka dhyan rakhiye — hum har step pe aapke saath hain! 💪
– {coach}`,
    hindi: `बधाई हो {name} जी! 🎉
आपने अपनी सेहत के लिए सबसे अच्छा फ़ैसला लिया है। 💚
आपका प्लान जल्द शेयर किया जाएगा। रोज़ पानी, नींद और डाइट का ध्यान रखिए — हम हर कदम पर आपके साथ हैं! 💪
– {coach}`,
    english: `Congratulations {name}! 🎉
You've made the best decision for your health. 💚
Your plan will be shared shortly. Take care of your water, sleep and diet every day — we're with you at every step! 💪
– {coach}`,
  },
];

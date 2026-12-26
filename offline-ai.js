// Free, offline "AI" message writer: picks the right situation from what the coach types
// and writes a ready WhatsApp message using the lead's details. No API key, no cost.

const SCENARIOS = [
  { id: 'improve', keys: ['better bana', 'improve', 'aur accha', 'rewrite', 'sudhar'] },
  {
    id: 'no_show',
    keys: ["didn't come", 'did not come', "didn't show", 'did not show', 'no show', 'no-show', 'noshow', 'missed', 'absent', 'nahi pahunch', 'nhi pahunch', 'नहीं आ', 'नहीं पहुँच', 'नहीं पहुंच'],
    // every spelling of "aaye nahi / aye nhi / aayi nahi / nahi aa paaye / aa nahi paye"
    re: /\b(aa?y[eia]{1,2}|aa?i|aa?e|aa?ye)\s+(nahi|nhi|nahin|nai|nahee)\b|\b(nahi|nhi|nahin|nai)\s+(aa?y[eia]{1,2}|aa?i|aa?e)\b|\baa\s+(nahi|nhi|nahin|nai)\s+pa|\b(nahi|nhi|nahin|nai)\s+aa\s+pa|(आ[एईयाये]+|आई|आए|आये)\s*नहीं/,
  },
  { id: 'price', keys: ['price', 'mehenga', 'mehnga', 'mahenga', 'costly', 'expensive', 'fees', 'fee ', 'paisa', 'paise', 'budget', 'discount', 'kitna lagega', 'charges', 'महंगा', 'पैसे', 'फीस'] },
  { id: 'no_answer', keys: ['call nahi utha', 'phone nahi utha', 'call nhi utha', 'not picking', "didn't pick", 'did not pick', 'not answering', 'call cut', 'फोन नहीं उठा', 'कॉल नहीं उठा'] },
  { id: 'no_reply', keys: ['reply nahi', 'reply nhi', 'jawab nahi', 'jawab nhi', 'respond', 'no reply', 'not replying', 'ignore', 'seen kar', 'ghost', 'जवाब नहीं'] },
  { id: 'decision', keys: ['confirm karenge', 'confirm karegi', 'confirm karega', 'confirm karne', 'batayenge', 'batayegi', 'batayega', 'bataenge', 'bata denge', 'decide', 'continue', 'decision', 'बताएंगे', 'बताएँगे', 'कन्फर्म करेंगे'] },
  { id: 'callback', keys: ['baad mein baat', 'baad me baat', 'baad mein call', 'baad me call', 'call back', 'callback', 'busy tha', 'busy thi', 'busy the', 'abhi busy', 'बाद में बात', 'बाद में कॉल'] },
  { id: 'think', keys: ['soch ke', 'sochke', 'sochkar', 'think', 'family se', 'husband', 'pati se', 'puch ke', 'pooch ke', 'baad mein', 'baad me', 'later', 'सोच'] },
  { id: 'reschedule', keys: ['reschedule', 'time badal', 'date badal', 'postpone', 'change kar', 'aage kar'] },
  { id: 'joined', keys: ['join kar', 'joined', 'congrat', 'payment', 'welcome to', 'program start', 'shuru kar diya'] },
  { id: 'festival', keys: ['birthday', 'diwali', 'holi', 'festival', 'new year', 'tyohar', 'त्योहार', 'जन्मदिन'] },
  { id: 'motivation', keys: ['motivat', 'himmat', 'encourage', 'plateau', 'give up', 'chhod', 'demotivat', 'हिम्मत'] },
  { id: 'summary', keys: ['summary', 'bmi', 'health detail', 'weight loss target', 'kitna weight', 'height', 'सारांश'] },
  { id: 'callnotice', keys: ['available rahe', 'available rahna', 'available rahiye', 'free rahe', 'free rahna', 'call lungi', 'call lunga', 'call lenge', 'call karungi', 'call karunga', 'call karenge', 'follow up call', 'follow-up call', 'followup call', 'उपलब्ध रहे', 'कॉल करूँगी', 'कॉल करेंगे'] },
  { id: 'reminder_tomorrow', keys: ['kal ', 'kal ke', 'kal ka', 'tomorrow', 'कल'] },
  { id: 'reminder_today', keys: ['aaj', 'today', 'आज'] },
  { id: 'confirm', keys: ['confirm', 'booking', 'book', 'appointment', 'date', 'कन्फर्म'] },
  { id: 'welcome', keys: ['welcome', 'pehla', 'first message', 'new lead', 'intro', 'naya lead', 'nayi lead'] },
  { id: 'followup', keys: [] }, // default
];

const M = {
  welcome: {
    hinglish: [
      'Namaste {name} ji,\n\n{intro_hl}. Humse sampark karne ke liye dhanyavaad.\n\nAapke liye sahi plan tayyar karne ke liye kripya ye details share karein:\n1. Age\n2. Height aur current weight\n3. Koi health concern (thyroid, PCOD, BP, diabetes, etc.)\n4. Aapka goal\n\nDetails milne ke baad hum aapko call karke aage ki jaankari denge.\n\n{sign}',
      'Namaste {name} ji,\n\n{intro_hl}. Aapki enquiry humein mil gayi hai, dhanyavaad.\n\nAapse baat karne ke liye kaunsa samay aapke liye suvidhajanak rahega? Kripya apna preferred time bata dijiye.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\n{intro_hi}। हमसे संपर्क करने के लिए धन्यवाद।\n\nआपके लिए सही प्लान तैयार करने के लिए कृपया ये जानकारी भेजें:\n1. उम्र\n2. हाइट और वर्तमान वज़न\n3. कोई स्वास्थ्य समस्या (थायरॉइड, PCOD, BP, डायबिटीज़ आदि)\n4. आपका लक्ष्य\n\nजानकारी मिलने के बाद हम आपको कॉल करेंगे।\n\n{sign_hi}'],
    english: ['Hello {name},\n\n{intro_en}. Thank you for reaching out.\n\nTo prepare the right plan for you, please share:\n1. Your age\n2. Height and current weight\n3. Any health concerns (thyroid, PCOD, BP, diabetes, etc.)\n4. Your goal\n\nOnce we receive your details, we will call you to take things forward.\n\n{sign}'],
  },
  confirm: {
    hinglish: [
      'Namaste {name} ji,\n\nAapka consultation confirm ho gaya hai.\n\nDate: *{date}*\nTime: *{time}*\n\nKripya samay par uplabdh rahein. Agar aapke paas koi recent medical reports hain (thyroid, sugar, BP), to unhe saath rakhein.\n\nConfirmation ke liye kripya "YES" reply karein.\n\n{sign}',
      'Namaste {name} ji,\n\nAapse baat karke accha laga. Humari baatcheet ke anusaar, aapka appointment *{date}* ko *{time}* baje tay hua hai.\n\nYadi is samay mein koi badlav ho, to kripya humein pehle se suchit karein.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nआपका कंसल्टेशन कन्फर्म हो गया है।\n\nतारीख: *{date}*\nसमय: *{time}*\n\nकृपया समय पर उपलब्ध रहें और अपनी हाल की रिपोर्ट्स (यदि हों) साथ रखें।\nकन्फर्म करने के लिए कृपया "YES" लिखकर भेजें।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nYour consultation is confirmed.\n\nDate: *{date}*\nTime: *{time}*\n\nPlease be available on time and keep any recent medical reports (thyroid, sugar, BP) handy.\nKindly reply "YES" to confirm.\n\n{sign}'],
  },
  decision: {
    hinglish: [
      'Namaste {name} ji,\n\n{intro_hl}. Humari phone par aapke health program ke baare mein baat hui thi.\n\nAapne bataya tha ki aap *{date}* tak confirm karenge ki aap aage continue karna chahenge ya nahi. Bas usi ke liye ek chhota sa reminder bhej rahe hain.\n\nAgar koi sawaal ya doubt ho, to bejhijhak poochiye — hum aapki madad ke liye yahin hain.\n\nAapke reply ka intezaar rahega.\n\n{sign}',
      'Namaste {name} ji,\n\nUmmeed hai aap theek hain. Pichhli baar humari baat aapke program ko lekar hui thi, aur aapne decision ke liye thoda samay liya tha.\n\nKya aapne is baare mein vichaar kar liya hai? Agar kisi baat ko lekar confusion ho, to hum ek chhoti call par sab clear kar sakte hain.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\n{intro_hi}। फ़ोन पर आपके हेल्थ प्रोग्राम के बारे में हमारी बात हुई थी।\n\nआपने बताया था कि आप *{date}* तक बताएँगे कि आप आगे जारी रखना चाहेंगे या नहीं। बस उसी के लिए एक छोटा सा रिमाइंडर भेज रहे हैं।\n\nकोई भी सवाल हो तो बेझिझक पूछिए। आपके जवाब का इंतज़ार रहेगा।\n\n{sign_hi}'],
    english: ['Hello {name},\n\n{intro_en}. We spoke on the phone about your health program.\n\nYou had mentioned that you would confirm by *{date}* whether you would like to continue. This is just a gentle reminder for the same.\n\nIf you have any questions or doubts, please feel free to ask — we are happy to help.\n\nLooking forward to hearing from you.\n\n{sign}'],
  },
  reminder_tomorrow: {
    hinglish: [
      'Namaste {name} ji,\n\nYe ek reminder hai ki kal, *{date}* ko *{time}* baje aapka consultation scheduled hai.\n\nYadi aapko samay badalna ho, to kripya aaj hi humein bata dein.\n\nKal milte hain.\n\n{sign}',
      'Namaste {name} ji,\n\nAapke kal (*{date}*, *{time}*) ke appointment ke liye reminder. Kripya apni recent reports (yadi uplabdh hon) saath rakhein.\n\nAapka intezaar rahega.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nये रिमाइंडर है कि कल, *{date}* को *{time}* बजे आपका कंसल्टेशन है।\n\nयदि समय बदलना हो तो कृपया आज ही बता दें।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nThis is a reminder that your consultation is scheduled for tomorrow, *{date}* at *{time}*.\n\nIf you need to reschedule, please let us know today.\n\nSee you tomorrow.\n\n{sign}'],
  },
  reminder_today: {
    hinglish: [
      'Namaste {name} ji,\n\nAaj *{time}* baje aapka session scheduled hai. Kripya samay par uplabdh rahein.\n\nAapse milne ka intezaar rahega.\n\n{sign}',
      'Good morning {name} ji,\n\nYaad dilana chahte the ki aaj *{time}* baje humara session hai. Kisi bhi badlav ke liye kripya pehle suchit karein.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nआज *{time}* बजे आपका सेशन है। कृपया समय पर उपलब्ध रहें।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nYour session is scheduled for today at *{time}*. Please be available on time.\n\nLooking forward to speaking with you.\n\n{sign}'],
  },
  no_show: {
    hinglish: [
      'Namaste {name} ji,\n\n{when_hl} aapka consultation appointment tay tha, lekin aap aa nahi paaye. Ummeed hai sab theek hai.\n\nKoi baat nahi, kabhi-kabhi aisa ho jaata hai. Aapke health goal ko aage badhane ke liye hum aapka naya appointment fix kar dete hain.\n\nKripya bata dijiye ki aapke liye kaunsa din aur samay (subah / dopahar / shaam) suvidhajanak rahega.\n\n{sign}',
      'Namaste {name} ji,\n\n{when_hl} humne aapka intezaar kiya tha, par shayad kisi zaroori kaam ki wajah se aap nahi aa paaye.\n\nAapne apni health ke liye jo pehla kadam uthaya hai, use beech mein rukne mat dijiye. Is hafte jo bhi din aapke liye theek ho, bas ek message kar dijiye — hum usi hisaab se aapka time rakh denge.\n\n{sign}',
      'Namaste {name} ji,\n\n{intro_hl}. {when_hl} aapka appointment tha, par aapse mulaqat nahi ho paayi.\n\nKya sab theek hai? Agar timing ki dikkat thi, to hum aapki suvidha ke anusaar koi aur samay rakh sakte hain. Kripya apna convenient din bata dijiye.\n\n{sign}',
    ],
    hindi: [
      'नमस्ते {name} जी,\n\n{when_hi} आपका कंसल्टेशन अपॉइंटमेंट तय था, लेकिन आप आ नहीं पाए। आशा है सब ठीक है।\n\nकोई बात नहीं, कभी-कभी ऐसा हो जाता है। आपके हेल्थ गोल को आगे बढ़ाने के लिए हम नया अपॉइंटमेंट तय कर देते हैं।\n\nकृपया बताइए कि आपके लिए कौन सा दिन और समय (सुबह / दोपहर / शाम) सुविधाजनक रहेगा।\n\n{sign_hi}',
      'नमस्ते {name} जी,\n\n{when_hi} हमने आपका इंतज़ार किया था, पर शायद किसी ज़रूरी काम की वजह से आप नहीं आ पाए।\n\nअपनी सेहत के लिए जो पहला कदम आपने उठाया है, उसे बीच में मत रुकने दीजिए। इस हफ्ते जो भी दिन आपके लिए ठीक हो, बस एक मैसेज कर दीजिए।\n\n{sign_hi}',
    ],
    english: [
      'Hello {name},\n\nWe were expecting you for your consultation {when_en}, but it looks like you could not make it. We hope everything is alright.\n\nNo worries — these things happen. Let us fix a new appointment so you can keep moving towards your health goal.\n\nPlease let us know which day and time (morning / afternoon / evening) works best for you.\n\n{sign}',
      'Hello {name},\n\nWe missed you at your appointment {when_en}. We hope all is well.\n\nYou have already taken the first step for your health — let us not lose that momentum. Just send us a message with a day that suits you this week, and we will block the time for you.\n\n{sign}',
    ],
  },
  price: {
    hinglish: [
      'Namaste {name} ji,\n\nAapki baat hum samajhte hain. Bas itna batana chahenge ki ye program sirf ek diet plan nahi hai — isme personalised guidance, regular follow-up aur aapki health conditions ke anusaar plan shaamil hai.\n\nLambe samay mein ye medicines aur health problems par hone wale kharche se kaafi kam padta hai.\n\nYadi aap chahein, to hum aapke budget ke anusaar uplabdh options par baat kar sakte hain. Call ke liye kaunsa samay theek rahega?\n\n{sign}',
      'Namaste {name} ji,\n\nAapka sawaal bilkul sahi hai. Bahut se clients ne shuru mein yahi socha tha, aur aaj wo apne results se santusht hain.\n\nEk 10-minute ki call par hum aapko saare options aur unke fayde detail mein samjha sakte hain, uske baad aap aaram se decision le sakte hain.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nआपकी बात हम समझते हैं। ये प्रोग्राम सिर्फ़ डाइट प्लान नहीं है — इसमें पर्सनल गाइडेंस, नियमित फॉलो-अप और आपकी हेल्थ के अनुसार प्लान शामिल है।\n\nयदि आप चाहें तो हम आपके बजट के अनुसार विकल्पों पर बात कर सकते हैं। कॉल के लिए कौन सा समय ठीक रहेगा?\n\n{sign_hi}'],
    english: ['Hello {name},\n\nWe completely understand. This program is more than a diet plan — it includes personalised guidance, regular follow-ups and a plan built around your health conditions.\n\nIf you like, we can discuss options that fit your budget. What would be a good time for a short call?\n\n{sign}'],
  },
  callnotice: {
    hinglish: [
      'Namaste {name} ji,\n\n{intro_hl}. Kal *{date}* ko *{time}* hum aapko follow-up call karenge, aapke health program ke baare mein aage baat karne ke liye.\n\nKripya us samay thoda free rahiyega, taaki hum aaram se baat kar sakein.\n\nAgar ye samay aapke liye theek nahi hai, to bata dijiye — hum koi aur samay fix kar lenge.\n\n{sign}',
      'Namaste {name} ji,\n\nBas ek chhoti si soochna — kal *{time}* hum aapko call karenge, taaki aapke goal aur plan par detail mein baat ho sake.\n\nKripya us samay available rahiyega. Kisi aur samay baat karna ho to reply karke bata dijiye.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\n{intro_hi}। कल *{date}* को *{time}* हम आपको फॉलो-अप कॉल करेंगे, आपके हेल्थ प्रोग्राम के बारे में आगे बात करने के लिए।\n\nकृपया उस समय थोड़ा फ्री रहिएगा, ताकि हम आराम से बात कर सकें। अगर ये समय ठीक नहीं है, तो बता दीजिए — हम कोई और समय तय कर लेंगे।\n\n{sign_hi}'],
    english: ['Hello {name},\n\n{intro_en}. We will give you a follow-up call tomorrow, *{date}*, in the *{time}* to talk further about your health program.\n\nPlease keep a little time free so we can speak comfortably. If that time does not work for you, just let us know and we will fix another time.\n\n{sign}'],
  },
  callback: {
    hinglish: [
      'Namaste {name} ji,\n\nAbhi aapse thodi der baat hui thi, aur aapne baad mein baat karne ke liye kaha tha.\n\nJaisa tay hua, hum aapko *{date}* ko *{time}* baje call karenge. Agar ye samay aapke liye theek na ho, to kripya apna suvidhajanak samay bata dijiye.\n\n{sign}',
      'Namaste {name} ji,\n\n{intro_hl}. Aapne kaha tha ki aap abhi vyast hain aur baad mein baat karenge — koi baat nahi.\n\nKripya bata dijiye ki aapke liye call ka kaunsa samay sabse suvidhajanak rahega, hum usi samay sampark karenge.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nअभी आपसे थोड़ी देर बात हुई थी, और आपने बाद में बात करने के लिए कहा था।\n\nजैसा तय हुआ, हम आपको *{date}* को *{time}* बजे कॉल करेंगे। अगर ये समय ठीक न हो, तो कृपया अपना सुविधाजनक समय बता दीजिए।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nThank you for taking our call earlier — you had asked us to speak later.\n\nAs discussed, we will call you on *{date}* at *{time}*. If that time does not suit you, please let us know a better time.\n\n{sign}'],
  },
  no_answer: {
    hinglish: [
      'Namaste {name} ji,\n\n{intro_hl}. Humne aapko call kiya tha, lekin shayad aap vyast the.\n\nAapke health goals ke baare mein baat karni thi. Kripya bata dijiye ki aapke liye call ka kaunsa samay suvidhajanak rahega.\n\n{sign}',
      'Namaste {name} ji,\n\nAapse sampark karne ki koshish ki thi. Jab aap free hon, to kripya ek message kar dijiye — hum turant aapko call kar lenge.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\n{intro_hi}। हमने आपको कॉल किया था, लेकिन शायद आप व्यस्त थे।\n\nकृपया बताएँ कि कॉल के लिए आपको कौन सा समय सुविधाजनक रहेगा।\n\n{sign_hi}'],
    english: ['Hello {name},\n\n{intro_en}. We tried calling you but could not connect.\n\nWe would like to discuss your health goals. Please let us know a convenient time for a call.\n\n{sign}'],
  },
  no_reply: {
    hinglish: [
      'Namaste {name} ji,\n\nUmmeed hai aap theek hain. Pichhle message ke sandarbh mein follow-up kar rahe the.\n\nJab aapko samay mile, kripya reply kar dijiye. Hum aapki madad ke liye uplabdh hain.\n\n{sign}',
      'Namaste {name} ji,\n\nHum samajhte hain ki aap vyast ho sakte hain. Bas itna jaanna chahte the ki kya aap abhi bhi apne health goal par kaam karna chahenge?\n\nKripya *Haan* ya *Baad mein* reply kar dijiye, taaki hum usi hisaab se aapse sampark karein.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nआशा है आप स्वस्थ हैं। पिछले संदेश के संबंध में फॉलो-अप कर रहे थे।\n\nसमय मिलने पर कृपया जवाब दें। हम आपकी सहायता के लिए उपलब्ध हैं।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nHope you are doing well. Just following up on our previous message.\n\nWhenever you get a moment, please do reply — we are here to help.\n\n{sign}'],
  },
  think: {
    hinglish: [
      'Namaste {name} ji,\n\nBilkul, aap aaram se sochiye aur family se charcha kar lijiye. Yadi family members ke koi sawaal hon, to hum unse bhi baat karke sab clear kar sakte hain.\n\nHum *{date}* ko aapse dobara sampark karenge.\n\n{sign}',
      'Namaste {name} ji,\n\nKoi jaldi nahi hai. Bas itna dhyan rakhiye ki jitna jaldi shuruaat karenge, utna jaldi results dikhne lagenge.\n\nJab aap taiyaar hon, kripya humein message kar dijiye.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nबिल्कुल, आप आराम से सोचिए और परिवार से चर्चा कर लीजिए। परिवार के किसी सवाल पर हम उनसे भी बात कर सकते हैं।\n\nहम *{date}* को आपसे दोबारा संपर्क करेंगे।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nOf course — please take your time and discuss it with your family. We are happy to answer any questions they may have as well.\n\nWe will get in touch with you again on *{date}*.\n\n{sign}'],
  },
  reschedule: {
    hinglish: ['Namaste {name} ji,\n\nKoi samasya nahi, hum aapka appointment reschedule kar dete hain.\n\nKripya bata dijiye ki aapke liye kaunsa din aur samay suvidhajanak rahega.\n\n{sign}'],
    hindi: ['नमस्ते {name} जी,\n\nकोई समस्या नहीं, हम आपका अपॉइंटमेंट बदल देते हैं।\n\nकृपया बताएँ कि आपके लिए कौन सा दिन और समय सुविधाजनक रहेगा।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nNo problem at all — we can reschedule your appointment.\n\nPlease let us know which day and time would suit you.\n\n{sign}'],
  },
  summary: {
    hinglish: ['Namaste {name} ji,\n\nAapki health details ka summary:\n\nHeight: {height}\nCurrent weight: {weight} kg\nBMI: {bmi}\nTarget weight: {target} kg\nHealth concerns: {issues}\n\nAapke target tak pahunchne ke liye lagbhag *{toLose} kg* weight kam karna hoga. Sahi diet aur regular guidance ke saath ye poori tarah sambhav hai.\n\nAapka personalised plan discuss karne ke liye *{date}* ko *{time}* baje baat karte hain.\n\n{sign}'],
    hindi: ['नमस्ते {name} जी,\n\nआपकी हेल्थ जानकारी का सारांश:\n\nहाइट: {height}\nवर्तमान वज़न: {weight} किलो\nBMI: {bmi}\nलक्ष्य वज़न: {target} किलो\nस्वास्थ्य समस्याएँ: {issues}\n\nलक्ष्य तक पहुँचने के लिए लगभग *{toLose} किलो* वज़न कम करना होगा। सही डाइट और गाइडेंस से ये पूरी तरह संभव है।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nHere is a summary of your health details:\n\nHeight: {height}\nCurrent weight: {weight} kg\nBMI: {bmi}\nTarget weight: {target} kg\nHealth concerns: {issues}\n\nTo reach your target, you would need to lose about *{toLose} kg*. With the right diet and regular guidance, this is very achievable.\n\nLet us discuss your personalised plan on *{date}* at *{time}*.\n\n{sign}'],
  },
  motivation: {
    hinglish: [
      'Namaste {name} ji,\n\nAap bahut accha progress kar rahe hain. Yaad rakhiye, har din ka chhota kadam bhi aage badhna hai. Kabhi-kabhi weight kuch din ruk jaata hai, par sharir andar se badal raha hota hai.\n\nPaani, neend aur apne plan par tike rahiye — results zaroor milenge.\n\n{sign}',
      'Good morning {name} ji,\n\nAaj ke liye chhote goals:\n• 8–10 glass paani\n• 30 minute walk\n• Plan ke anusaar khana\n\nAap ye kar sakte hain.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nआप बहुत अच्छी प्रगति कर रहे हैं। हर दिन का छोटा कदम भी आगे बढ़ना है। पानी, नींद और अपने प्लान पर टिके रहिए — परिणाम ज़रूर मिलेंगे।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nYou are making great progress. Every small step counts — even when the scale pauses, your body is still changing.\n\nStay consistent with water, sleep and your plan, and the results will follow.\n\n{sign}'],
  },
  joined: {
    hinglish: ['Namaste {name} ji,\n\nProgram join karne ke liye aapka hardik swagat hai. Aapne apni health ke liye ek behtareen nirnay liya hai.\n\nAapka personalised plan jald hi share kiya jayega. Har kadam par hum aapke saath hain.\n\n{sign}'],
    hindi: ['नमस्ते {name} जी,\n\nप्रोग्राम में आपका हार्दिक स्वागत है। आपने अपनी सेहत के लिए एक बेहतरीन निर्णय लिया है।\n\nआपका पर्सनल प्लान जल्द ही साझा किया जाएगा। हर कदम पर हम आपके साथ हैं।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nA warm welcome to the program! You have made an excellent decision for your health.\n\nYour personalised plan will be shared shortly. We are with you at every step.\n\n{sign}'],
  },
  festival: {
    hinglish: ['Namaste {name} ji,\n\nAapko aur aapke parivaar ko hardik shubhkamnayein.\n\nTyohar ka aanand lijiye, bas portion ka dhyan rakhiye aur paani bharpoor peejiye.\n\n{sign}'],
    hindi: ['नमस्ते {name} जी,\n\nआपको और आपके परिवार को हार्दिक शुभकामनाएँ।\n\nत्योहार का आनंद लीजिए, बस मात्रा का ध्यान रखिए और भरपूर पानी पीजिए।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nWarm wishes to you and your family.\n\nEnjoy the celebrations — just keep an eye on portions and stay well hydrated.\n\n{sign}'],
  },
  followup: {
    hinglish: [
      'Namaste {name} ji,\n\nUmmeed hai aap theek hain. Humari pichhli baatcheet ke sandarbh mein follow-up kar rahe the.\n\nKya aapne program ke baare mein vichaar kiya? Agar koi sawaal ho, to bejhijhak poochiye.\n\n{sign}',
      'Namaste {name} ji,\n\nAapke health goal ko lekar ek chhoti si call karna chahenge. Kripya apna suvidhajanak samay bata dijiye.\n\n{sign}',
    ],
    hindi: ['नमस्ते {name} जी,\n\nआशा है आप स्वस्थ हैं। हमारी पिछली बातचीत के संबंध में फॉलो-अप कर रहे थे।\n\nक्या आपने प्रोग्राम के बारे में विचार किया? कोई सवाल हो तो बेझिझक पूछिए।\n\n{sign_hi}'],
    english: ['Hello {name},\n\nHope you are doing well. Just following up on our last conversation.\n\nHave you had a chance to think about the program? Please feel free to reach out with any questions.\n\n{sign}'],
  },
};

function detectLang(text) {
  if (/[ऀ-ॿ]/.test(text)) return 'hindi';
  const t = ` ${text.toLowerCase()} `;
  if (/\b(hindi|हिंदी)\b/.test(t)) return 'hindi';
  if (/\b(in english|english mein|english me)\b/.test(t)) return 'english';
  const hinglish = /\b(likho|likh|karo|kar|hai|nahi|nhi|kal|aaj|ke|ka|ki|ko|bhi|wali|wala|mein|aur|bolo|bhejo|chahiye)\b/;
  if (hinglish.test(t)) return 'hinglish';
  if (/\b(write|please|message|reminder|for|the|send|draft)\b/.test(t)) return 'english';
  return 'hinglish';
}

function pickScenario(text) {
  const t = ` ${text.toLowerCase()} `;
  for (const s of SCENARIOS) if (s.keys.some((k) => t.includes(k)) || (s.re && s.re.test(t))) return s.id;
  return 'followup';
}

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  जनवरी: 0, फरवरी: 1, मार्च: 2, अप्रैल: 3, मई: 4, जून: 5, जुलाई: 6, अगस्त: 7, सितंबर: 8, अक्टूबर: 9, नवंबर: 10, दिसंबर: 11 };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Date the coach wrote in the question ("18 dec", "dec 18", "18/12", "kal", "parso", "aaj").
// "kal"/"parso" mean yesterday when talking about the past (no-show), tomorrow otherwise.
// Returns "YYYY-MM-DD" (plus a time slot if one was mentioned) or null.
function dateFromText(text, past, today = new Date()) {
  const t = ` ${text.toLowerCase()} `;
  const t0 = dayStart(today);
  let d = null;
  const near = (m, day) => {
    // the year that puts the date closest to today
    const opts = [-1, 0, 1].map((k) => new Date(t0.getFullYear() + k, m, day));
    return opts.reduce((a, b) => (Math.abs(b - t0) < Math.abs(a - t0) ? b : a));
  };
  let m;
  if ((m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s+)?([a-z]{3})[a-z]*\b/)) && m[2] in MONTHS) d = near(MONTHS[m[2]], +m[1]);
  else if ((m = t.match(/\b([a-z]{3})[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b/)) && m[1] in MONTHS) d = near(MONTHS[m[1]], +m[2]);
  else if ((m = t.match(/(\d{1,2})\s*(जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर)/))) d = near(MONTHS[m[2]], +m[1]);
  else if ((m = t.match(/\b(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/)) && +m[2] >= 1 && +m[2] <= 12) {
    d = m[3] ? new Date(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]) : near(+m[2] - 1, +m[1]);
  } else {
    const shift = (n) => new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + n);
    if (/\b(parso|parson|parsoon)\b|परसों/.test(t)) d = shift(past ? -2 : 2);
    else if (/\byesterday\b/.test(t)) d = shift(-1);
    else if (/\btomorrow\b/.test(t)) d = shift(1);
    else if (/\bkal\b|कल/.test(t)) d = shift(past ? -1 : 1);
    else if (/\b(aaj|today)\b|आज/.test(t)) d = shift(0);
  }
  if (!d || isNaN(d)) return null;
  const slot = /\b(subah|morning)\b|सुबह/.test(t) ? '10:00' : /\b(dopahar|dopehar|afternoon)\b|दोपहर/.test(t) ? '14:00' : /\b(shaam|sham|evening)\b|शाम/.test(t) ? '18:00' : '';
  return ymd(d) + (slot ? 'T' + slot : '');
}

// "Kal (*Fri, 18 Dec*) ko" – day words relative to today, so a message never treats yesterday as upcoming
function whenWords(src, today = new Date()) {
  if (!src) return { when_hl: '*[Date]* ko', when_hi: '*[Date]* को', when_en: 'on *[Date]*' };
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(src) ? src + 'T00:00' : src);
  const ds = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const diff = Math.round((dayStart(d) - dayStart(today)) / 864e5);
  if (diff === -1) return { when_hl: `Kal (*${ds}*)`, when_hi: `कल (*${ds}*)`, when_en: `yesterday (*${ds}*)` };
  if (diff === 0) return { when_hl: 'Aaj', when_hi: 'आज', when_en: 'today' };
  if (diff === -2) return { when_hl: `Parso (*${ds}*)`, when_hi: `परसों (*${ds}*)`, when_en: `on *${ds}*` };
  return { when_hl: `*${ds}* ko`, when_hi: `*${ds}* को`, when_en: `on *${ds}*` };
}

function fmtHeight(cm, unit) {
  if (!cm) return '';
  if (unit === 'ft') {
    const totalIn = Math.round(cm / 2.54);
    return `${Math.floor(totalIn / 12)} ft ${totalIn % 12} in`;
  }
  return `${+(+cm).toFixed(1)} cm`;
}

const SLOT_WORDS = { hinglish: ['subah', 'dopahar', 'shaam'], hindi: ['सुबह', 'दोपहर', 'शाम'], english: ['morning', 'afternoon', 'evening'] };
function slotIndex(s) {
  const m = String(s || '').match(/T(\d{2}):/);
  if (!m) return -1;
  const h = Number(m[1]);
  return h < 12 ? 0 : h < 16 ? 1 : 2;
}

const PH = { name: '[Name]', date: '[Date]', time: '[Time]', height: '[Height]', weight: '[Weight]', target: '[Target weight]', toLose: '[X]', bmi: '[BMI]', issues: '[Health concerns]', goal: '[Goal]', coach: '[Your name]' };

function fill(text, v) {
  return text
    .replace(/(\*?\{time\}\*?)\s*baje/g, '$1')
    .replace(/(\*?\{time\}\*?)\s*बजे/g, '$1')
    .replace(/\bat (\*?\{time\}\*?)/g, 'in the $1')
    .replace(/\{height\}\s*(cm|सेमी)/g, '{height}')
    .replace(/\{(\w+)\}/g, (m, k) => (k in v ? (v[k] === '' || v[k] == null ? PH[k] || '[...]' : String(v[k])) : m));
}

function values(lead, coach, lang = 'hinglish') {
  const cname = (typeof coach === 'string' ? coach : coach?.name) || '';
  const biz = (typeof coach === 'object' && coach?.business) || '';
  const src = lead?.appointmentAt || lead?.followUpAt;
  const d = src ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(src) ? src + 'T00:00' : src) : null;
  const ok = d && !isNaN(d);
  const bmi = lead?.height && lead?.weight ? (lead.weight / (lead.height / 100) ** 2).toFixed(1) : '';
  const toLose = lead?.wantLoss || (lead?.weight && lead?.targetWeight && lead.weight > lead.targetWeight ? +(lead.weight - lead.targetWeight).toFixed(1) : '');
  return {
    name: lead?.name ? lead.name.split(' ')[0] : '',
    coach: cname,
    intro_hl: `Main ${cname || '[Your name]'}${biz ? `, ${biz} se` : ''}`,
    intro_hi: `मैं ${cname || '[Your name]'}${biz ? `, ${biz} से` : ''}`,
    intro_en: `This is ${cname || '[Your name]'}${biz ? ` from ${biz}` : ''}`,
    sign: `Regards,\n${cname || '[Your name]'}${biz ? `\n${biz}` : ''}`,
    sign_hi: `सादर,\n${cname || '[Your name]'}${biz ? `\n${biz}` : ''}`,
    ...whenWords(ok ? src : ''),
    date: ok ? d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '',
    time: ok && slotIndex(src) >= 0 ? (SLOT_WORDS[lang] || SLOT_WORDS.hinglish)[slotIndex(src)] : '',
    height: fmtHeight(lead?.height, lead?.heightUnit),
    weight: lead?.weight || '',
    target: lead?.targetWeight || (lead?.weight && lead?.wantLoss ? +(lead.weight - lead.wantLoss).toFixed(1) : ''),
    toLose,
    bmi,
    issues: lead?.issues || '',
    goal: lead?.goal || '',
  };
}

/**
 * @param {{role:string, content:string}[]} messages chat so far (last one is the coach's)
 * @param {object|null} lead
 * @param {{name:string, business?:string}|string} coach
 * @param {number} retry how many times the coach pressed Retry (gives another version)
 * @returns {{reply:string, note:string}}
 */
export function offlineReply(messages, lead, coach, retry = 0) {
  const last = messages.at(-1).content;
  const t = last.toLowerCase().trim();
  const wantsAnother = /^(aur|dusra|doosra|another|one more|ek aur|next|alag)\b/.test(t);

  // "another one" → same situation as the previous request, next variation
  let scenarioText = last;
  if (wantsAnother) {
    const prevUser = messages.slice(0, -1).filter((m) => m.role === 'user').at(-1);
    if (prevUser) scenarioText = prevUser.content;
  }
  let scenario = pickScenario(scenarioText);
  let lang = detectLang(scenarioText);

  // "improve this message: <msg>" → classify by the pasted message itself
  if (scenario === 'improve') {
    const body = scenarioText.split('\n\n').slice(1).join('\n\n') || scenarioText;
    scenario = pickScenario(body.replace(/better bana|improve|rewrite/gi, ''));
    if (scenario === 'improve') scenario = 'followup';
    lang = detectLang(body);
  }

  // A date written in the question ("18 dec ko aana tha") wins over the one saved in the lead
  const notes = [];
  const askedDate = dateFromText(scenarioText, scenario === 'no_show');
  let useLead = lead;
  if (askedDate) {
    const keepSlot = !askedDate.includes('T') && lead?.appointmentAt?.startsWith(askedDate) ? lead.appointmentAt : askedDate;
    useLead = { ...(lead || {}), appointmentAt: keepSlot };
  }
  // never write a reminder / confirmation for a day that has already gone
  const src = useLead?.appointmentAt || useLead?.followUpAt;
  if (src && ['confirm', 'reminder_tomorrow', 'reminder_today', 'callnotice', 'callback'].includes(scenario)) {
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(src) ? src + 'T00:00' : src);
    if (dayStart(d) < dayStart(new Date())) {
      if (scenario === 'confirm' && useLead.appointmentAt) {
        scenario = 'no_show';
        notes.push('Appointment ki date beet chuki hai, isliye "nahi aaye" wala message banaya hai.');
      } else notes.push(`⚠️ Lead mein save date (${src.slice(0, 10)}) beet chuki hai. Lead mein nayi date daaliye, ya sawaal mein date likhiye (e.g. "22 dec").`);
    }
  }

  const list = M[scenario][lang] || M[scenario].hinglish;
  const usedBefore = messages.filter((m) => m.role === 'assistant').length + retry;
  const text = fill(list[usedBefore % list.length], values(useLead, coach, lang));

  if (!lead) notes.push('Upar lead select karenge to naam, date, weight apne aap bhar jayenge.');
  if (/\[[A-Za-z .]+\]/.test(text)) notes.push('[ ] wali jagah apni detail bhar lijiye (ya lead mein wo detail save kariye).');
  if (list.length > 1) notes.push('Dusra version chahiye? "aur ek" likhiye.');
  return { reply: text, note: notes.join(' ') };
}

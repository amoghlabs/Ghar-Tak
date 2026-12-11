/**
 * GHAR TAK — Dialogues & Voice Lines
 * Structured repository of all NPC dialogue, subtitles, and Hindi TTS strings.
 * Every line has:
 *  - id: Unique audio key for assets/audio/<id>.mp3
 *  - text: Hinglish text displayed in the speech bubble
 *  - tts: Devanagari text for Web SpeechSynthesis (hi-IN pronunciation)
 *  - sub: English subtitle displayed in the subtitle bar
 */

window.GT_DIALOGUES = {
  // Keep character differences subtle so the same system voice sounds conversational.
  VOICE_PRESETS: {
    girl: { pitch: 1.02, rate: 0.98, lang: 'hi-IN', blipPitch: 440 },
    friend: { pitch: 1.05, rate: 1.0, lang: 'hi-IN', blipPitch: 460 },
    drunk: { pitch: 0.94, rate: 0.94, lang: 'hi-IN', blipPitch: 380 },
    gunda: { pitch: 0.94, rate: 0.94, lang: 'hi-IN', blipPitch: 380 },
    aunties: { pitch: 1.04, rate: 0.98, lang: 'hi-IN', blipPitch: 470 },
    uncle: { pitch: 0.96, rate: 0.94, lang: 'hi-IN', blipPitch: 400 },
    dress: { pitch: 1.04, rate: 1.0, lang: 'hi-IN', blipPitch: 460 },
    dress_aunty: { pitch: 1.04, rate: 1.0, lang: 'hi-IN', blipPitch: 460 }
  },

  // 1. THE DRUNK MAN
  drunk: {
    name: "The Gunda",
    title: "Street Harassment (Drunkard)",
    tiers: [
      {
        id: "drunk_t1",
        text: "Oye madam, akeli kahan ja rahi ho? Chalo, main chhod deta hoon.",
        tts: "ओए मैडम, अकेली कहाँ जा रही हो? चलो, मैं छोड़ देता हूँ।",
        sub: "Hey madam, where are you off to alone? Come, I'll drop you."
      },
      {
        id: "drunk_t2",
        text: "Arre sun toh! Number de de na, itna attitude kyun?",
        tts: "अरे सुन तो! नंबर दे दे ना, इतना ऐटीट्यूड क्यों?",
        sub: "Hey, listen! Just give me your number — why the attitude?"
      },
      {
        id: "drunk_t3",
        text: "Ruk! Ruk na! Kahan bhaag rahi hai?!",
        tts: "रुक! रुक ना! कहाँ भाग रही है?!",
        sub: "Stop! Wait! Where are you running?!"
      }
    ],
    onHit: {
      id: "drunk_hit",
      text: "Arre, aise kaise jaane doon!",
      tts: "अरे, ऐसे कैसे जाने दूँ!",
      sub: "How can I just let you go!"
    },
    speakUpReaction: {
      id: "drunk_react",
      text: "Arre... main toh bas mazaak kar raha tha.",
      tts: "अरे... मैं तो बस मज़ाक कर रहा था।",
      sub: "I was only joking."
    },
    girlComeback: {
      id: "girl_drunk",
      text: "Ye mazaak nahi hai. Door raho.",
      tts: "ये मज़ाक नहीं है। दूर रहो।",
      sub: "This isn't a joke. Stay away."
    }
  },

  // 2. THE GOSSIP AUNTIES
  aunties: {
    name: "The Gossip Aunties",
    title: "Neighbourhood Watch",
    tiers: [
      {
        id: "aunties_t1",
        text: "Dekho zara, is time ghar aa rahi hai... college mein padhti bhi hai ya bas ghoomti hai?",
        tts: "देखो ज़रा, इस टाइम घर आ रही है... कॉलेज में पढ़ती भी है या बस घूमती है?",
        sub: "Look at this, coming home at this hour... does she even study, or just roam around?"
      },
      {
        id: "aunties_t2",
        text: "Hamare zamaane mein aisi ladkiyan nahi hoti thi. Sharam hi nahi hai.",
        tts: "हमारे ज़माने में ऐसी लड़कियाँ नहीं होती थीं। शर्म ही नहीं है।",
        sub: "Girls weren't like this in our time. No shame at all."
      },
      {
        id: "aunties_t3",
        text: "Pata nahi kiske saath ghoomti hai... mohalle ka naam kharab karegi.",
        tts: "पता नहीं किसके साथ घूमती है... मोहल्ले का नाम खराब करेगी।",
        sub: "Who knows who she hangs out with... she'll ruin the neighbourhood's name."
      }
    ],
    onHit: {
      id: "aunties_hit",
      text: "Log kya kahenge, isko koi fikar hi nahi!",
      tts: "लोग क्या कहेंगे, इसको कोई फ़िक्र ही नहीं!",
      sub: "What will people say — she doesn't care at all!"
    },
    speakUpReaction: {
      id: "aunties_react",
      text: "Hain?! Hum toh bas...",
      tts: "हैं?! हम तो बस...",
      sub: "What?! We were just..."
    },
    girlComeback: {
      id: "girl_aunties",
      text: "Meri zindagi, meri marzi. Aap apna kaam dekhiye.",
      tts: "मेरी ज़िंदगी, मेरी मर्जी। आप अपना काम देखिए।",
      sub: "My life, my choice. Mind your own business."
    }
  },

  // 3. THE MARRIAGE UNCLE
  uncle: {
    name: "The Marriage Uncle",
    title: "Rishta Centre Uncle",
    tiers: [
      {
        id: "uncle_t1",
        text: "Beta, padhai-wadhai theek hai, par shaadi kab kar rahi ho?",
        tts: "बेटा, पढ़ाई-वढ़ाई ठीक है, पर शादी कब कर रही हो?",
        sub: "Beta, studies are fine, but when are you getting married?"
      },
      {
        id: "uncle_t2",
        text: "Ladka dekh liya hai, Sharma ji ka beta. Canada mein hai. Bas haan bol de.",
        tts: "लड़का देख लिया है, शर्मा जी का बेटा। कनाडा में है। बस हाँ बोल दे।",
        sub: "I've found a boy — Sharma ji's son, in Canada. Just say yes."
      },
      {
        id: "uncle_t3",
        text: "Itni umar ho gayi, ab nahi karegi toh kab? Biodata rakh le, baat pakki!",
        tts: "इतनी उम्र हो गई, अब नहीं करेगी तो कब? बायोडाटा रख ले, बात पक्की!",
        sub: "At your age, if not now then when? Keep the biodata — it's settled!"
      }
    ],
    onHit: {
      id: "uncle_hit",
      text: "Badon ki baat maanni padti hai, samjhi?",
      tts: "बड़ों की बात माननी पड़ती है, समझी?",
      sub: "You must listen to elders, understood?"
    },
    speakUpReaction: {
      id: "uncle_react",
      text: "Par... humne toh sirf...",
      tts: "पर... हमने तो सिर्फ...",
      sub: "But we only..."
    },
    girlComeback: {
      id: "girl_uncle",
      text: "Shaadi meri choice hai, aapka target nahi.",
      tts: "शादी मेरी चॉइस है, आपका टारगेट नहीं।",
      sub: "Marriage is my choice, not your target."
    }
  },

  // 4. THE DRESS-CODE AUNTY
  dress_aunty: {
    name: "The Dress-Code Aunty",
    title: "Balcony Aunty",
    tiers: [
      {
        id: "dress_t1",
        text: "Ye kya pehna hai? Poore kapde pehen ke nikla karo!",
        tts: "ये क्या पहना है? पूरे कपड़े पहन के निकला करो!",
        sub: "What is this you're wearing? Step out in proper clothes!"
      },
      {
        id: "dress_t2",
        text: "Aise kapdon mein niklogi toh log bolenge hi!",
        tts: "ऐसे कपड़ों में निकलोगी तो लोग बोलेंगे ही!",
        sub: "Go out in clothes like that and people will talk!"
      },
      {
        id: "dress_t3",
        text: "Dupatta kahan hai?! Kuch sharam-lihaaz hai ki nahi?!",
        tts: "दुपट्टा कहाँ है?! कुछ शर्म-लिहाज़ है कि नहीं?!",
        sub: "Where's your dupatta?! Any sense of modesty at all?!"
      }
    ],
    onHit: {
      id: "dress_hit",
      text: "Pehle kapde sudharo, phir ghar se niklo!",
      tts: "पहले कपड़े सुधारो, फिर घर से निकलो!",
      sub: "Fix your clothes first, then leave the house!"
    },
    speakUpReaction: {
      id: "dress_react",
      text: "Arre... hum toh bhalai ke liye...",
      tts: "अरे... हम तो भलाई के लिए...",
      sub: "We only meant well..."
    },
    girlComeback: {
      id: "girl_dress",
      text: "Kapde nahi, nazariya badliye.",
      tts: "कपड़े नहीं, नज़रिया बदलिए।",
      sub: "Change your outlook, not my clothes."
    }
  },

  // SPECIAL CALLS & EVENTS
  friendCall: [
    {
      id: "call_girl",
      speaker: "girl",
      text: "Haan haan, bas pahunch rahi hoon. Line pe rehna.",
      tts: "हाँ हाँ, बस पहुँच रही हूँ। लाइन पे रहना।",
      sub: "Yeah yeah, almost home. Stay on the line."
    },
    {
      id: "call_friend",
      speaker: "friend",
      text: "Main yahin hoon. Tu bata, kahan hai?",
      tts: "मैं यहीं हूँ। तू बता, कहाँ है?",
      sub: "I'm right here. Tell me, where are you?"
    }
  ],

  // SPEAK UP SHOUT
  speakUpShout: {
    id: "girl_shout",
    speaker: "girl",
    text: "BAS! BAHUT HO GAYA!",
    tts: "बस! बहुत हो गया!",
    sub: "ENOUGH! THAT'S ENOUGH!"
  },

  // HORLICKS POWERUP BOOST SHOUT
  girlBoost: {
    id: "girl_boost",
    speaker: "girl",
    text: "Ab koi nahi rok sakta!",
    tts: "अब कोई नहीं रोक सकता!",
    sub: "Now no one can stop me!"
  },

  // THE 4 REAL-WORLD PROBLEMS WOMEN FACE (Used in About modal, callouts, and chips)
  problems: {
    drunk: {
      icon: "⚠️",
      title: "STREET HARASSMENT",
      desc: "strangers who catcall, follow and block her path."
    },
    aunties: {
      icon: "🗣️",
      title: "GOSSIP & SHAMING",
      desc: "neighbours judging when she comes home and who she's with."
    },
    uncle: {
      icon: "📄",
      title: "MARRIAGE PRESSURE",
      desc: "being pushed to marry before she's ready."
    },
    dress_aunty: {
      icon: "🧣",
      title: "DRESS-CODE POLICING",
      desc: "being scolded for what she wears."
    }
  },

  // ENDING LINES
  ending: {
    girlFinal: {
      id: "girl_final",
      speaker: "girl",
      text: "Kal ka raasta alag hoga.",
      tts: "कल का रास्ता अलग होगा।",
      sub: "Tomorrow's route will be different."
    },
    cards: [
      "It never should have been a loop.",
      "Speak up. Stand together.",
      "Emergency: 112 · Women Helpline: 181"
    ]
  }
};

// Aliases for character types
window.GT_DIALOGUES.gunda = window.GT_DIALOGUES.drunk;
window.GT_DIALOGUES.dress = window.GT_DIALOGUES.dress_aunty;

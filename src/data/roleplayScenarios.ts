import type {RoleplayScenario} from '../types';

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  // ENGLISH SCENARIOS
  {
    id: 'rp-en-cafe',
    language: 'en',
    titleEs: 'Pedir en una cafetería',
    locationEs: 'Cafetería local',
    minUnit: 1,
    openingTurn: {
      role: 'professor',
      targetText: 'Good morning! Welcome to our cafe. What would you like today?',
      romanization: '/ɡʊd ˈmɔːrnɪŋ · wɒt wʊd juː laɪk təˈdeɪ/',
      spanishText: '¡Buenos días! Bienvenido a nuestra cafetería. ¿Qué desea hoy?',
      tip: 'Responde con "I would like..." y agrega "please" al final.',
    },
    fallbackTurns: [
      {
        suggestedReplyTarget: 'I would like a coffee and water, please.',
        suggestedReplyRomanization: 'ai ud laik a ko-fi and uo-ter, plis',
        suggestedReplyEs: 'Quisiera un café y agua, por favor.',
        nextProfessorTurn: {
          role: 'professor',
          targetText: 'Sure! Would you like it hot or iced, and for here or to go?',
          romanization: '/ʃʊər · hɒt ɔːr aɪst · fɔːr hɪər ɔːr tuː ɡoʊ/',
          spanishText: '¡Claro! ¿Lo quiere caliente o con hielo, para aquí o para llevar?',
          tip: 'Puedes decir "Hot, to go, please" (caliente, para llevar).',
        },
      },
      {
        suggestedReplyTarget: 'Hot and to go, please. How much is it?',
        suggestedReplyRomanization: 'jot and tu gou, plis · jau mach is it',
        suggestedReplyEs: 'Caliente y para llevar, por favor. ¿Cuánto cuesta?',
        nextProfessorTurn: {
          role: 'professor',
          targetText: 'That is four dollars and fifty cents. Thank you and have a nice day!',
          romanization: '/fɔːr ˈdɒlərz ænd ˈfɪfti sɛnts · θæŋk juː/',
          spanishText: 'Son cuatro dólares con cincuenta centavos. ¡Gracias y buen día!',
        },
      },
    ],
  },
  {
    id: 'rp-en-hotel',
    language: 'en',
    titleEs: 'Check-in en el hotel',
    locationEs: 'Recepción de hotel',
    minUnit: 13,
    openingTurn: {
      role: 'professor',
      targetText: 'Hello, welcome! Do you have a reservation with us tonight?',
      romanization: '/duː juː hæv ə ˌrɛzərˈveɪʃən wɪð ʌs/',
      spanishText: '¡Hola, bienvenido! ¿Tiene una reserva con nosotros esta noche?',
      tip: 'Usa "Yes, I have a reservation under my name."',
    },
    fallbackTurns: [
      {
        suggestedReplyTarget: 'Yes, I have a reservation under my name for two nights.',
        suggestedReplyRomanization: 'yes, ai jav a re-ser-vei-shon an-der mai neim',
        suggestedReplyEs: 'Sí, tengo una reserva a mi nombre para dos noches.',
        nextProfessorTurn: {
          role: 'professor',
          targetText: 'Great, I see it here. May I see your passport, please? Breakfast starts at seven.',
          romanization: '/meɪ aɪ siː jʊər ˈpæspɔːrt pliːz/',
          spanishText: 'Genial, aquí la veo. ¿Me permite su pasaporte? El desayuno empieza a las siete.',
          tip: 'Pregunta por el Wi-Fi o el ascensor si lo necesitas.',
        },
      },
      {
        suggestedReplyTarget: 'Here is my passport. What is the Wi-Fi password, please?',
        suggestedReplyRomanization: 'jiar is mai pas-port · uat is de uai-fai pas-uord',
        suggestedReplyEs: 'Aquí está mi pasaporte. ¿Cuál es la contraseña del Wi-Fi?',
        nextProfessorTurn: {
          role: 'professor',
          targetText: 'Here is your room key, room 405. The Wi-Fi password is written on the card. Enjoy your stay!',
          romanization: '/ɪnˈdʒɔɪ jʊər steɪ/',
          spanishText: 'Aquí tiene su llave, habitación 405. La clave del Wi-Fi está en la tarjeta. ¡Disfrute su estadía!',
        },
      },
    ],
  },
  {
    id: 'rp-en-taxi',
    language: 'en',
    titleEs: 'Tomar un taxi al aeropuerto',
    locationEs: 'Transporte urbano',
    minUnit: 25,
    openingTurn: {
      role: 'professor',
      targetText: 'Hi there! Where are we heading today?',
      romanization: '/wɛər ɑːr wiː ˈhɛdɪŋ təˈdeɪ/',
      spanishText: '¡Hola! ¿Hacia dónde vamos hoy?',
      tip: 'Indica tu destino con "To the airport, please" o "To this address".',
    },
    fallbackTurns: [
      {
        suggestedReplyTarget: 'To the airport, please. Could you tell me how long it takes?',
        suggestedReplyRomanization: 'tu di er-port plis · kud yu tel mi jau long it teiks',
        suggestedReplyEs: 'Al aeropuerto, por favor. ¿Podría decirme cuánto tarda?',
        nextProfessorTurn: {
          role: 'professor',
          targetText: 'With current traffic, about thirty minutes. Which terminal do you need?',
          romanization: '/əˈbaʊt ˈθɜːrti ˈmɪnɪts · wɪtʃ ˈtɜːrmɪnəl/',
          spanishText: 'Con el tráfico actual, unos treinta minutos. ¿Qué terminal necesita?',
          tip: 'Responde "International departures, please" o "Terminal 2".',
        },
      },
      {
        suggestedReplyTarget: 'International terminal, please. Do you take credit card?',
        suggestedReplyRomanization: 'in-ter-na-sho-nal ter-mi-nal plis · du yu teik kre-dit kard',
        suggestedReplyEs: 'Terminal internacional, por favor. ¿Acepta tarjeta?',
        nextProfessorTurn: {
          role: 'professor',
          targetText: 'Yes, card or cash works fine. Sit back and relax, we will be there soon.',
          romanization: '/jɛs · kɑːrd ɔːr kæʃ wɜːrks faɪn/',
          spanishText: 'Sí, tarjeta o efectivo está perfecto. Póngase cómodo, llegamos pronto.',
        },
      },
    ],
  },

  // CHINESE SCENARIOS
  {
    id: 'rp-zh-restaurant',
    language: 'zh',
    titleEs: 'Pedir comida sin picante',
    locationEs: 'Restaurante en China',
    minUnit: 1,
    openingTurn: {
      role: 'professor',
      targetText: '你好！请问几位？想吃点什么？',
      romanization: 'Nǐ hǎo! Qǐngwèn jǐ wèi? Xiǎng chī diǎn shénme?',
      spanishText: '¡Hola! ¿Para cuántas personas? ¿Qué le gustaría comer?',
      tip: 'Puedes empezar con "请给我菜单" (deme el menú) o pedir directo.',
    },
    fallbackTurns: [
      {
        suggestedReplyTarget: '请给我一杯水，不要放辣。',
        suggestedReplyRomanization: 'Qǐng gěi wǒ yī bēi shuǐ, bùyào fàng là.',
        suggestedReplyEs: 'Por favor deme un vaso de agua, sin picante.',
        nextProfessorTurn: {
          role: 'professor',
          targetText: '好的，没问题，我们做不辣的。您还需要米饭吗？',
          romanization: 'Hǎo de, méi wèntí, wǒmen zuò bù là de. Nín hái xūyào mǐfàn ma?',
          spanishText: 'Muy bien, sin problema, lo preparamos sin picante. ¿También necesita arroz?',
          tip: 'Di "需要，谢谢" (sí necesito, gracias) o "请结账" al terminar.',
        },
      },
      {
        suggestedReplyTarget: '需要一碗米饭，谢谢！请问多少钱？',
        suggestedReplyRomanization: 'Xūyào yī wǎn mǐfàn, xièxie! Qǐngwèn duōshǎo qián?',
        suggestedReplyEs: 'Necesito un tazón de arroz, ¡gracias! Disculpe, ¿cuánto cuesta?',
        nextProfessorTurn: {
          role: 'professor',
          targetText: '一共三十五块钱，请慢慢用！',
          romanization: 'Yīgòng sānshíwǔ kuài qián, qǐng mànmàn yòng!',
          spanishText: 'En total son 35 yuanes, ¡buen provecho!',
        },
      },
    ],
  },
  {
    id: 'rp-zh-taxi',
    language: 'zh',
    titleEs: 'Tomar un taxi y pedir que hablen despacio',
    locationEs: 'Taxi en Shanghái / Pekín',
    minUnit: 13,
    openingTurn: {
      role: 'professor',
      targetText: '您好，请问您要去哪里？',
      romanization: 'Nín hǎo, qǐngwèn nín yào qù nǎlǐ?',
      spanishText: 'Hola, ¿a dónde desea ir?',
      tip: 'Usa "师傅，请带我去..." (Maestro, lléveme a...).',
    },
    fallbackTurns: [
      {
        suggestedReplyTarget: '师傅，请带我去这个酒店。',
        suggestedReplyRomanization: 'Shīfu, qǐng dài wǒ qù zhège jiǔdiàn.',
        suggestedReplyEs: 'Conductor, por favor lléveme a este hotel.',
        nextProfessorTurn: {
          role: 'professor',
          targetText: '好的，大概二十分钟就到。请问您从哪个国家来的？',
          romanization: 'Hǎo de, dàgài èrshí fēnzhōng jiù dào. Qǐngwèn nín cóng nǎge guójiā lái de?',
          spanishText: 'De acuerdo, llegamos en unos 20 minutos. ¿De qué país viene?',
          tip: 'Si habló rápido, pide "请说慢一点，我刚学中文".',
        },
      },
      {
        suggestedReplyTarget: '请说慢一点，我刚学中文。谢谢师傅！',
        suggestedReplyRomanization: 'Qǐng shuō màn yīdiǎn, wǒ gāng xué Zhōngwén. Xièxie shīfu!',
        suggestedReplyEs: 'Por favor hable más despacio, acabo de empezar a aprender chino. ¡Gracias!',
        nextProfessorTurn: {
          role: 'professor',
          targetText: '您的中文已经很好了！到了，请拿好您的行李。',
          romanization: 'Nín de Zhōngwén yǐjīng hěn hǎo le! Dào le, qǐng ná hǎo nín de xíngli.',
          spanishText: '¡Su chino ya es muy bueno! Hemos llegado, por favor recoja su equipaje.',
        },
      },
    ],
  },
  {
    id: 'rp-zh-shop',
    language: 'zh',
    titleEs: 'Comprar en una tienda o mercado',
    locationEs: 'Tienda / Mercado',
    minUnit: 25,
    openingTurn: {
      role: 'professor',
      targetText: '欢迎光临！您想买什么？可以随便看看。',
      romanization: 'Huānyíng guānglín! Nín xiǎng mǎi shénme? Kěyǐ suíbiàn kànkan.',
      spanishText: '¡Bienvenido! ¿Qué desea comprar? Puede mirar tranquilo.',
      tip: 'Señala algo y pregunta "这个多少钱？" (¿cuánto cuesta esto?).',
    },
    fallbackTurns: [
      {
        suggestedReplyTarget: '请问，这个多少钱？可以便宜一点吗？',
        suggestedReplyRomanization: 'Qǐngwèn, zhège duōshǎo qián? Kěyǐ piányi yīdiǎn ma?',
        suggestedReplyEs: 'Disculpe, ¿cuánto cuesta esto? ¿Puede ser un poco más barato?',
        nextProfessorTurn: {
          role: 'professor',
          targetText: '本来一百块，给您八十块吧，很划算！',
          romanization: 'Běnlái yībǎi kuài, gěi nín bāshí kuài ba, hěn huásuàn!',
          spanishText: 'Normalmente cuesta 100, se lo dejo en 80 yuanes, ¡es muy buen precio!',
          tip: 'Acepta y pregunta cómo pagar: "好的，我买这个，可以刷卡吗？".',
        },
      },
      {
        suggestedReplyTarget: '好的，我要这个，谢谢您！',
        suggestedReplyRomanization: 'Hǎo de, wǒ yào zhège, xièxie nín!',
        suggestedReplyEs: 'Está bien, llevo este, ¡muchas gracias!',
        nextProfessorTurn: {
          role: 'professor',
          targetText: '谢谢惠顾，欢迎下次再来！',
          romanization: 'Xièxie huìgù, huānyíng xià cì zài lái!',
          spanishText: '¡Gracias por su compra, vuelva pronto!',
        },
      },
    ],
  },
];

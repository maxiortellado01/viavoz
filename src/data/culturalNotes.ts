import type {CulturalNote} from '../types';

export const CULTURAL_NOTES: CulturalNote[] = [
  // ENGLISH — 5 Etapas (cultura + falsos amigos)
  {
    id: 'cult-en-1',
    language: 'en',
    sectionId: 1,
    kind: 'falso-amigo',
    titleEs: 'Falso amigo: "Actually" no es "Actualmente"',
    summaryEs:
      'En inglés, "actually" significa "en realidad / de hecho". Si quieres decir "actualmente", usa "currently".',
    exampleTarget: 'Actually, I am currently learning English.',
    exampleRomanization: '/ˈæktʃuəli · aɪ æm ˈkɜːrəntli ˈlɜːrnɪŋ ˈɪŋɡlɪʃ/',
    exampleEs: 'En realidad, actualmente estoy aprendiendo inglés.',
  },
  {
    id: 'cult-en-1b',
    language: 'en',
    sectionId: 1,
    kind: 'etiqueta',
    titleEs: 'Cortesía básica: "Excuse me" vs "Sorry"',
    summaryEs:
      'Usa "Excuse me" antes de preguntar o para pedir paso; reserva "Sorry" cuando ya cometiste un error o tropiezo.',
    exampleTarget: 'Excuse me, where is the exit?',
    exampleRomanization: '/ɪkˈskjuːz miː · wɛər ɪz ði ˈɛɡzɪt/',
    exampleEs: 'Disculpe, ¿dónde está la salida?',
  },
  {
    id: 'cult-en-2',
    language: 'en',
    sectionId: 2,
    kind: 'cultura',
    titleEs: 'Propinas (Tip) en restaurantes y taxis',
    summaryEs:
      'En EE. UU. y Canadá, la propina suele ser del 15% al 20% porque no viene incluida en el precio del menú.',
    exampleTarget: 'Is service included, or should I leave a tip?',
    exampleRomanization: '/ɪz ˈsɜːrvɪs ɪnˈkluːdɪd/',
    exampleEs: '¿El servicio está incluido o debo dejar propina?',
  },
  {
    id: 'cult-en-2b',
    language: 'en',
    sectionId: 2,
    kind: 'falso-amigo',
    titleEs: 'Falso amigo: "Embarrassed" no es embarazada',
    summaryEs:
      '"Embarrassed" significa avergonzado/a. Para decir embarazada se usa "pregnant".',
    exampleTarget: 'Do not feel embarrassed to speak slowly.',
    exampleRomanization: '/duː nɒt fiːl ɪmˈbærəst/',
    exampleEs: 'No sientas vergüenza de hablar despacio.',
  },
  {
    id: 'cult-en-3',
    language: 'en',
    sectionId: 3,
    kind: 'falso-amigo',
    titleEs: 'Falso amigo: "Sensible" vs "Sensitive"',
    summaryEs:
      '"Sensible" significa sensato o práctico; si quieres decir "sensible" (emocional o al frío/dolor), di "sensitive".',
    exampleTarget: 'That is a sensible plan for cold weather.',
    exampleRomanization: '/ðæt ɪz ə ˈsɛnsəbəl plæn/',
    exampleEs: 'Ese es un plan sensato para el clima frío.',
  },
  {
    id: 'cult-en-4',
    language: 'en',
    sectionId: 4,
    kind: 'etiqueta',
    titleEs: '"I would like..." suena mucho más amable que "I want"',
    summaryEs:
      'En inglés, pedir diciendo "I want" puede sonar brusco en tiendas u hoteles. Cambia siempre a "I would like" o "Could I have".',
    exampleTarget: 'Could I have a bottle of water, please?',
    exampleRomanization: '/kʊd aɪ hæv ə ˈbɒtəl əv ˈwɔːtər pliːz/',
    exampleEs: '¿Podría darme una botella de agua, por favor?',
  },
  {
    id: 'cult-en-5',
    language: 'en',
    sectionId: 5,
    kind: 'cultura',
    titleEs: 'Cómo suavizar reclamos para que te ayuden rápido',
    summaryEs:
      'En aerolíneas y hoteles en inglés, empezar con "I appreciate your help" o "If possible" abre todas las puertas.',
    exampleTarget: 'I appreciate your help finding my suitcase.',
    exampleRomanization: '/aɪ əˈpriːʃieɪt jʊər hɛlp/',
    exampleEs: 'Agradezco mucho su ayuda para encontrar mi maleta.',
  },

  // CHINESE — 5 Etapas (cultura + etiqueta + falsos amigos)
  {
    id: 'cult-zh-1',
    language: 'zh',
    sectionId: 1,
    kind: 'cultura',
    titleEs: '¿Por qué en China te ofrecen agua caliente?',
    summaryEs:
      'Beber agua tibia o caliente (热水 rèshuǐ) se considera saludable todo el año. Si quieres agua fría, pide específicamente "bīngshuǐ" (冰水).',
    exampleTarget: '请给我一杯冰水。',
    exampleRomanization: 'Qǐng gěi wǒ yī bēi bīngshuǐ.',
    exampleEs: 'Por favor deme un vaso de agua fría.',
  },
  {
    id: 'cult-zh-1b',
    language: 'zh',
    sectionId: 1,
    kind: 'etiqueta',
    titleEs: 'Usar "您 (nín)" con mayores o personal de servicio',
    summaryEs:
      '"你 (nǐ)" es tú informal; agregar un corazón debajo forma "您 (nín)" (usted), ideal con taxistas, médicos o personas mayores.',
    exampleTarget: '您好，请问洗手间在哪里？',
    exampleRomanization: 'Nín hǎo, qǐngwèn xǐshǒujiān zài nǎlǐ?',
    exampleEs: 'Hola (formal), disculpe, ¿dónde está el baño?',
  },
  {
    id: 'cult-zh-2',
    language: 'zh',
    sectionId: 2,
    kind: 'cultura',
    titleEs: 'En China casi no se deja propina',
    summaryEs:
      'A diferencia de EE. UU., en restaurantes y taxis de China continental NO se acostumbra dejar propina; pagar el monto exacto (casi siempre por QR) es lo normal.',
    exampleTarget: '请问可以用手机付款吗？',
    exampleRomanization: 'Qǐngwèn kěyǐ yòng shǒujī fùkuǎn ma?',
    exampleEs: 'Disculpe, ¿puedo pagar con el teléfono?',
  },
  {
    id: 'cult-zh-2b',
    language: 'zh',
    sectionId: 2,
    kind: 'falso-amigo',
    titleEs: 'Cuidado con los tonos: 买 (mǎi comprar) vs 卖 (mài vender)',
    summaryEs:
      'Suenan casi idénticos en español, pero el 3.º tono (mǎi) es comprar y el 4.º tono descendente (mài) es vender.',
    exampleTarget: '我想买一张车票。',
    exampleRomanization: 'Wǒ xiǎng mǎi yī zhāng chēpiào.',
    exampleEs: 'Quiero comprar un boleto.',
  },
  {
    id: 'cult-zh-3',
    language: 'zh',
    sectionId: 3,
    kind: 'etiqueta',
    titleEs: 'Los clasificadores entre número y objeto (个, 杯, 张)',
    summaryEs:
      'En mandarín no dices "un café" directo: pones una palabra de medida entre el número y el sustantivo, como "一杯" (una taza) o "一个人" (una persona).',
    exampleTarget: '我们要两杯热茶。',
    exampleRomanization: 'Wǒmen yào liǎng bēi rèchá.',
    exampleEs: 'Queremos dos tazas de té caliente.',
  },
  {
    id: 'cult-zh-4',
    language: 'zh',
    sectionId: 4,
    kind: 'cultura',
    titleEs: 'Responder al halago con modestia ("哪里哪里")',
    summaryEs:
      'Si alguien te dice "¡Hablas muy bien chino!", responder "哪里哪里 (nǎlǐ nǎlǐ)" o "还在学习 (sigo aprendiendo)" suena muy educado y natural.',
    exampleTarget: '哪里哪里，我还在慢慢学习。',
    exampleRomanization: 'Nǎlǐ nǎlǐ, wǒ hái zài mànman xuéxí.',
    exampleEs: 'Qué va, todavía estoy aprendiendo poco a poco.',
  },
  {
    id: 'cult-zh-5',
    language: 'zh',
    sectionId: 5,
    kind: 'etiqueta',
    titleEs: 'Cómo resolver imprevistos diciendo "麻烦您了"',
    summaryEs:
      'Antes o después de pedir un favor complejo (cambiar habitación, reportar equipaje), decir "麻烦您了 (máfan nín le)" suaviza muchísimo la situación.',
    exampleTarget: '不好意思，麻烦您帮我查一下。',
    exampleRomanization: 'Bù hǎoyìsi, máfan nín bāng wǒ chá yīxià.',
    exampleEs: 'Disculpe, le molesto si me ayuda a revisarlo.',
  },
];

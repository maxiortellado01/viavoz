import type {EmergencyCardData} from '../types';

export const DEFAULT_EMERGENCY_CARD: EmergencyCardData = {
  travelerName: '',
  hotelName: '',
  hotelAddress: '',
  allergiesEs: 'Sin alergias conocidas',
  bloodType: '',
  emergencyContact: '',
};

export interface QuickEmergencyPhrase {
  id: string;
  labelEs: string;
  en: string;
  enPhonetic: string;
  zh: string;
  zhPinyin: string;
}

export const QUICK_EMERGENCY_PHRASES: QuickEmergencyPhrase[] = [
  {
    id: 'em-help',
    labelEs: 'Necesito ayuda urgente, por favor',
    en: 'I need urgent help, please.',
    enPhonetic: '/aɪ niːd ˈɜːrdʒənt hɛlp pliːz/',
    zh: '请帮帮我，这很紧急。',
    zhPinyin: 'Qǐng bāngbang wǒ, zhè hěn jǐnjí.',
  },
  {
    id: 'em-doctor',
    labelEs: 'Necesito un médico o ir al hospital',
    en: 'I need a doctor or to go to the hospital.',
    enPhonetic: '/aɪ niːd ə ˈdɒktər ɔːr tuː ɡoʊ tuː ðə ˈhɒspɪtəl/',
    zh: '我需要看医生，或者去医院。',
    zhPinyin: 'Wǒ xūyào kàn yīshēng, huòzhě qù yīyuàn.',
  },
  {
    id: 'em-allergy',
    labelEs: 'Soy alérgico/a y esto es peligroso para mí',
    en: 'I have a severe allergy. Please check the ingredients.',
    enPhonetic: '/aɪ hæv ə sɪˈvɪər ˈælərdʒi/',
    zh: '我有严重过敏，请帮我确认配料。',
    zhPinyin: 'Wǒ yǒu yánzhòng guòmǐn, qǐng bāng wǒ quèrèn pèiliào.',
  },
  {
    id: 'em-hotel',
    labelEs: 'Por favor, lléveme a este hotel / dirección',
    en: 'Please take me to this hotel / address.',
    enPhonetic: '/pliːz teɪk miː tuː ðɪs hoʊˈtɛl/',
    zh: '请带我去这个酒店 / 地址。',
    zhPinyin: 'Qǐng dài wǒ qù zhège jiǔdiàn / dìzhǐ.',
  },
  {
    id: 'em-passport',
    labelEs: 'Perdí mi pasaporte, ¿dónde está la policía?',
    en: 'I lost my passport. Where is the nearest police station?',
    enPhonetic: '/aɪ lɒst maɪ ˈpæspɔːrt/',
    zh: '我的护照丢了，请问最近的派出所在哪里？',
    zhPinyin: 'Wǒ de hùzhào diū le, qǐngwèn zuìjìn de pàichūsuǒ zài nǎlǐ?',
  },
  {
    id: 'em-no-spicy',
    labelEs: 'Sin picante y sin carne, por favor',
    en: 'No spicy food and no meat, please.',
    enPhonetic: '/noʊ ˈspaɪsi fuːd ænd noʊ miːt pliːz/',
    zh: '请不要放辣，也不要放肉。',
    zhPinyin: 'Qǐng bùyào fàng là, yě bùyào fàng ròu.',
  },
];

import type {LearningLang} from '../types';

export interface MissionPhrase {
  es: string;
  target: string;
  romanization: string;
  tip: string;
}

export interface MissionCheck {
  speakerLineTarget: string;
  speakerLineRomanization: string;
  promptEs: string;
  options: Array<{id: string; labelEs: string}>;
  correctId: string;
  explanationEs: string;
}

export interface SurvivalMissionLangContent {
  phrases: MissionPhrase[];
  checks: MissionCheck[];
  finalPromptEs: string;
  finalTarget: string;
  finalRomanization: string;
  acceptedVariants: string[];
}

export interface SurvivalMission {
  id: 'immigration' | 'hotel' | 'restaurant' | 'taxi';
  titleEs: string;
  subtitleEs: string;
  durationLabel: string;
  en: SurvivalMissionLangContent;
  zh: SurvivalMissionLangContent;
}

export const SURVIVAL_MISSIONS: SurvivalMission[] = [
  {
    id: 'immigration',
    titleEs: 'Migración y Aduana',
    subtitleEs: 'Pasaporte, motivo de viaje y equipaje en aeropuerto',
    durationLabel: '5 min',
    en: {
      phrases: [
        {
          es: 'Aquí tiene mi pasaporte',
          target: 'Here is my passport.',
          romanization: '/hɪər ɪz maɪ ˈpæspɔːrt/ · jiar is mai pásport',
          tip: 'Entrégalo sin funda plástica para agilizar el control.',
        },
        {
          es: 'Vengo de vacaciones / turismo',
          target: 'I am here on vacation.',
          romanization: '/aɪ æm hɪər ɒn veɪˈkeɪʃən/ · ai am jiar on veikeishon',
          tip: 'Respuesta breve y estándar ante el oficial de migración.',
        },
        {
          es: 'Me quedaré diez días',
          target: 'I will stay for ten days.',
          romanization: '/aɪ wɪl steɪ fɔːr tɛn deɪz/ · ai uil stei for ten deis',
          tip: 'Ten a mano el comprobante del hotel por si piden dirección.',
        },
        {
          es: '¿Dónde recojo mi equipaje?',
          target: 'Where is baggage claim?',
          romanization: '/wɛər ɪz ˈbæɡɪdʒ kleɪm/ · uer is báguech cleim',
          tip: 'Busca también carteles con el ícono de una maleta.',
        },
        {
          es: 'No tengo nada que declarar',
          target: 'Nothing to declare.',
          romanization: '/ˈnʌθɪŋ tuː dɪˈklɛər/ · názing tu diclér',
          tip: 'Úsalo si pasas por el canal verde de aduana.',
        },
      ],
      checks: [
        {
          speakerLineTarget: 'What is the purpose of your visit?',
          speakerLineRomanization: '/wɒt ɪz ðə ˈpɜːrpəs əv jʊər ˈvɪzɪt/',
          promptEs: 'El oficial de migración te pregunta esto. ¿Qué quiere saber?',
          options: [
            {id: 'a', labelEs: 'El motivo de tu viaje'},
            {id: 'b', labelEs: 'Cuánto dinero llevas en efectivo'},
            {id: 'c', labelEs: 'Tu número de asiento del avión'},
          ],
          correctId: 'a',
          explanationEs: '“Purpose of your visit” significa el motivo de tu visita.',
        },
        {
          speakerLineTarget: 'How long are you staying?',
          speakerLineRomanization: '/haʊ lɒŋ ɑːr juː ˈsteɪɪŋ/',
          promptEs: '¿Qué debes responder cuando escuchas esta pregunta?',
          options: [
            {id: 'a', labelEs: 'Decir en qué hotel te alojas'},
            {id: 'b', labelEs: 'Decir cuántos días o semanas te quedas'},
            {id: 'c', labelEs: 'Mostrar tu tarjeta de embarque'},
          ],
          correctId: 'b',
          explanationEs: '“How long are you staying?” pregunta por la duración de tu estadía.',
        },
        {
          speakerLineTarget: 'Please scan your fingerprints.',
          speakerLineRomanization: '/pliːz skæn jʊər ˈfɪŋɡərprɪnts/',
          promptEs: '¿Qué te pide hacer el agente en la ventanilla?',
          options: [
            {id: 'a', labelEs: 'Quitar el equipaje de mano'},
            {id: 'b', labelEs: 'Firmar el formulario de aduana'},
            {id: 'c', labelEs: 'Poner tus dedos en el lector de huellas'},
          ],
          correctId: 'c',
          explanationEs: '“Fingerprints” significa huellas dactilares.',
        },
      ],
      finalPromptEs: 'Di en inglés: "Vengo de vacaciones."',
      finalTarget: 'I am here on vacation.',
      finalRomanization: '/aɪ æm hɪər ɒn veɪˈkeɪʃən/',
      acceptedVariants: ['i am here on vacation', "i'm here on vacation", 'here on vacation'],
    },
    zh: {
      phrases: [
        {
          es: 'Aquí tiene mi pasaporte',
          target: '这是我的护照。',
          romanization: 'Zhè shì wǒ de hùzhào.',
          tip: 'hùzhào (护照) = pasaporte. Muy usado en aeropuerto y hotel.',
        },
        {
          es: 'Vengo de turismo',
          target: '我来旅游。',
          romanization: 'Wǒ lái lǚyóu.',
          tip: 'lǚyóu (旅游) = hacer turismo / viajar.',
        },
        {
          es: 'Me quedo diez días',
          target: '我住十天。',
          romanization: 'Wǒ zhù shí tiān.',
          tip: 'zhù (住) = alojarse / quedarse; tiān (天) = días.',
        },
        {
          es: '¿Dónde se recoge el equipaje?',
          target: '行李在哪里取？',
          romanization: 'Xíngli zài nǎlǐ qǔ?',
          tip: 'xíngli (行李) = equipaje; qǔ (取) = recoger.',
        },
        {
          es: 'No hablo bien chino',
          target: '我中文说得不好。',
          romanization: 'Wǒ Zhōngwén shuō de bù hǎo.',
          tip: 'Útil para que hablen más despacio o acepten tu pantalla.',
        },
      ],
      checks: [
        {
          speakerLineTarget: '请出示您的护照。',
          speakerLineRomanization: 'Qǐng chūshì nín de hùzhào.',
          promptEs: '¿Qué te está pidiendo el oficial en el mostrador?',
          options: [
            {id: 'a', labelEs: 'Que muestres tu pasaporte'},
            {id: 'b', labelEs: 'Que abras tu maleta'},
            {id: 'c', labelEs: 'Que compres un boleto de tren'},
          ],
          correctId: 'a',
          explanationEs: 'hùzhào (护照) es pasaporte; chūshì (出示) es mostrar.',
        },
        {
          speakerLineTarget: '您来中国做什么？',
          speakerLineRomanization: 'Nín lái Zhōngguó zuò shénme?',
          promptEs: 'El oficial pregunta por el motivo de tu viaje. ¿Cuál responde "Turismo"?',
          options: [
            {id: 'a', labelEs: '我来旅游 (Wǒ lái lǚyóu)'},
            {id: 'b', labelEs: '我要一杯水 (Wǒ yào yī bēi shuǐ)'},
            {id: 'c', labelEs: '多少钱 (Duōshao qián)'},
          ],
          correctId: 'a',
          explanationEs: '我来旅游 (Wǒ lái lǚyóu) significa “Vengo de turismo”.',
        },
        {
          speakerLineTarget: '请看镜头。',
          speakerLineRomanization: 'Qǐng kàn jìngtóu.',
          promptEs: 'En el control automático ves o escuchas esto. ¿Qué significa?',
          options: [
            {id: 'a', labelEs: 'Espere en la fila amarilla'},
            {id: 'b', labelEs: 'Por favor mire a la cámara'},
            {id: 'c', labelEs: 'Recoja su recibo abajo'},
          ],
          correctId: 'b',
          explanationEs: 'kàn (看) es mirar y jìngtóu (镜头) es lente/cámara.',
        },
      ],
      finalPromptEs: 'Di en chino: "Aquí tiene mi pasaporte."',
      finalTarget: '这是我的护照。',
      finalRomanization: 'Zhè shì wǒ de hùzhào.',
      acceptedVariants: ['这是我的护照', '我的护照'],
    },
  },
  {
    id: 'hotel',
    titleEs: 'Check-in de Hotel',
    subtitleEs: 'Reserva, llave de habitación, Wi-Fi y desayuno',
    durationLabel: '5 min',
    en: {
      phrases: [
        {
          es: 'Tengo una reserva a mi nombre',
          target: 'I have a reservation.',
          romanization: '/aɪ hæv ə ˌrɛzərˈveɪʃən/ · ai jav a reser-veishon',
          tip: 'Muestra tu pasaporte o el código de reserva en el móvil.',
        },
        {
          es: '¿Cuál es la contraseña del Wi-Fi?',
          target: 'What is the Wi-Fi password?',
          romanization: '/wɒt ɪz ðə ˈwaɪfaɪ ˈpæswɜːrd/ · uot is da uai-fai pasuerd',
          tip: 'A veces viene impresa dentro del sobre de la tarjeta llave.',
        },
        {
          es: '¿A qué hora es el desayuno?',
          target: 'What time is breakfast?',
          romanization: '/wɒt taɪm ɪz ˈbrɛkfəst/ · uot taim is brékfast',
          tip: 'Pregunta también en qué piso está el comedor.',
        },
        {
          es: '¿Puedo dejar mis maletas aquí?',
          target: 'Can I leave my luggage here?',
          romanization: '/kæn aɪ liːv maɪ ˈlʌɡɪdʒ hɪər/ · can ai liv mai láguech jiar',
          tip: 'Ideal si llegas antes de la hora de entrada o tras el check-out.',
        },
        {
          es: 'Mi llave no funciona',
          target: 'My room key is not working.',
          romanization: '/maɪ ruːm kiː ɪz nɒt ˈwɜːrkɪŋ/ · mai rum ki is not uérking',
          tip: 'Evita juntar la tarjeta magnética con el celular.',
        },
      ],
      checks: [
        {
          speakerLineTarget: 'Check-out is at eleven AM.',
          speakerLineRomanization: '/tʃɛk aʊt ɪz æt ɪˈlɛvən eɪ ɛm/',
          promptEs: '¿Qué te indica la recepcionista?',
          options: [
            {id: 'a', labelEs: 'Que el desayuno abre a las 11:00'},
            {id: 'b', labelEs: 'Que debes dejar la habitación antes de las 11:00 a.m.'},
            {id: 'c', labelEs: 'Que la habitación está en el piso 11'},
          ],
          correctId: 'b',
          explanationEs: '“Check-out” es la hora límite de salida del hotel.',
        },
        {
          speakerLineTarget: 'Your room is on the fifth floor, to the right.',
          speakerLineRomanization: '/jʊər ruːm ɪz ɒn ðə fɪfθ flɔːr tə ðə raɪt/',
          promptEs: '¿Dónde queda tu habitación?',
          options: [
            {id: 'a', labelEs: 'En el quinto piso, hacia la derecha'},
            {id: 'b', labelEs: 'En el cuarto piso, hacia la izquierda'},
            {id: 'c', labelEs: 'En planta baja frente a recepción'},
          ],
          correctId: 'a',
          explanationEs: '“Fifth floor” = quinto piso; “to the right” = a la derecha.',
        },
        {
          speakerLineTarget: 'Breakfast is included with your stay.',
          speakerLineRomanization: '/ˈbrɛkfəst ɪz ɪnˈkluːdɪd wɪð jʊər steɪ/',
          promptEs: '¿Qué significa esta frase?',
          options: [
            {id: 'a', labelEs: 'El desayuno tiene costo extra'},
            {id: 'b', labelEs: 'El desayuno ya está incluido'},
            {id: 'c', labelEs: 'No sirven desayuno los domingos'},
          ],
          correctId: 'b',
          explanationEs: '“Included” significa incluido en tu tarifa.',
        },
      ],
      finalPromptEs: 'Di en inglés: "Tengo una reserva."',
      finalTarget: 'I have a reservation.',
      finalRomanization: '/aɪ hæv ə ˌrɛzərˈveɪʃən/',
      acceptedVariants: ['i have a reservation', 'have a reservation'],
    },
    zh: {
      phrases: [
        {
          es: 'Tengo una reserva',
          target: '我预订了房间。',
          romanization: 'Wǒ yùdìng le fángjiān.',
          tip: 'yùdìng (预订) = reservar; fángjiān (房间) = habitación.',
        },
        {
          es: '¿Cuál es la clave del Wi-Fi?',
          target: 'Wi-Fi密码是多少？',
          romanization: 'Wi-Fi mìmǎ shì duōshao?',
          tip: 'mìmǎ (密码) = contraseña.',
        },
        {
          es: '¿A qué hora es el desayuno?',
          target: '早餐几点开始？',
          romanization: 'Zǎocān jǐ diǎn kāishǐ?',
          tip: 'zǎocān (早餐) = desayuno; jǐ diǎn (几点) = a qué hora.',
        },
        {
          es: '¿Puedo guardar el equipaje aquí?',
          target: '可以寄存行李吗？',
          romanization: 'Kěyǐ jìcún xíngli ma?',
          tip: 'jìcún (寄存) = guardar en depósito temporal.',
        },
        {
          es: 'La tarjeta de la puerta no abre',
          target: '房卡打不开门。',
          romanization: 'Fángkǎ dǎbukāi mén.',
          tip: 'fángkǎ (房卡) = tarjeta de habitación.',
        },
      ],
      checks: [
        {
          speakerLineTarget: '明天中午十二点退房。',
          speakerLineRomanization: 'Míngtiān zhōngwǔ shí’èr diǎn tuìfáng.',
          promptEs: '¿Qué te aclara la recepción?',
          options: [
            {id: 'a', labelEs: 'La salida (check-out) es mañana a las 12 del mediodía'},
            {id: 'b', labelEs: 'No hay agua caliente hasta las 12'},
            {id: 'c', labelEs: 'El depósito cuesta 12 yuanes'},
          ],
          correctId: 'a',
          explanationEs: 'tuìfáng (退房) = hacer el check-out / entregar habitación.',
        },
        {
          speakerLineTarget: '电梯在左边。',
          speakerLineRomanization: 'Diàntī zài zuǒbiān.',
          promptEs: '¿Qué te están señalando?',
          options: [
            {id: 'a', labelEs: 'El comedor está arriba'},
            {id: 'b', labelEs: 'El ascensor está a la izquierda'},
            {id: 'c', labelEs: 'La salida de emergencia está cerrada'},
          ],
          correctId: 'b',
          explanationEs: 'diàntī (电梯) = ascensor; zuǒbiān (左边) = izquierda.',
        },
        {
          speakerLineTarget: '含早餐吗？',
          speakerLineRomanization: 'Hán zǎocān ma?',
          promptEs: 'Si quieres saber si el desayuno está incluido, ¿qué significa esto?',
          options: [
            {id: 'a', labelEs: '¿Incluye desayuno?'},
            {id: 'b', labelEs: '¿Dónde está el baño?'},
            {id: 'c', labelEs: '¿Puedo pagar con tarjeta?'},
          ],
          correctId: 'a',
          explanationEs: 'hán (含) = incluir; zǎocān (早餐) = desayuno.',
        },
      ],
      finalPromptEs: 'Di en chino: "Tengo una reserva de habitación."',
      finalTarget: '我预订了房间。',
      finalRomanization: 'Wǒ yùdìng le fángjiān.',
      acceptedVariants: ['我预订了房间', '预订了房间'],
    },
  },
  {
    id: 'restaurant',
    titleEs: 'Restaurante y Alergias',
    subtitleEs: 'Pedir mesa, agua, comida sin picante y la cuenta',
    durationLabel: '5 min',
    en: {
      phrases: [
        {
          es: 'Una mesa para dos, por favor',
          target: 'A table for two, please.',
          romanization: '/ə ˈteɪbəl fɔːr tuː pliːz/ · a téibol for tu plis',
          tip: 'Cambia “two” por “one”, “three” o “four” según tu grupo.',
        },
        {
          es: 'Soy alérgico a los frutos secos',
          target: 'I am allergic to nuts.',
          romanization: '/aɪ æm əˈlɜːrdʒɪk tuː nʌts/ · ai am aléryic tu nats',
          tip: 'Puedes sustituir “nuts” por “shellfish” (mariscos) o “dairy” (lácteos).',
        },
        {
          es: 'Sin picante, por favor',
          target: 'Not spicy, please.',
          romanization: '/nɒt ˈspaɪsi pliːz/ · not spáisi plis',
          tip: 'Corto, claro y entendido en cualquier cocina.',
        },
        {
          es: '¿Tienen menú con fotos?',
          target: 'Do you have a picture menu?',
          romanization: '/duː juː hæv ə ˈpɪktʃər ˈmɛnjuː/ · du yu jav a píkcher menyu',
          tip: 'Muy útil cuando los nombres locales no tienen traducción.',
        },
        {
          es: 'La cuenta, por favor',
          target: 'The check, please.',
          romanization: '/ðə tʃɛk pliːz/ · da chek plis',
          tip: 'En EE.UU. se dice “check”; en Reino Unido suelen usar “bill”.',
        },
      ],
      checks: [
        {
          speakerLineTarget: 'Still or sparkling water?',
          speakerLineRomanization: '/stɪl ɔːr ˈspɑːrklɪŋ ˈwɔːtər/',
          promptEs: 'El camarero te ofrece agua. ¿Qué está preguntando?',
          options: [
            {id: 'a', labelEs: '¿Con o sin gas?'},
            {id: 'b', labelEs: '¿Fría o caliente?'},
            {id: 'c', labelEs: '¿Botella chica o grande?'},
          ],
          correctId: 'a',
          explanationEs: '“Still” es agua sin gas; “sparkling” es con gas.',
        },
        {
          speakerLineTarget: 'For here or to go?',
          speakerLineRomanization: '/fɔːr hɪər ɔːr tuː ɡoʊ/',
          promptEs: 'En una cafetería o comida rápida te preguntan esto:',
          options: [
            {id: 'a', labelEs: '¿Efectivo o tarjeta?'},
            {id: 'b', labelEs: '¿Para comer aquí o para llevar?'},
            {id: 'c', labelEs: '¿Con o sin hielo?'},
          ],
          correctId: 'b',
          explanationEs: '“For here” = para consumir aquí; “to go” = para llevar.',
        },
        {
          speakerLineTarget: 'This dish contains peanuts.',
          speakerLineRomanization: '/ðɪs dɪʃ kənˈteɪnz ˈpiːnʌts/',
          promptEs: 'Alerta importante del camarero:',
          options: [
            {id: 'a', labelEs: 'Este plato contiene maní/cacahuate'},
            {id: 'b', labelEs: 'Este plato demora 20 minutos'},
            {id: 'c', labelEs: 'Este plato es vegetariano'},
          ],
          correctId: 'a',
          explanationEs: '“Peanuts” = maní/cacahuates.',
        },
      ],
      finalPromptEs: 'Di en inglés: "La cuenta, por favor."',
      finalTarget: 'The check, please.',
      finalRomanization: '/ðə tʃɛk pliːz/',
      acceptedVariants: ['the check please', 'check please', 'the bill please'],
    },
    zh: {
      phrases: [
        {
          es: 'Dos personas, por favor',
          target: '两位，谢谢。',
          romanization: 'Liǎng wèi, xièxie.',
          tip: 'Al entrar muestra 2 dedos y di “Liǎng wèi”.',
        },
        {
          es: 'No como picante',
          target: '我不要辣。',
          romanization: 'Wǒ bù yào là.',
          tip: 'bù yào là (不要辣) = sin picante. Si quieres poquito: wēilà (微辣).',
        },
        {
          es: 'Soy alérgico al maní',
          target: '我对花生过敏。',
          romanization: 'Wǒ duì huāshēng guòmǐn.',
          tip: 'guòmǐn (过敏) = alergia; huāshēng (花生) = maní.',
        },
        {
          es: 'Agua caliente / fría',
          target: '请给我一杯水。',
          romanization: 'Qǐng gěi wǒ yī bēi shuǐ.',
          tip: 'En China suelen servir agua tibia/caliente gratis; para fría di bīng shuǐ (冰水).',
        },
        {
          es: 'La cuenta, por favor',
          target: '买单！',
          romanization: 'Mǎidān!',
          tip: 'Corta, natural y entendida en todo restaurante en China.',
        },
      ],
      checks: [
        {
          speakerLineTarget: '您要微辣还是不要辣？',
          speakerLineRomanization: 'Nín yào wēilà háishì bù yào là?',
          promptEs: '¿Qué te pregunta el restaurante sobre tu plato?',
          options: [
            {id: 'a', labelEs: '¿Lo quiere poco picante o nada picante?'},
            {id: 'b', labelEs: '¿Quiere arroz o fideos?'},
            {id: 'c', labelEs: '¿Para comer aquí o para llevar?'},
          ],
          correctId: 'a',
          explanationEs: 'wēilà (微辣) es poco picante; bù yào là (不要辣) es sin picante.',
        },
        {
          speakerLineTarget: '扫二维码点餐。',
          speakerLineRomanization: 'Sǎo èrwéimǎ diǎncān.',
          promptEs: 'Te señalan la mesa diciendo esto. ¿Qué debes hacer?',
          options: [
            {id: 'a', labelEs: 'Ir a pagar a la caja antes'},
            {id: 'b', labelEs: 'Escanear el código QR de la mesa para ver el menú y pedir'},
            {id: 'c', labelEs: 'Esperar afuera hasta que te llamen'},
          ],
          correctId: 'b',
          explanationEs: 'èrwéimǎ (二维码) = código QR; diǎncān (点餐) = pedir comida.',
        },
        {
          speakerLineTarget: '里面没有肉。',
          speakerLineRomanization: 'Lǐmiàn méiyǒu ròu.',
          promptEs: 'Preguntaste por los ingredientes y te dicen esto:',
          options: [
            {id: 'a', labelEs: 'Adentro no lleva carne'},
            {id: 'b', labelEs: 'Ya no queda ese plato hoy'},
            {id: 'c', labelEs: 'Viene con bebida incluida'},
          ],
          correctId: 'a',
          explanationEs: 'méiyǒu (没有) = no hay / no tiene; ròu (肉) = carne.',
        },
      ],
      finalPromptEs: 'Di en chino: "Sin picante, no quiero picante."',
      finalTarget: '我不要辣。',
      finalRomanization: 'Wǒ bù yào là.',
      acceptedVariants: ['我不要辣', '不要辣'],
    },
  },
  {
    id: 'taxi',
    titleEs: 'Taxi y Transporte',
    subtitleEs: 'Direcciones, metro, tarifas y paradas en ciudad',
    durationLabel: '5 min',
    en: {
      phrases: [
        {
          es: 'Por favor lléveme a esta dirección',
          target: 'Please take me to this address.',
          romanization: '/pliːz teɪk miː tuː ðɪs əˈdrɛs/ · plis teik mi tu dis adrés',
          tip: 'Muestra la pantalla o la Tarjeta de Emergencia al conductor.',
        },
        {
          es: '¿Cuánto cuesta hasta el centro?',
          target: 'How much is it to downtown?',
          romanization: '/haʊ mʌtʃ ɪz ɪt tuː ˈdaʊntaʊn/ · jau mach is it tu dáuntaun',
          tip: 'Úsalo antes de subir si el taxi no usa taxímetro.',
        },
        {
          es: '¿Cuál estación de metro es esta?',
          target: 'Which subway station is this?',
          romanization: '/wɪtʃ ˈsʌbweɪ ˈsteɪʃən ɪz ðɪs/ · uich sábuei steishon is dis',
          tip: 'En Londres el metro suele llamarse “Underground” o “Tube”.',
        },
        {
          es: 'Puede detenerse aquí, por favor',
          target: 'You can stop right here, please.',
          romanization: '/juː kæn stɒp raɪt hɪər pliːz/ · yu can stop rait jiar plis',
          tip: 'Útil cuando ya ves la entrada de tu hotel.',
        },
        {
          es: '¿Acepta tarjeta de crédito?',
          target: 'Do you take credit cards?',
          romanization: '/duː juː teɪk ˈkrɛdɪt kɑːrdz/ · du yu teik crédit cards',
          tip: 'Pregunta antes de subir por si solo aceptan efectivo.',
        },
      ],
      checks: [
        {
          speakerLineTarget: 'Transfer to the blue line at Central Station.',
          speakerLineRomanization: '/ˈtrænsfɜːr tuː ðə bluː laɪn æt ˈsɛntrəl ˈsteɪʃən/',
          promptEs: '¿Qué debes hacer en tu recorrido en metro?',
          options: [
            {id: 'a', labelEs: 'Hacer trasbordo a la línea azul en Estación Central'},
            {id: 'b', labelEs: 'Bajar y caminar hacia la salida norte'},
            {id: 'c', labelEs: 'Comprar otro boleto nuevo'},
          ],
          correctId: 'a',
          explanationEs: '“Transfer” en transporte público significa cambiar de línea / hacer trasbordo.',
        },
        {
          speakerLineTarget: 'Keep the change.',
          speakerLineRomanization: '/kiːp ðə tʃeɪndʒ/',
          promptEs: '¿Para qué sirve esta frase al pagar un taxi?',
          options: [
            {id: 'a', labelEs: 'Para pedir el recibo impreso'},
            {id: 'b', labelEs: 'Para decirle al chofer “quédese con el vuelto/cambio”'},
            {id: 'c', labelEs: 'Para preguntar si hay tráfico'},
          ],
          correctId: 'b',
          explanationEs: '“Keep the change” deja el cambio como propina.',
        },
        {
          speakerLineTarget: 'The train is delayed by ten minutes.',
          speakerLineRomanization: '/ðə treɪn ɪz dɪˈleɪd baɪ tɛn ˈmɪnɪts/',
          promptEs: 'Escuchas este anuncio en la estación. ¿Qué ocurre?',
          options: [
            {id: 'a', labelEs: 'El tren sale en la plataforma 10'},
            {id: 'b', labelEs: 'El tren tiene 10 minutos de retraso'},
            {id: 'c', labelEs: 'El tren termina su servicio en 10 minutos'},
          ],
          correctId: 'b',
          explanationEs: '“Delayed” significa demorado o retrasado.',
        },
      ],
      finalPromptEs: 'Di en inglés: "Por favor deténgase aquí."',
      finalTarget: 'Please stop here.',
      finalRomanization: '/pliːz stɒp hɪər/',
      acceptedVariants: ['please stop here', 'stop here please', 'stop right here'],
    },
    zh: {
      phrases: [
        {
          es: 'Lléveme a esta dirección',
          target: '请带我去这个地址。',
          romanization: 'Qǐng dài wǒ qù zhège dìzhǐ.',
          tip: 'Muestra el nombre en chino del hotel para evitar confusiones de pronunciación.',
        },
        {
          es: 'Pare aquí, por favor',
          target: '请在这里停车。',
          romanization: 'Qǐng zài zhèlǐ tíngchē.',
          tip: 'tíngchē (停车) = detener el auto / estacionar.',
        },
        {
          es: '¿Dónde está la estación de metro?',
          target: '地铁站在哪里？',
          romanization: 'Dìtiězhàn zài nǎlǐ?',
          tip: 'dìtiě (地铁) = metro; zhàn (站) = estación.',
        },
        {
          es: 'Quiero ir al aeropuerto',
          target: '我要去机场。',
          romanization: 'Wǒ yào qù jīchǎng.',
          tip: 'jīchǎng (机场) = aeropuerto.',
        },
        {
          es: '¿Cuánto cuesta esto?',
          target: '多少钱？',
          romanization: 'Duōshao qián?',
          tip: 'Úsalo para boletos o tarifas rápidas.',
        },
      ],
      checks: [
        {
          speakerLineTarget: '请问您去哪里？',
          speakerLineRomanization: 'Qǐngwèn nín qù nǎlǐ?',
          promptEs: 'Al subir al taxi, ¿qué te pregunta el chofer?',
          options: [
            {id: 'a', labelEs: '¿A dónde va usted?'},
            {id: 'b', labelEs: '¿Cuántas maletas trae?'},
            {id: 'c', labelEs: '¿Tiene efectivo sencillo?'},
          ],
          correctId: 'a',
          explanationEs: 'qù nǎlǐ (去哪里) = ¿ir a dónde?.',
        },
        {
          speakerLineTarget: '请系好安全带。',
          speakerLineRomanization: 'Qǐng jì hǎo ānquándài.',
          promptEs: 'El conductor señala el asiento diciendo esto:',
          options: [
            {id: 'a', labelEs: 'Cierre la ventana por favor'},
            {id: 'b', labelEs: 'Abróchese el cinturón de seguridad'},
            {id: 'c', labelEs: 'Pague al llegar al peaje'},
          ],
          correctId: 'b',
          explanationEs: 'ānquándài (安全带) = cinturón de seguridad.',
        },
        {
          speakerLineTarget: '前面堵车。',
          speakerLineRomanization: 'Qiánmiàn dǔchē.',
          promptEs: 'El taxi avanza lento y el chofer dice esto:',
          options: [
            {id: 'a', labelEs: 'Adelante hay tráfico / embotellamiento'},
            {id: 'b', labelEs: 'Ya llegamos a la esquina'},
            {id: 'c', labelEs: 'La calle está en construcción'},
          ],
          correctId: 'a',
          explanationEs: 'dǔchē (堵车) significa congestión de tráfico.',
        },
      ],
      finalPromptEs: 'Di en chino: "Por favor deténgase aquí."',
      finalTarget: '请在这里停车。',
      finalRomanization: 'Qǐng zài zhèlǐ tíngchē.',
      acceptedVariants: ['请在这里停车', '这里停车', '停车'],
    },
  },
];

export function getMissionContent(
  mission: SurvivalMission,
  lang: LearningLang,
): SurvivalMissionLangContent {
  return lang === 'zh' ? mission.zh : mission.en;
}

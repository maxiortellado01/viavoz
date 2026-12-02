import type {TutorLessonStep, TutorLevel} from '../types';

type RawStep = [
  es: string,
  target: string,
  romanization: string,
  explanationEs: string,
  pronunciationTip: string,
  acceptedTextVariants: string[],
  tokens?: string[],
  distractors?: string[],
];

type RawUnit = {
  level: number;
  titleEs: string;
  subtitleEs: string;
  steps: RawStep[];
};

const RAW_ENGLISH_UNITS: RawUnit[] = [
  // ETAPA 1: FUNDAMENTOS (1-12)
  {
    level: 1,
    titleEs: 'Unidad 1 · Primeros Saludos',
    subtitleEs: 'Saludar y despedirse con una sola palabra',
    steps: [
      ['Hola', 'Hello', '/həˈloʊ/ · je-lou', 'La "h" inicial inglesa suena suave como una "j" ligera.', 'Suelta aire suave en "je-" y cierra con "-lou".', ['hello', 'hi']],
      ['Adiós', 'Goodbye', '/ɡʊdˈbaɪ/ · gud-bai', 'Despedida cordial válida en cualquier momento del día.', 'Marca claro el final "-bai".', ['goodbye', 'bye']],
      ['Buenos días', 'Good morning', '/ɡʊd ˈmɔːrnɪŋ/ · gud mor-ning', 'Se usa desde la mañana hasta el mediodía.', 'La "g" final de "morning" casi no se marca.', ['good morning'], ['Good', 'morning'], ['night', 'hello']],
    ],
  },
  {
    level: 2,
    titleEs: 'Unidad 2 · Cortesía Esencial',
    subtitleEs: 'Las tres palabras que abren todas las puertas',
    steps: [
      ['Por favor', 'Please', '/pliːz/ · plis', 'Vuelve amable cualquier pedido, incluso de una sola palabra.', 'Alarga un poco la "i" ("pliis").', ['please']],
      ['Gracias', 'Thank you', '/θæŋk juː/ · zenk yu', 'Siempre va unida: "Thank" + "you".', 'Pon la punta de la lengua suavemente entre los dientes para "th".', ['thank you', 'thanks'], ['Thank', 'you'], ['please', 'hello']],
      ['De nada', 'You are welcome', '/juː ɑːr ˈwelkəm/ · yu ar uel-kam', 'Respuesta amable cuando alguien te agradece.', 'También oirás la forma corta "You\'re welcome".', ['you are welcome', "you're welcome", 'youre welcome'], ['You', 'are', 'welcome'], ['thank', 'please']],
    ],
  },
  {
    level: 3,
    titleEs: 'Unidad 3 · Respuestas Simples',
    subtitleEs: 'Confirmar, negar y pedir disculpas',
    steps: [
      ['Sí', 'Yes', '/jes/ · yes', 'Afirmación directa y clara.', 'Comienza como una "i" rápida seguida de "es".', ['yes']],
      ['No', 'No', '/noʊ/ · nou', 'Negación directa; suena un poco más cerrada al final que en español.', 'Redondea los labios al terminar en "ou".', ['no']],
      ['Disculpe', 'Excuse me', '/ɪkˈskjuːz miː/ · iks-kius mi', 'Para pedir permiso al pasar o llamar la atención con respeto.', 'Enfatiza "kius" en el centro.', ['excuse me'], ['Excuse', 'me'], ['sorry', 'you']],
    ],
  },
  {
    level: 4,
    titleEs: 'Unidad 4 · Personas Básicas',
    subtitleEs: 'Pronombres clave para hablar de ti y otros',
    steps: [
      ['Yo', 'I', '/aɪ/ · ai', 'En inglés siempre se escribe con mayúscula.', 'Suena exactamente como "ai".', ['i']],
      ['Tú / Usted', 'You', '/juː/ · yu', 'Sirve tanto para "tú" como para "usted" o "ustedes".', 'Alarga suavemente la "u".', ['you']],
      ['Nosotros', 'We', '/wiː/ · ui', 'Para referirte a tu grupo o familia.', 'Redondea los labios al inicio como una "u" rápida.', ['we']],
    ],
  },
  {
    level: 5,
    titleEs: 'Unidad 5 · Números 1 al 3',
    subtitleEs: 'Contar cantidades pequeñas al pedir',
    steps: [
      ['Uno', 'One', '/wʌn/ · uan', 'Aunque empieza con "o", se pronuncia como "uan".', 'No digas "one", di "uan".', ['one', '1']],
      ['Dos', 'Two', '/tuː/ · tu', 'La "w" es muda; suena directo como "tu".', 'Marca la "t" con un poquito de aire.', ['two', '2']],
      ['Tres', 'Three', '/θriː/ · zrii', 'Empieza con "th" suave entre los dientes antes de la "r".', 'Evita decir "tri" (eso sería árbol, "tree").', ['three', '3']],
    ],
  },
  {
    level: 6,
    titleEs: 'Unidad 6 · Números 4 al 10',
    subtitleEs: 'Números clave para precios y horarios',
    steps: [
      ['Cuatro', 'Four', '/fɔːr/ · for', 'Muy útil para mesas, entradas o boletos.', 'Suena con "o" abierta.', ['four', '4']],
      ['Cinco', 'Five', '/faɪv/ · faiv', 'Termina en "v" vibrando suavemente el labio inferior.', 'No la dejes sonar como "f" al final.', ['five', '5']],
      ['Diez', 'Ten', '/ten/ · ten', 'Número corto y fácil de pronunciar.', 'Vocal clara y breve.', ['ten', '10']],
    ],
  },
  {
    level: 7,
    titleEs: 'Unidad 7 · Bebidas Básicas',
    subtitleEs: 'Pedir lo indispensable para hidratarte',
    steps: [
      ['Agua', 'Water', '/ˈwɔːtər/ · uo-ter', 'En EE. UU. la "t" entre vocales suena suave, casi como "r" breve.', 'Redondea labios en "uo-" sin "g".', ['water']],
      ['Té', 'Tea', '/tiː/ · ti', 'Se pronuncia igual que la letra "T" en inglés.', 'Alarga la "i" ("tii").', ['tea']],
      ['Café', 'Coffee', '/ˈkɒfi/ · ko-fi', 'Acento fuerte en la primera sílaba.', 'Doble "f" suena como una "f" limpia.', ['coffee']],
    ],
  },
  {
    level: 8,
    titleEs: 'Unidad 8 · Comida Esencial',
    subtitleEs: 'Alimentos básicos en cualquier mesa',
    steps: [
      ['Pan', 'Bread', '/bred/ · bred', 'Aunque se escribe "ea", aquí suena como "e" corta.', 'No pronuncies "brid".', ['bread']],
      ['Arroz', 'Rice', '/raɪs/ · rais', 'La "i" suena como "ai" y la "e" final es muda.', 'Termina en "s" suave.', ['rice']],
      ['Fruta', 'Fruit', '/fruːt/ · frut', 'La "i" es muda; suena directo "frut".', 'Marca suave la "t" final.', ['fruit']],
    ],
  },
  {
    level: 9,
    titleEs: 'Unidad 9 · Familia Cercana',
    subtitleEs: 'Personas importantes al viajar juntos',
    steps: [
      ['Madre / Mamá', 'Mother', '/ˈmʌðər/ · ma-der', 'La "o" suena como una "a" relajada.', 'Suaviza la "th" intermedia.', ['mother', 'mom']],
      ['Padre / Papá', 'Father', '/ˈfɑːðər/ · fa-der', 'Acento en la primera sílaba "fa-".', 'Saca un poco de aire en la "f".', ['father', 'dad']],
      ['Amigo', 'Friend', '/frend/ · frend', 'La "i" no se pronuncia; suena "frend".', 'Mantén juntas "f" y "r".', ['friend']],
    ],
  },
  {
    level: 10,
    titleEs: 'Unidad 10 · Colores y Tamaños',
    subtitleEs: 'Describir objetos y maletas',
    steps: [
      ['Rojo', 'Red', '/red/ · red', 'R suave con la lengua doblada ligeramente atrás.', 'Evita vibrar la "r" como en español.', ['red']],
      ['Grande', 'Big', '/bɪɡ/ · big', 'Para tamaños de habitaciones, bebidas o ropa.', 'Vocal "i" corta y relajada.', ['big']],
      ['Pequeño', 'Small', '/smɔːl/ · smol', 'Empieza directo en "s", sin agregar una "e" antes.', 'Di "sssmol", no "esmol".', ['small']],
    ],
  },
  {
    level: 11,
    titleEs: 'Unidad 11 · Primeras Combinaciones I',
    subtitleEs: 'Unir palabras de las unidades anteriores',
    steps: [
      ['Agua, por favor', 'Water, please', '/ˈwɔːtər pliːz/ · uo-ter, plis', 'Sustantivo + cortesía: ya puedes pedir con educación.', 'Haz una breve pausa antes de "please".', ['water please', 'water, please'], ['Water,', 'please'], ['coffee', 'thank']],
      ['Un café, por favor', 'One coffee, please', '/wʌn ˈkɒfi pliːz/', 'Número + bebida + cortesía.', 'Pronuncia "uan ko-fi, plis".', ['one coffee please', 'one coffee, please'], ['One', 'coffee,', 'please'], ['two', 'tea']],
      ['Muchas gracias', 'Thank you very much', '/θæŋk juː ˈveri mʌtʃ/', '"Very much" intensifica el agradecimiento.', 'La "v" de "very" vibra con los dientes sobre el labio.', ['thank you very much', 'thanks very much'], ['Thank you', 'very', 'much'], ['please', 'good']],
    ],
  },
  {
    level: 12,
    titleEs: 'Unidad 12 · Primeras Combinaciones II',
    subtitleEs: 'Expresar límites y pedir paciencia',
    steps: [
      ['Lo siento mucho', 'I am very sorry', '/aɪ æm ˈveri ˈsɒri/', 'Forma cálida de disculparse.', 'Acentúa "so-" en "sorry".', ['i am very sorry', "i'm very sorry", 'sorry'], ['I am', 'very', 'sorry'], ['happy', 'please']],
      ['No entiendo', 'I do not understand', '/aɪ duː nɒt ˌʌndərˈstænd/', 'Frase salvavidas cuando alguien habla rápido.', 'También puedes decir "I don’t understand".', ['i do not understand', "i don't understand", 'i dont understand'], ['I', 'do', 'not', 'understand'], ['you', 'know']],
      ['Hablo un poco de inglés', 'I speak a little English', '/aɪ spiːk ə ˈlɪtəl ˈɪŋɡlɪʃ/', 'Prepara a tu interlocutor para hablar más claro.', 'Empieza "speak" directo en la "s".', ['i speak a little english'], ['I speak', 'a little', 'English'], ['very', 'Spanish']],
    ],
  },

  // ETAPA 2: SUPERVIVENCIA Y CIUDAD (13-24)
  {
    level: 13,
    titleEs: 'Unidad 13 · Presentarse',
    subtitleEs: 'Decir tu nombre y origen con naturalidad',
    steps: [
      ['Mucho gusto', 'Nice to meet you', '/naɪs tuː miːt juː/', 'Saludo cordial al conocer a alguien por primera vez.', '"Nice" suena "nais".', ['nice to meet you'], ['Nice', 'to', 'meet', 'you'], ['see', 'hello']],
      ['Mi nombre es...', 'My name is Carlos', '/maɪ neɪm ɪz ˈkɑːrlos/', 'Cambia "Carlos" por tu propio nombre.', '"Name" suena "neim".', ['my name is carlos', 'my name is'], ['My', 'name', 'is', 'Carlos'], ['your', 'are']],
      ['Soy de Argentina', 'I am from Argentina', '/aɪ æm frɒm ˌɑːrdʒənˈtiːnə/', '"From" indica tu país de origen.', 'Cierra los labios en la "m" de "from".', ['i am from argentina', "i'm from argentina", 'i am from'], ['I am', 'from', 'Argentina'], ['to', 'here']],
    ],
  },
  {
    level: 14,
    titleEs: 'Unidad 14 · Pedir Ayuda',
    subtitleEs: 'Conseguir apoyo rápido en cualquier lugar',
    steps: [
      ['¡Ayuda!', 'Help!', '/help/ · jelp', 'Una palabra corta cuando necesitas atención inmediata.', 'Aspira la "h" como una "j" suave.', ['help']],
      ['Necesito ayuda', 'I need help', '/aɪ niːd help/', '"Need" significa necesitar.', 'Alarga la "i" de "need" ("niid").', ['i need help'], ['I', 'need', 'help'], ['want', 'you']],
      ['¿Habla español?', 'Do you speak Spanish?', '/duː juː spiːk ˈspænɪʃ/', '"Do you..." abre preguntas en presente.', 'Sube ligeramente el tono al final.', ['do you speak spanish'], ['Do', 'you', 'speak', 'Spanish?'], ['English', 'I']],
    ],
  },
  {
    level: 15,
    titleEs: 'Unidad 15 · Orientación Básica',
    subtitleEs: 'Preguntar dónde está algo y seguir indicaciones',
    steps: [
      ['¿Dónde está...?', 'Where is it?', '/wɛər ɪz ɪt/', '"Where" pregunta por ubicación.', 'Pronuncia "uer is it".', ['where is it'], ['Where', 'is', 'it?'], ['what', 'are']],
      ['A la derecha', 'To the right', '/tuː ðə raɪt/', 'La "gh" en "right" no se pronuncia; suena "rait".', 'Suaviza la "r" inicial.', ['to the right', 'right'], ['To', 'the', 'right'], ['left', 'here']],
      ['A la izquierda', 'To the left', '/tuː ðə left/', '"Left" es directo y corto.', 'Marca la "t" al final.', ['to the left', 'left'], ['To', 'the', 'left'], ['right', 'there']],
    ],
  },
  {
    level: 16,
    titleEs: 'Unidad 16 · Lugares Esenciales',
    subtitleEs: 'Baño, entrada y salida en edificios',
    steps: [
      ['¿Dónde está el baño?', 'Where is the bathroom?', '/wɛər ɪz ðə ˈbæθruːm/', 'Una de las preguntas más útiles en viaje.', 'La "th" de "bathroom" suena suave.', ['where is the bathroom', "where's the bathroom"], ['Where', 'is', 'the', 'bathroom?'], ['hotel', 'what']],
      ['La entrada', 'The entrance', '/ði ˈentrəns/', 'Antes de vocal ("e"), "the" suele sonar "di".', 'Acentúa "en-".', ['the entrance', 'entrance'], ['The', 'entrance'], ['exit', 'street']],
      ['La salida', 'The exit', '/ði ˈeksɪt/', 'Verás esta palabra en carteles luminosos de todo el mundo.', 'Pronuncia "eks-it".', ['the exit', 'exit'], ['The', 'exit'], ['entrance', 'door']],
    ],
  },
  {
    level: 17,
    titleEs: 'Unidad 17 · En la Cafetería',
    subtitleEs: 'Personalizar tu bebida favorita',
    steps: [
      ['Quisiera un café, por favor', 'I would like a coffee, please', '/aɪ wʊd laɪk ə ˈkɒfi pliːz/', '"I would like" es más amable que "I want".', 'La "l" de "would" es muda.', ['i would like a coffee please', 'i would like a coffee, please', "i'd like a coffee please"], ['I would', 'like', 'a coffee,', 'please'], ['water', 'have']],
      ['Sin azúcar', 'Without sugar', '/wɪˈðaʊt ˈʃʊɡər/', '"Without" significa "sin".', '"Sugar" empieza con sonido "sh" ("shu-gar").', ['without sugar'], ['Without', 'sugar'], ['with', 'milk']],
      ['Para llevar, por favor', 'To go, please', '/tuː ɡoʊ pliːz/', 'En cafeterías de EE. UU. se usa "to go" para llevar.', 'Para tomar allí dicen "for here".', ['to go please', 'to go, please'], ['To', 'go,', 'please'], ['here', 'thank']],
    ],
  },
  {
    level: 18,
    titleEs: 'Unidad 18 · En el Restaurante I',
    subtitleEs: 'Pedir el menú y cerrar la comida',
    steps: [
      ['El menú, por favor', 'The menu, please', '/ðə ˈmenjuː pliːz/', 'Pídelo apenas te sientes en la mesa.', 'Pronuncia "men-iu".', ['the menu please', 'the menu, please'], ['The', 'menu,', 'please'], ['check', 'water']],
      ['Tengo hambre', 'I am hungry', '/aɪ æm ˈhʌŋɡri/', 'En inglés no se "tiene" hambre, se "está" hambriento ("I am hungry").', 'Suena "jan-gri".', ['i am hungry', "i'm hungry"], ['I', 'am', 'hungry'], ['thirsty', 'you']],
      ['La cuenta, por favor', 'The check, please', '/ðə tʃek pliːz/', 'En EE. UU. piden "the check"; en Reino Unido también "the bill".', 'Vocal corta en "check".', ['the check please', 'the check, please', 'the bill please'], ['The', 'check,', 'please'], ['menu', 'money']],
    ],
  },
  {
    level: 19,
    titleEs: 'Unidad 19 · En el Restaurante II',
    subtitleEs: 'Preferencias y halagos a la cocina',
    steps: [
      ['Está delicioso', 'It is delicious', '/ɪt ɪz dɪˈlɪʃəs/', '"It is" se usa para referirse a una cosa o plato.', '"Delicious" suena "di-LI-shas".', ['it is delicious', "it's delicious"], ['It', 'is', 'delicious'], ['spicy', 'bad']],
      ['Sin picante, por favor', 'Not spicy, please', '/nɒt ˈspaɪsi pliːz/', 'Indispensable si prefieres comida suave.', 'Empieza "spicy" en "s", sin "e".', ['not spicy please', 'not spicy, please'], ['Not', 'spicy,', 'please'], ['very', 'hot']],
      ['Soy vegetariano', 'I am vegetarian', '/aɪ æm ˌvedʒəˈteəriən/', 'Para aclarar tu dieta antes de ordenar.', 'La "v" vibra suavemente al inicio.', ['i am vegetarian', "i'm vegetarian"], ['I', 'am', 'vegetarian'], ['hungry', 'allergic']],
    ],
  },
  {
    level: 20,
    titleEs: 'Unidad 20 · Precios y Compras',
    subtitleEs: 'Preguntar cuánto cuesta y pagar',
    steps: [
      ['¿Cuánto cuesta esto?', 'How much is this?', '/haʊ mʌtʃ ɪz ðɪs/', '"How much" se usa para precios y cantidades no contables.', '"Much" suena "mach".', ['how much is this', 'how much does this cost'], ['How', 'much', 'is', 'this?'], ['many', 'where']],
      ['Es demasiado caro', 'It is too expensive', '/ɪt ɪz tuː ɪkˈspensɪv/', '"Too" delante de un adjetivo significa "demasiado".', 'Acentúa "-pen-" en "expensive".', ['it is too expensive', "it's too expensive"], ['It is', 'too', 'expensive'], ['cheap', 'very']],
      ['¿Puedo pagar con tarjeta?', 'Can I pay by card?', '/kæn aɪ peɪ baɪ kɑːrd/', '"Can I..." sirve para pedir permiso o posibilidad.', 'Marca suave la "d" al final de "card".', ['can i pay by card', 'can i pay with card'], ['Can I', 'pay', 'by', 'card?'], ['cash', 'free']],
    ],
  },
  {
    level: 21,
    titleEs: 'Unidad 21 · Transporte Urbano',
    subtitleEs: 'Moverse en metro y autobús',
    steps: [
      ['La estación de metro', 'The subway station', '/ðə ˈsʌbweɪ ˈsteɪʃən/', 'En Nueva York dicen "subway"; en Londres "underground" o "tube".', 'Acentúa "sab-" en "subway".', ['the subway station', 'subway station'], ['The', 'subway', 'station'], ['airport', 'bus']],
      ['¿Dónde está la parada de autobús?', 'Where is the bus stop?', '/wɛər ɪz ðə bʌs stɒp/', 'Une "Where is" + "bus stop".', '"Bus" suena como "bas".', ['where is the bus stop'], ['Where is', 'the', 'bus', 'stop?'], ['train', 'taxi']],
      ['Un boleto de ida y vuelta', 'A round-trip ticket', '/ə raʊnd trɪp ˈtɪkɪt/', '"Round-trip" = ida y vuelta; solo ida = "one-way".', '"Ticket" acentúa la primera sílaba.', ['a round-trip ticket', 'a round trip ticket'], ['A', 'round-trip', 'ticket'], ['one-way', 'card']],
    ],
  },
  {
    level: 22,
    titleEs: 'Unidad 22 · En el Taxi',
    subtitleEs: 'Dar direcciones claras al conductor',
    steps: [
      ['Necesito un taxi', 'I need a taxi', '/aɪ niːd ə ˈtæksi/', 'Frase directa para pedir vehículo en recepción o calle.', 'La "a" de "taxi" es abierta.', ['i need a taxi'], ['I', 'need', 'a', 'taxi'], ['bus', 'want']],
      ['Lléveme a esta dirección', 'Take me to this address', '/teɪk miː tuː ðɪs əˈdres/', 'Muestra el mapa en la pantalla mientras dices esta frase.', '"Take" suena "teik".', ['take me to this address'], ['Take me', 'to', 'this', 'address'], ['hotel', 'here']],
      ['Por favor pare aquí', 'Please stop here', '/pliːz stɒp hɪər/', 'Indica justo dónde bajar.', 'Empieza "stop" directo en "s".', ['please stop here'], ['Please', 'stop', 'here'], ['go', 'there']],
    ],
  },
  {
    level: 23,
    titleEs: 'Unidad 23 · En el Hotel I',
    subtitleEs: 'Llegada y registro en recepción',
    steps: [
      ['Tengo una reserva', 'I have a reservation', '/aɪ hæv ə ˌrezərˈveɪʃən/', '"Have" significa tener.', 'Pronuncia la "h" suave como "jaf".', ['i have a reservation'], ['I', 'have', 'a', 'reservation'], ['need', 'room']],
      ['La llave de mi habitación', 'My room key', '/maɪ ruːm kiː/', '"Room" (cuarto) va antes que "key" (llave).', '"Key" suena "kii".', ['my room key', 'room key'], ['My', 'room', 'key'], ['door', 'hotel']],
      ['¿Dónde está el ascensor?', 'Where is the elevator?', '/wɛər ɪz ði ˈelɪveɪtər/', 'En Reino Unido suelen llamarlo "lift".', 'Marca "e-le-vei-ter".', ['where is the elevator', 'where is the lift'], ['Where', 'is', 'the', 'elevator?'], ['stairs', 'bathroom']],
    ],
  },
  {
    level: 24,
    titleEs: 'Unidad 24 · En el Hotel II',
    subtitleEs: 'Wi-Fi, desayuno y salida',
    steps: [
      ['¿Cuál es la contraseña del Wi-Fi?', 'What is the Wi-Fi password?', '/wɒt ɪz ðə ˈwaɪfaɪ ˈpæswɜːrd/', '"What is..." pregunta por un dato o nombre.', '"Wi-Fi" suena "uai-fai".', ['what is the wifi password', 'what is the wi-fi password'], ['What is', 'the', 'Wi-Fi', 'password?'], ['where', 'key']],
      ['¿Está incluido el desayuno?', 'Is breakfast included?', '/ɪz ˈbrekfəst ɪnˈkluːdɪd/', 'Pregunta útil al hacer check-in.', '"Breakfast" suena "brek-fast".', ['is breakfast included'], ['Is', 'breakfast', 'included?'], ['lunch', 'free']],
      ['Quisiera hacer el check-out', 'I would like to check out', '/aɪ wʊd laɪk tuː tʃek aʊt/', '"Check out" es entregar la habitación al salir.', 'Di "check aut".', ['i would like to check out'], ['I would', 'like to', 'check', 'out'], ['in', 'stay']],
    ],
  },

  // ETAPA 3: VIDA DIARIA Y TIEMPO (25-36)
  {
    level: 25,
    titleEs: 'Unidad 25 · Días y Referencias',
    subtitleEs: 'Ubicar acciones en hoy, ayer y mañana',
    steps: [
      ['Hoy es un buen día', 'Today is a good day', '/təˈdeɪ ɪz ə ɡʊd deɪ/', '"Today" significa hoy.', 'Suena "tu-dei".', ['today is a good day'], ['Today', 'is', 'a', 'good day'], ['tomorrow', 'bad']],
      ['Nos vemos mañana', 'See you tomorrow', '/siː juː təˈmɒroʊ/', 'Despedida común cuando volverán a verse al día siguiente.', 'Acentúa "-mo-" en "tomorrow".', ['see you tomorrow'], ['See', 'you', 'tomorrow'], ['yesterday', 'today']],
      ['Llegué ayer', 'I arrived yesterday', '/aɪ əˈraɪvd ˈjestərdeɪ/', '"-ed" al final marca el pasado regular.', '"Yesterday" suena "yes-ter-dei".', ['i arrived yesterday'], ['I', 'arrived', 'yesterday'], ['tomorrow', 'leave']],
    ],
  },
  {
    level: 26,
    titleEs: 'Unidad 26 · La Hora y Citas',
    subtitleEs: 'Preguntar y coordinar horarios',
    steps: [
      ['¿Qué hora es?', 'What time is it?', '/wɒt taɪm ɪz ɪt/', 'Literalmente "¿qué tiempo es ello?".', 'Une "is it" suave.', ['what time is it'], ['What', 'time', 'is', 'it?'], ['where', 'day']],
      ['A las ocho de la mañana', 'At eight in the morning', '/æt eɪt ɪn ðə ˈmɔːrnɪŋ/', 'Para horas exactas se usa la preposición "at".', '"Eight" suena igual que "eit".', ['at eight in the morning'], ['At', 'eight', 'in the', 'morning'], ['on', 'night']],
      ['Perdón por llegar tarde', 'Sorry I am late', '/ˈsɒri aɪ æm leɪt/', '"Late" significa tarde (fuera de hora).', '"Late" suena "leit".', ['sorry i am late', "sorry i'm late"], ['Sorry', 'I am', 'late'], ['early', 'now']],
    ],
  },
  {
    level: 27,
    titleEs: 'Unidad 27 · El Clima',
    subtitleEs: 'Comentar el tiempo al conversar',
    steps: [
      ['Hace mucho calor hoy', 'It is very hot today', '/ɪt ɪz ˈveri hɒt təˈdeɪ/', 'El clima en inglés siempre usa "It is...".', 'Aspira suave "hot" como "jot".', ['it is very hot today', "it's very hot today"], ['It is', 'very', 'hot', 'today'], ['cold', 'rain']],
      ['Hace frío afuera', 'It is cold outside', '/ɪt ɪz koʊld ˈaʊtsaɪd/', '"Outside" = afuera; adentro = "inside".', 'Suena "kould aut-said".', ['it is cold outside', "it's cold outside"], ['It is', 'cold', 'outside'], ['hot', 'inside']],
      ['Está lloviendo ahora', 'It is raining now', '/ɪt ɪz ˈreɪnɪŋ naʊ/', '"-ing" indica acción que ocurre en este momento.', '"Raining" suena "rei-ning".', ['it is raining now', "it's raining now"], ['It is', 'raining', 'now'], ['sunny', 'yesterday']],
    ],
  },
  {
    level: 28,
    titleEs: 'Unidad 28 · Ropa y Tallas',
    subtitleEs: 'Comprar ropa con la talla correcta',
    steps: [
      ['¿Puedo probármelo?', 'Can I try it on?', '/kæn aɪ traɪ ɪt ɒn/', '"Try on" significa probarse una prenda.', 'Suena "trai it on".', ['can i try it on'], ['Can I', 'try', 'it', 'on?'], ['buy', 'off']],
      ['¿Tiene talla mediana?', 'Do you have a medium size?', '/duː juː hæv ə ˈmiːdiəm saɪz/', '"Medium" = mediana; "Large" = grande.', '"Size" suena "saiz".', ['do you have a medium size'], ['Do you', 'have', 'a medium', 'size?'], ['small', 'price']],
      ['Me gusta esta camisa', 'I like this shirt', '/aɪ laɪk ðɪs ʃɜːrt/', '"This" señala algo cercano.', '"Shirt" suena con "sh" suave ("shert").', ['i like this shirt'], ['I', 'like', 'this', 'shirt'], ['shoes', 'need']],
    ],
  },
  {
    level: 29,
    titleEs: 'Unidad 29 · Salud y Farmacia',
    subtitleEs: 'Describir síntomas sencillos',
    steps: [
      ['Me duele la cabeza', 'I have a headache', '/aɪ hæv ə ˈhedeɪk/', '"Ache" unido a una parte del cuerpo significa dolor.', '"Headache" suena "jed-eik".', ['i have a headache'], ['I', 'have', 'a', 'headache'], ['fever', 'need']],
      ['Necesito una farmacia', 'I need a pharmacy', '/aɪ niːd ə ˈfɑːrməsi/', 'En EE. UU. también las llaman "drugstore".', '"Ph" suena como "f" ("far-ma-si").', ['i need a pharmacy'], ['I', 'need', 'a', 'pharmacy'], ['doctor', 'hotel']],
      ['Tengo fiebre', 'I have a fever', '/aɪ hæv ə ˈfiːvər/', 'Importante para explicar cómo te sientes.', 'Suena "fii-ver".', ['i have a fever'], ['I', 'have', 'a', 'fever'], ['cold', 'pain']],
    ],
  },
  {
    level: 30,
    titleEs: 'Unidad 30 · Gustos y Preferencias',
    subtitleEs: 'Expresar lo que prefieres',
    steps: [
      ['Me gusta mucho la música', 'I really like music', '/aɪ ˈrɪəli laɪk ˈmjuːzɪk/', '"Really" refuerza "like" de forma natural.', '"Music" suena "miu-zik".', ['i really like music'], ['I', 'really', 'like', 'music'], ['hate', 'food']],
      ['No me gusta esperar', 'I do not like waiting', '/aɪ duː nɒt laɪk ˈweɪtɪŋ/', 'Después de "like" suele usarse verbo con "-ing".', '"Waiting" = esperando.', ['i do not like waiting', "i don't like waiting"], ['I do not', 'like', 'waiting'], ['want', 'going']],
      ['Prefiero el té al café', 'I prefer tea over coffee', '/aɪ prɪˈfɜːr tiː ˈoʊvər ˈkɒfi/', '"Prefer A over B" compara dos gustos.', 'Acentúa "-fer" en "prefer".', ['i prefer tea over coffee'], ['I', 'prefer', 'tea', 'over coffee'], ['water', 'under']],
    ],
  },
  {
    level: 31,
    titleEs: 'Unidad 31 · Rutina de la Mañana',
    subtitleEs: 'Contar hábitos diarios',
    steps: [
      ['Me levanto temprano', 'I wake up early', '/aɪ weɪk ʌp ˈɜːrli/', '"Wake up" = despertarse.', '"Early" suena "er-li".', ['i wake up early'], ['I', 'wake up', 'early'], ['late', 'sleep']],
      ['Desayuno a las ocho', 'I eat breakfast at eight', '/aɪ iːt ˈbrekfəst æt eɪt/', '"Eat breakfast" es desayunar.', 'Une "eat" + "breakfast".', ['i eat breakfast at eight'], ['I eat', 'breakfast', 'at', 'eight'], ['dinner', 'in']],
      ['Voy al trabajo en tren', 'I go to work by train', '/aɪ ɡoʊ tuː wɜːrk baɪ treɪn/', 'Para medios de transporte usamos "by" + transporte.', 'Di "bai trein".', ['i go to work by train'], ['I go', 'to work', 'by', 'train'], ['home', 'on']],
    ],
  },
  {
    level: 32,
    titleEs: 'Unidad 32 · Trabajo y Oficina',
    subtitleEs: 'Vocabulario laboral cotidiano',
    steps: [
      ['Tengo una reunión ahora', 'I have a meeting now', '/aɪ hæv ə ˈmiːtɪŋ naʊ/', '"Meeting" significa reunión o junta.', 'Alarga la "i" en "mi-ting".', ['i have a meeting now'], ['I have', 'a', 'meeting', 'now'], ['work', 'later']],
      ['Trabajo desde casa', 'I work from home', '/aɪ wɜːrk frɒm hoʊm/', 'Expresión muy usada en trabajo remoto.', 'Aspira la "h" de "home" ("joum").', ['i work from home'], ['I', 'work', 'from', 'home'], ['office', 'at']],
      ['Estoy un poco ocupado', 'I am a bit busy', '/aɪ æm ə bɪt ˈbɪzi/', '"A bit" suaviza el tono ("un poco").', '"Busy" suena "bi-zi".', ['i am a bit busy', "i'm a bit busy", 'i am busy'], ['I am', 'a bit', 'busy'], ['free', 'tired']],
    ],
  },
  {
    level: 33,
    titleEs: 'Unidad 33 · Tiempo Libre',
    subtitleEs: 'Hablar de pasatiempos y descanso',
    steps: [
      ['Me gusta caminar por el parque', 'I like walking in the park', '/aɪ laɪk ˈwɔːkɪŋ ɪn ðə pɑːrk/', 'La "l" en "walk" es muda: suena "uo-king".', 'No pronuncies la "l".', ['i like walking in the park'], ['I like', 'walking', 'in', 'the park'], ['running', 'home']],
      ['Leo un libro cada noche', 'I read a book every night', '/aɪ riːd ə bʊk ˈevri naɪt/', '"Every night" = todas las noches.', '"Night" suena "nait".', ['i read a book every night'], ['I read', 'a book', 'every', 'night'], ['day', 'write']],
      ['Veo películas los fines de semana', 'I watch movies on weekends', '/aɪ wɒtʃ ˈmuːviz ɒn ˈwiːkendz/', 'Con días y fines de semana se usa "on".', '"Movies" suena "mu-vis".', ['i watch movies on weekends'], ['I watch', 'movies', 'on', 'weekends'], ['at', 'books']],
    ],
  },
  {
    level: 34,
    titleEs: 'Unidad 34 · Hablar del Pasado I',
    subtitleEs: 'Verbos irregulares frecuentes en pasado',
    steps: [
      ['Fui al museo', 'I went to the museum', '/aɪ went tuː ðə mjuːˈziːəm/', '"Went" es el pasado de "go" (ir).', 'Suena "uent".', ['i went to the museum'], ['I', 'went', 'to', 'the museum'], ['go', 'hotel']],
      ['Comí comida local', 'I ate local food', '/aɪ eɪt ˈloʊkəl fuːd/', '"Ate" es el pasado de "eat" (comer).', 'Pronuncia "eit".', ['i ate local food'], ['I', 'ate', 'local', 'food'], ['eat', 'water']],
      ['Vi a un viejo amigo', 'I saw an old friend', '/aɪ sɔː ən oʊld frend/', '"Saw" es el pasado de "see" (ver).', '"Saw" suena como una "o" larga ("so").', ['i saw an old friend'], ['I', 'saw', 'an old', 'friend'], ['see', 'new']],
    ],
  },
  {
    level: 35,
    titleEs: 'Unidad 35 · Hablar del Pasado II',
    subtitleEs: 'Negar en pasado y explicar olvidos',
    steps: [
      ['No dormí bien anoche', 'I did not sleep well last night', '/aɪ dɪd nɒt sliːp wel læst naɪt/', '"Did not" + verbo base forma el pasado negativo.', '"Sleep" empieza en "s".', ['i did not sleep well last night', "i didn't sleep well last night"], ['I did not', 'sleep well', 'last', 'night'], ['today', 'bad']],
      ['Olvidé mi teléfono en el hotel', 'I forgot my phone at the hotel', '/aɪ fərˈɡɒt maɪ foʊn æt ðə hoʊˈtel/', '"Forgot" es el pasado de "forget".', '"Ph" en "phone" suena "f".', ['i forgot my phone at the hotel'], ['I forgot', 'my phone', 'at', 'the hotel'], ['bag', 'remember']],
      ['Ya pagué la cuenta', 'I already paid the bill', '/aɪ ɔːlˈredi peɪd ðə bɪl/', '"Already" significa "ya"; "paid" es el pasado de "pay".', '"Paid" suena "peid".', ['i already paid the bill', 'i already paid the check'], ['I already', 'paid', 'the', 'bill'], ['will', 'menu']],
    ],
  },
  {
    level: 36,
    titleEs: 'Unidad 36 · Planes Futuros',
    subtitleEs: 'Hablar de viajes y próximos días',
    steps: [
      ['Voy a viajar mañana', 'I am going to travel tomorrow', '/aɪ æm ˈɡoʊɪŋ tuː ˈtrævəl təˈmɒroʊ/', '"Going to" expresa planes ya decididos.', '"Travel" acentúa "tra-".', ['i am going to travel tomorrow', "i'm going to travel tomorrow"], ['I am', 'going to', 'travel', 'tomorrow'], ['yesterday', 'stay']],
      ['Descansaré este domingo', 'I will rest this Sunday', '/aɪ wɪl rest ðɪs ˈsʌndeɪ/', '"Will" + verbo forma el futuro simple.', 'Pronuncia "san-dei".', ['i will rest this sunday', "i'll rest this sunday"], ['I will', 'rest', 'this', 'Sunday'], ['work', 'last']],
      ['¿Qué harás este fin de semana?', 'What will you do this weekend?', '/wɒt wɪl juː duː ðɪs ˈwiːkend/', 'Invierte "will" antes de "you" para preguntar en futuro.', 'Sube suave al final.', ['what will you do this weekend'], ['What', 'will you', 'do', 'this weekend?'], ['where', 'did']],
    ],
  },

  // ETAPA 4: CONVERSACIÓN FLUIDA (37-48)
  {
    level: 37,
    titleEs: 'Unidad 37 · En el Aeropuerto I',
    subtitleEs: 'Documentación y puertas de embarque',
    steps: [
      ['Aquí tiene mi pasaporte', 'Here is my passport', '/hɪər ɪz maɪ ˈpæspɔːrt/', '"Here is..." entrega algo en mano.', '"Passport" acentúa "pas-".', ['here is my passport'], ['Here', 'is', 'my', 'passport'], ['ticket', 'there']],
      ['¿Cuál es la puerta de embarque?', 'Which gate is it?', '/wɪtʃ ɡeɪt ɪz ɪt/', '"Gate" es la puerta de embarque.', 'Pronuncia "geit".', ['which gate is it', 'what is the boarding gate'], ['Which', 'gate', 'is', 'it?'], ['door', 'where']],
      ['¿A qué hora sale el vuelo?', 'What time does the flight leave?', '/wɒt taɪm dʌz ðə flaɪt liːv/', '"Flight" = vuelo ("flait"); "leave" = salir.', 'Alarga "i" en "leave" ("liiv").', ['what time does the flight leave'], ['What time', 'does', 'the flight', 'leave?'], ['arrive', 'train']],
    ],
  },
  {
    level: 38,
    titleEs: 'Unidad 38 · En el Aeropuerto II',
    subtitleEs: 'Equipaje, retrasos y aduanas',
    steps: [
      ['Solo llevo equipaje de mano', 'I only have carry-on luggage', '/aɪ ˈoʊnli hæv ˈkæri ɒn ˈlʌɡɪdʒ/', '"Carry-on" es la maleta de cabina.', '"Luggage" suena "la-guich".', ['i only have carry-on luggage', 'i only have carry on luggage'], ['I only', 'have', 'carry-on', 'luggage'], ['checked', 'bag']],
      ['El vuelo está retrasado', 'The flight is delayed', '/ðə flaɪt ɪz dɪˈleɪd/', '"Delayed" significa demorado/retrasado.', 'Suena "di-leid".', ['the flight is delayed'], ['The', 'flight', 'is', 'delayed'], ['cancelled', 'early']],
      ['¿Dónde está el control de aduanas?', 'Where is customs?', '/wɛər ɪz ˈkʌstəmz/', '"Customs" siempre va en plural para aduanas.', 'Suena "kas-tams".', ['where is customs'], ['Where', 'is', 'customs?'], ['passport', 'exit']],
    ],
  },
  {
    level: 39,
    titleEs: 'Unidad 39 · Pedidos Detallados',
    subtitleEs: 'Pedir claridad con total cortesía',
    steps: [
      ['¿Podría hablar un poco más despacio?', 'Could you speak a little slower, please?', '/kʊd juː spiːk ə ˈlɪtəl ˈsloʊər pliːz/', '"Could you..." suaviza cualquier pedido.', '"Slower" suena "slou-er".', ['could you speak a little slower please', 'could you speak more slowly please'], ['Could you', 'speak', 'a little', 'slower, please?'], ['faster', 'loud']],
      ['¿Puede repetir eso, por favor?', 'Can you repeat that, please?', '/kæn juː rɪˈpiːt ðæt pliːz/', 'Muy natural cuando no oíste una palabra clave.', 'Acentúa "-piit".', ['can you repeat that please', 'could you repeat that please'], ['Can you', 'repeat', 'that,', 'please?'], ['write', 'say']],
      ['¿Qué plato recomienda hoy?', 'What dish do you recommend today?', '/wɒt dɪʃ duː juː ˌrekəˈmend təˈdeɪ/', '"Dish" = plato preparado.', 'Acentúa "-mend".', ['what dish do you recommend today'], ['What dish', 'do you', 'recommend', 'today?'], ['drink', 'want']],
    ],
  },
  {
    level: 40,
    titleEs: 'Unidad 40 · Alergias y Dieta',
    subtitleEs: 'Comunicar restricciones alimentarias con precisión',
    steps: [
      ['Soy alérgico a los mariscos', 'I am allergic to shellfish', '/aɪ æm əˈlɜːrdʒɪk tuː ˈʃelfɪʃ/', '"Allergic to" siempre usa la preposición "to".', '"Shellfish" suena "shel-fish".', ['i am allergic to shellfish', "i'm allergic to shellfish"], ['I am', 'allergic', 'to', 'shellfish'], ['nuts', 'spicy']],
      ['Sin lácteos, por favor', 'Dairy-free, please', '/ˈderi friː pliːz/', '"-free" al final indica "libre de".', 'Igual funciona "gluten-free" o "sugar-free".', ['dairy-free please', 'dairy free please', 'no dairy please'], ['Dairy-free,', 'please'], ['spicy', 'extra']],
      ['¿Qué ingredientes tiene este plato?', 'What ingredients are in this dish?', '/wɒt ɪnˈɡriːdiənts ɑːr ɪn ðɪs dɪʃ/', 'Plural "ingredients" lleva verbo "are".', 'Acentúa "-gri-".', ['what ingredients are in this dish'], ['What', 'ingredients', 'are in', 'this dish?'], ['is', 'price']],
    ],
  },
  {
    level: 41,
    titleEs: 'Unidad 41 · Tecnología y Móvil',
    subtitleEs: 'Batería, señal y cargadores',
    steps: [
      ['Mi teléfono no tiene batería', 'My phone is out of battery', '/maɪ foʊn ɪz aʊt əv ˈbætəri/', '"Out of..." significa "sin / agotado".', 'Suena "aut ov ba-te-ri".', ['my phone is out of battery'], ['My phone', 'is out', 'of', 'battery'], ['full', 'signal']],
      ['¿Puedo cargar mi móvil aquí?', 'Can I charge my phone here?', '/kæn aɪ tʃɑːrdʒ maɪ foʊn hɪər/', '"Charge" significa cargar batería o cobrar dinero.', 'Empieza como "charch".', ['can i charge my phone here'], ['Can I', 'charge', 'my phone', 'here?'], ['use', 'leave']],
      ['No tengo buena señal', 'I do not have a good signal', '/aɪ duː nɒt hæv ə ɡʊd ˈsɪɡnəl/', 'Útil en carreteras, sótanos o aeropuertos.', '"Signal" acentúa "sig-".', ['i do not have a good signal', "i don't have a good signal"], ['I do not', 'have a', 'good', 'signal'], ['wifi', 'battery']],
    ],
  },
  {
    level: 42,
    titleEs: 'Unidad 42 · Banco y Pagos',
    subtitleEs: 'Cambio de moneda y cajeros',
    steps: [
      ['¿Dónde hay un cajero automático?', 'Where is an ATM?', '/wɛər ɪz æn ˌeɪtiːˈem/', 'ATM son las siglas universales de cajero automático.', 'Di las letras "ei-ti-em".', ['where is an atm', 'where is the atm'], ['Where', 'is', 'an', 'ATM?'], ['bank', 'card']],
      ['Quisiera cambiar efectivo', 'I would like to exchange cash', '/aɪ wʊd laɪk tuː ɪksˈtʃeɪndʒ kæʃ/', '"Cash" es dinero en efectivo.', 'Suena "iks-cheinch kash".', ['i would like to exchange cash'], ['I would like', 'to', 'exchange', 'cash'], ['pay', 'card']],
      ['Mi tarjeta no funciona', 'My card is not working', '/maɪ kɑːrd ɪz nɒt ˈwɜːrkɪŋ/', '"Work" para objetos significa funcionar.', 'Suena "uer-king".', ['my card is not working', "my card isn't working"], ['My card', 'is not', 'working'], ['cash', 'good']],
    ],
  },
  {
    level: 43,
    titleEs: 'Unidad 43 · Comparar Opciones',
    subtitleEs: 'Elegir lo mejor o más conveniente',
    steps: [
      ['Este es más barato que aquel', 'This one is cheaper than that one', '/ðɪs wʌn ɪz ˈtʃiːpər ðæn ðæt wʌn/', 'Adjetivo corto + "-er" + "than" forma el comparativo.', '"Cheaper" = más barato.', ['this one is cheaper than that one'], ['This one', 'is cheaper', 'than', 'that one'], ['more', 'expensive']],
      ['¿Cuál es el más cercano?', 'Which one is the closest?', '/wɪtʃ wʌn ɪz ðə ˈkloʊsɪst/', '"The" + "-est" forma el superlativo ("el más cercano").', 'Suena "klou-sest".', ['which one is the closest'], ['Which one', 'is', 'the', 'closest?'], ['farthest', 'cheaper']],
      ['Es mucho mejor así', 'It is much better this way', '/ɪt ɪz mʌtʃ ˈbetər ðɪs weɪ/', '"Better" es el comparativo irregular de "good".', 'En EE. UU. suena "be-rer".', ['it is much better this way', "it's much better this way"], ['It is', 'much better', 'this', 'way'], ['worse', 'good']],
    ],
  },
  {
    level: 44,
    titleEs: 'Unidad 44 · Opiniones Cotidianas',
    subtitleEs: 'Expresar acuerdo, duda o parecer',
    steps: [
      ['Creo que es una buena idea', 'I think it is a good idea', '/aɪ θɪŋk ɪt ɪz ə ɡʊd aɪˈdiːə/', '"I think..." introduce tu opinión.', '"Idea" acentúa "-di-".', ['i think it is a good idea', "i think it's a good idea"], ['I think', 'it is', 'a good', 'idea'], ['know', 'bad']],
      ['Estoy totalmente de acuerdo', 'I completely agree with you', '/aɪ kəmˈpliːtli əˈɡriː wɪð juː/', 'En inglés "agree" ya es verbo (no lleva "am").', 'Di "ai a-gri uiz yu".', ['i completely agree with you', 'i agree with you'], ['I completely', 'agree', 'with', 'you'], ['am', 'disagree']],
      ['No estoy seguro todavía', 'I am not sure yet', '/aɪ æm nɒt ʃʊər jet/', '"Yet" al final de frase negativa significa "todavía".', '"Sure" suena "shur".', ['i am not sure yet', "i'm not sure yet"], ['I am', 'not sure', 'yet'], ['already', 'certain']],
    ],
  },
  {
    level: 45,
    titleEs: 'Unidad 45 · Pedir Favores con Tacto',
    subtitleEs: 'Cortesía avanzada en convivencia y viajes',
    steps: [
      ['¿Podría hacerme un favor?', 'Could you do me a favor?', '/kʊd juː duː miː ə ˈfeɪvər/', '"Do someone a favor" = hacer un favor.', '"Favor" suena "fei-vor".', ['could you do me a favor'], ['Could you', 'do me', 'a', 'favor?'], ['make', 'help']],
      ['¿Le importa si abro la ventana?', 'Do you mind if I open the window?', '/duː juː maɪnd ɪf aɪ ˈoʊpən ðə ˈwɪndoʊ/', '"Do you mind if..." es muy educado al pedir permiso.', 'Si responden "Not at all", significa que adelante.', ['do you mind if i open the window'], ['Do you mind', 'if I open', 'the', 'window?'], ['close', 'door']],
      ['Gracias por su paciencia', 'Thank you for your patience', '/θæŋk juː fɔːr jʊər ˈpeɪʃəns/', 'Agradece a quien te esperó o explicó despacio.', '"Patience" suena "pei-shens".', ['thank you for your patience'], ['Thank you', 'for', 'your', 'patience'], ['help', 'time']],
    ],
  },
  {
    level: 46,
    titleEs: 'Unidad 46 · Describir Lugares',
    subtitleEs: 'Contar cómo es un barrio o monumento',
    steps: [
      ['Esta zona es muy tranquila', 'This area is very quiet', '/ðɪs ˈeriə ɪz ˈveri ˈkwaɪət/', '"Quiet" = tranquilo/silencioso.', 'Pronuncia "kuai-et".', ['this area is very quiet'], ['This area', 'is', 'very', 'quiet'], ['noisy', 'busy']],
      ['El museo está lleno hoy', 'The museum is crowded today', '/ðə mjuːˈziːəm ɪz ˈkraʊdɪd təˈdeɪ/', '"Crowded" describe un lugar lleno de gente.', 'Suena "krau-ded".', ['the museum is crowded today'], ['The museum', 'is', 'crowded', 'today'], ['empty', 'closed']],
      ['Hay mucha historia aquí', 'There is a lot of history here', '/ðeər ɪz ə lɒt əv ˈhɪstəri hɪər/', '"There is" = hay (singular o incontable).', 'Aspira suave la "h" de "history".', ['there is a lot of history here'], ['There is', 'a lot of', 'history', 'here'], ['are', 'people']],
    ],
  },
  {
    level: 47,
    titleEs: 'Unidad 47 · Emociones y Ánimo',
    subtitleEs: 'Compartir cómo te sientes',
    steps: [
      ['Estoy muy feliz de estar aquí', 'I am so happy to be here', '/aɪ æm soʊ ˈhæpi tuː biː hɪər/', '"So" enfatiza la emoción con naturalidad.', 'Aspira la "h" en "happy" y "here".', ['i am so happy to be here', "i'm so happy to be here"], ['I am', 'so happy', 'to be', 'here'], ['sad', 'go']],
      ['Me siento un poco cansado', 'I feel a little tired', '/aɪ fiːl ə ˈlɪtəl ˈtaɪərd/', '"Feel" = sentir.', '"Tired" suena "tai-erd".', ['i feel a little tired'], ['I feel', 'a little', 'tired'], ['hungry', 'great']],
      ['No te preocupes, está bien', 'Do not worry, it is fine', '/duː nɒt ˈwɜːri · ɪt ɪz faɪn/', '"Worry" suena "ue-ri".', 'Tranquiliza al instante.', ['do not worry it is fine', "don't worry it's fine"], ['Do not', 'worry,', 'it is', 'fine'], ['bad', 'hurry']],
    ],
  },
  {
    level: 48,
    titleEs: 'Unidad 48 · Llamadas y Mensajes',
    subtitleEs: 'Mantener el contacto con personas nuevas',
    steps: [
      ['¿Cuál es tu número de teléfono?', 'What is your phone number?', '/wɒt ɪz jʊər foʊn ˈnʌmbər/', '"Number" suena "nam-ber".', 'Útil para intercambiar WhatsApp.', ['what is your phone number'], ['What is', 'your', 'phone', 'number?'], ['my', 'address']],
      ['Te envío un mensaje luego', 'I will text you later', '/aɪ wɪl tekst juː ˈleɪtər/', '"Text" se usa como verbo para enviar mensaje escrito.', '"Later" suena "lei-ter".', ['i will text you later', "i'll text you later"], ['I will', 'text you', 'later'], ['call', 'now']],
      ['Hablamos mañana por la tarde', 'Let us talk tomorrow afternoon', '/let ʌs tɔːk təˈmɒroʊ ˌæftərˈnuːn/', '"Let\'s" ("Let us") propone hacer algo juntos.', 'La "l" de "talk" es muda ("tok").', ['let us talk tomorrow afternoon', "let's talk tomorrow afternoon"], ['Let us', 'talk', 'tomorrow', 'afternoon'], ['yesterday', 'morning']],
    ],
  },

  // ETAPA 5: MAESTRÍA Y SITUACIONES REALES (49-60)
  {
    level: 49,
    titleEs: 'Unidad 49 · Reservas y Cambios',
    subtitleEs: 'Organizar fechas y mesas en grupo',
    steps: [
      ['Quiero reservar una mesa para cuatro', 'I want to book a table for four', '/aɪ wɒnt tuː bʊk ə ˈteɪbəl fɔːr fɔːr/', '"Book" como verbo significa reservar.', '"Table" suena "tei-bol".', ['i want to book a table for four'], ['I want', 'to book', 'a table', 'for four'], ['two', 'cancel']],
      ['¿Podemos cambiar la fecha al viernes?', 'Can we change the date to Friday?', '/kæn wiː tʃeɪndʒ ðə deɪt tuː ˈfraɪdeɪ/', 'Los días de la semana siempre van con mayúscula.', '"Friday" = "frai-dei".', ['can we change the date to friday'], ['Can we', 'change', 'the date', 'to Friday?'], ['time', 'Monday']],
      ['Por favor confirme por correo', 'Please confirm by email', '/pliːz kənˈfɜːrm baɪ ˈiːmeɪl/', 'Acentúa "-firm" en "confirm".', 'Pronuncia "i-meil".', ['please confirm by email'], ['Please', 'confirm', 'by', 'email'], ['phone', 'cancel']],
    ],
  },
  {
    level: 50,
    titleEs: 'Unidad 50 · Imprevistos en el Hotel',
    subtitleEs: 'Resolver problemas de habitación con tacto',
    steps: [
      ['La habitación es demasiado ruidosa', 'The room is too noisy', '/ðə ruːm ɪz tuː ˈnɔɪzi/', '"Noisy" es lo opuesto a "quiet".', 'Di "noi-zi".', ['the room is too noisy'], ['The room', 'is', 'too', 'noisy'], ['quiet', 'clean']],
      ['No sale agua caliente en la ducha', 'There is no hot water in the shower', '/ðeər ɪz noʊ hɒt ˈwɔːtər ɪn ðə ˈʃaʊər/', '"There is no..." expresa ausencia de algo.', '"Shower" suena "shau-er".', ['there is no hot water in the shower'], ['There is no', 'hot water', 'in', 'the shower'], ['cold', 'bath']],
      ['¿Podríamos cambiar a una habitación más tranquila?', 'Could we change to a quieter room?', '/kʊd wiː tʃeɪndʒ tuː ə ˈkwaɪətər ruːm/', '"Quieter" es el comparativo de "quiet".', 'Tres sílabas suaves: "kuai-e-ter".', ['could we change to a quieter room'], ['Could we', 'change to', 'a quieter', 'room?'], ['bigger', 'stay']],
    ],
  },
  {
    level: 51,
    titleEs: 'Unidad 51 · Equipaje Perdido',
    subtitleEs: 'Actuar con claridad si falta una maleta',
    steps: [
      ['Mi equipaje no llegó en el vuelo', 'My luggage did not arrive on the flight', '/maɪ ˈlʌɡɪdʒ dɪd nɒt əˈraɪv ɒn ðə flaɪt/', 'Pasado negativo claro y formal.', 'Separa el ritmo entre "luggage" y "arrive".', ['my luggage did not arrive on the flight'], ['My luggage', 'did not arrive', 'on', 'the flight'], ['already', 'hotel']],
      ['¿Dónde puedo hacer el reporte?', 'Where can I file a report?', '/wɛər kæn aɪ faɪl ə rɪˈpɔːrt/', '"File a report" = presentar un reporte formal.', '"File" suena "fail".', ['where can i file a report'], ['Where', 'can I', 'file', 'a report?'], ['find', 'bag']],
      ['Por favor envíenla a mi hotel', 'Please deliver it to my hotel', '/pliːz dɪˈlɪvər ɪt tuː maɪ hoʊˈtel/', '"Deliver" significa entregar a domicilio.', 'Acentúa "-li-".', ['please deliver it to my hotel'], ['Please', 'deliver it', 'to', 'my hotel'], ['keep', 'airport']],
    ],
  },
  {
    level: 52,
    titleEs: 'Unidad 52 · Emergencias Médicas',
    subtitleEs: 'Pedir asistencia urgente con precisión',
    steps: [
      ['Necesito un médico de inmediato', 'I need a doctor right away', '/aɪ niːd ə ˈdɒktər raɪt əˈweɪ/', '"Right away" significa inmediatamente.', 'Suena "rait a-uei".', ['i need a doctor right away'], ['I need', 'a doctor', 'right', 'away'], ['later', 'nurse']],
      ['Por favor llame a una ambulancia', 'Please call an ambulance', '/pliːz kɔːl æn ˈæmbjələns/', '"Call" = llamar ("kol").', 'Acentúa "am-" al inicio.', ['please call an ambulance'], ['Please', 'call', 'an', 'ambulance'], ['taxi', 'help']],
      ['Perdí mi pasaporte y necesito ayuda', 'I lost my passport and need help', '/aɪ lɒst maɪ ˈpæspɔːrt ænd niːd help/', '"Lost" es el pasado de "lose" (perder).', 'Mantén la calma al articular cada palabra.', ['i lost my passport and need help'], ['I lost', 'my passport', 'and', 'need help'], ['found', 'wallet']],
    ],
  },
  {
    level: 53,
    titleEs: 'Unidad 53 · Compras y Devoluciones',
    subtitleEs: 'Cambios, defectos y recibos',
    steps: [
      ['Este producto tiene un defecto', 'This item has a defect', '/ðɪs ˈaɪtəm hæz ə ˈdiːfekt/', '"Item" es artículo o producto.', 'Suena "ai-tem".', ['this item has a defect'], ['This item', 'has', 'a', 'defect'], ['new', 'discount']],
      ['¿Puedo cambiarlo por otro?', 'Can I exchange it for another one?', '/kæn aɪ ɪksˈtʃeɪndʒ ɪt fɔːr əˈnʌðər wʌn/', '"Another one" = otro igual o distinto.', 'Pronuncia "a-na-der uan".', ['can i exchange it for another one'], ['Can I', 'exchange it', 'for', 'another one?'], ['keep', 'buy']],
      ['¿Me puede dar el recibo, por favor?', 'Could I have the receipt, please?', '/kʊd aɪ hæv ðə rɪˈsiːt pliːz/', 'La "p" en "receipt" es muda: suena "ri-siit".', 'Nunca pronuncies la "p".', ['could i have the receipt please', 'can i have the receipt please'], ['Could I', 'have', 'the receipt,', 'please?'], ['bag', 'card']],
    ],
  },
  {
    level: 54,
    titleEs: 'Unidad 54 · Reuniones de Trabajo',
    subtitleEs: 'Colaboración profesional en inglés',
    steps: [
      ['Hoy presentaré el nuevo proyecto', 'Today I will present the new project', '/təˈdeɪ aɪ wɪl prɪˈzent ðə njuː ˈprɒdʒekt/', 'Como verbo, "present" acentúa la segunda sílaba ("pri-ZENT").', 'Marca claro "new project".', ['today i will present the new project'], ['Today', 'I will present', 'the', 'new project'], ['yesterday', 'cancel']],
      ['Revisemos el calendario juntos', 'Let us review the schedule together', '/let ʌs rɪˈvjuː ðə ˈskedʒuːl təˈɡeðər/', '"Schedule" en EE. UU. suena "ske-dyul".', 'Une "together" suave.', ['let us review the schedule together', "let's review the schedule together"], ['Let us', 'review', 'the schedule', 'together'], ['later', 'alone']],
      ['Te enviaré el resumen por correo', 'I will send you the summary by email', '/aɪ wɪl send juː ðə ˈsʌməri baɪ ˈiːmeɪl/', '"Summary" = resumen.', 'Acentúa "sa-".', ['i will send you the summary by email', "i'll send you the summary by email"], ['I will', 'send you', 'the summary', 'by email'], ['delete', 'paper']],
    ],
  },
  {
    level: 55,
    titleEs: 'Unidad 55 · Negociación Amable',
    subtitleEs: 'Acuerdos, impuestos y decisiones pausadas',
    steps: [
      ['¿Podemos llegar a un acuerdo?', 'Can we reach an agreement?', '/kæn wiː riːtʃ æn əˈɡriːmənt/', '"Reach an agreement" es la fórmula natural para llegar a un acuerdo.', 'Alarga "i" en "reach".', ['can we reach an agreement'], ['Can we', 'reach', 'an', 'agreement?'], ['price', 'leave']],
      ['¿El precio incluye impuestos?', 'Does the price include taxes?', '/dʌz ðə praɪs ɪnˈkluːd ˈtæksɪz/', 'En muchos países el precio mostrado no incluye impuestos.', 'Suena "in-klud tak-sez".', ['does the price include taxes'], ['Does', 'the price', 'include', 'taxes?'], ['cash', 'free']],
      ['Necesito pensarlo un momento', 'I need to think about it for a moment', '/aɪ niːd tuː θɪŋk əˈbaʊt ɪt fɔːr ə ˈmoʊmənt/', '"Think about it" = pensarlo.', 'Suaviza la "th" de "think".', ['i need to think about it for a moment'], ['I need to', 'think about it', 'for', 'a moment'], ['buy', 'now']],
    ],
  },
  {
    level: 56,
    titleEs: 'Unidad 56 · Cultura y Hospitalidad',
    subtitleEs: 'Agradecer la hospitalidad y elogiar lugares',
    steps: [
      ['Qué lugar tan hermoso', 'What a beautiful place', '/wɒt ə ˈbjuːtɪfəl pleɪs/', '"What a..." sirve para exclamar admiración.', '"Beautiful" suena "biu-ti-ful".', ['what a beautiful place'], ['What', 'a', 'beautiful', 'place'], ['bad', 'small']],
      ['La gente aquí es muy amable', 'People here are very welcoming', '/ˈpiːpəl hɪər ɑːr ˈveri ˈwelkəmɪŋ/', '"People" siempre es plural y va con "are".', 'Di "pi-pol".', ['people here are very welcoming'], ['People here', 'are', 'very', 'welcoming'], ['is', 'rude']],
      ['Brindemos por nuestra amistad', 'Let us toast to our friendship', '/let ʌs toʊst tuː ˈaʊər ˈfrendʃɪp/', '"Toast" = brindar; "friendship" = amistad.', 'Suena "toust tu au-er frend-ship".', ['let us toast to our friendship', "let's toast to our friendship"], ['Let us', 'toast to', 'our', 'friendship'], ['work', 'trip']],
    ],
  },
  {
    level: 57,
    titleEs: 'Unidad 57 · Contar una Anécdota',
    subtitleEs: 'Conectar eventos con primero, de repente y al final',
    steps: [
      ['Primero tomamos el tren temprano', 'First we took the early train', '/fɜːrst wiː tʊk ði ˈɜːrli treɪn/', '"Took" es el pasado de "take" para transportes.', 'Suena "ferst ui tuk...".', ['first we took the early train'], ['First', 'we took', 'the early', 'train'], ['finally', 'last']],
      ['De repente empezó a llover fuerte', 'Suddenly it started raining heavily', '/ˈsʌdənli ɪt ˈstɑːrtɪd ˈreɪnɪŋ ˈhevɪli/', '"Suddenly" aporta ritmo narrativo a tus historias.', '"Heavily" = fuertemente.', ['suddenly it started raining heavily'], ['Suddenly', 'it started', 'raining', 'heavily'], ['slowly', 'stopped']],
      ['Al final todo salió muy bien', 'In the end everything worked out well', '/ɪn ði end ˈevriθɪŋ wɜːrkt aʊt wel/', '"Work out well" significa salir bien.', 'Cierre optimista muy natural.', ['in the end everything worked out well'], ['In the end', 'everything', 'worked out', 'well'], ['nothing', 'bad']],
    ],
  },
  {
    level: 58,
    titleEs: 'Unidad 58 · Consejos y Recomendaciones',
    subtitleEs: 'Orientar a otros viajeros',
    steps: [
      ['Te recomiendo ir muy temprano', 'I recommend going very early', '/aɪ ˌrekəˈmend ˈɡoʊɪŋ ˈveri ˈɜːrli/', '"Recommend" va seguido directamente de verbo con "-ing".', 'No agregues "to" entre ambos.', ['i recommend going very early'], ['I recommend', 'going', 'very', 'early'], ['staying', 'late']],
      ['Definitivamente vale la pena visitarlo', 'It is definitely worth visiting', '/ɪt ɪz ˈdefɪnətli wɜːrθ ˈvɪzɪtɪŋ/', '"Worth + -ing" significa "vale la pena hacer algo".', 'Practica "werz".', ['it is definitely worth visiting', "it's definitely worth visiting"], ['It is', 'definitely', 'worth', 'visiting'], ['boring', 'skip']],
      ['Ten cuidado con el tráfico', 'Be careful with the traffic', '/biː ˈkɛərfəl wɪð ðə ˈtræfɪk/', '"Be careful" es una advertencia amable.', 'Pronuncia "ker-ful".', ['be careful with the traffic'], ['Be careful', 'with', 'the', 'traffic'], ['fast', 'quiet']],
    ],
  },
  {
    level: 59,
    titleEs: 'Unidad 59 · Expresar Matices',
    subtitleEs: 'Contrastes con "sin embargo" y "depende"',
    steps: [
      ['Por un lado es más rápido', 'On one hand it is faster', '/ɒn wʌn hænd ɪt ɪz ˈfæstər/', '"On one hand..." presenta el primer punto de vista.', 'Aspira la "h" de "hand".', ['on one hand it is faster'], ['On one hand', 'it is', 'faster'], ['slower', 'both']],
      ['Sin embargo cuesta un poco más', 'However it costs a little more', '/haʊˈevər ɪt kɒsts ə ˈlɪtəl mɔːr/', '"However" introduce un contraste elegante.', 'Pronuncia "jau-e-ver".', ['however it costs a little more'], ['However', 'it costs', 'a little', 'more'], ['less', 'always']],
      ['Todo depende de la situación', 'It all depends on the situation', '/ɪt ɔːl dɪˈpendz ɒn ðə ˌsɪtʃuˈeɪʃən/', '"Depend" siempre usa la preposición "on".', 'Nunca digas "depends of".', ['it all depends on the situation'], ['It all', 'depends on', 'the', 'situation'], ['of', 'never']],
    ],
  },
  {
    level: 60,
    titleEs: 'Unidad 60 · Despedida y Fluidez Total',
    subtitleEs: 'Cerrar el curso con expresiones naturales y cálidas',
    steps: [
      ['Muchas gracias por su amable ayuda', 'Thank you very much for your kind help', '/θæŋk juː ˈveri mʌtʃ fɔːr jʊər kaɪnd help/', '"Kind" significa amable o bondadoso.', 'Suena "kaind jelp".', ['thank you very much for your kind help'], ['Thank you', 'very much', 'for your', 'kind help'], ['sorry', 'problem']],
      ['Aprendí muchísimo en este viaje', 'I learned so much on this trip', '/aɪ lɜːrnd soʊ mʌtʃ ɒn ðɪs trɪp/', 'Celebra tu progreso en pasado.', '"Trip" es un viaje corto o experiencia.', ['i learned so much on this trip'], ['I learned', 'so much', 'on', 'this trip'], ['forgot', 'little']],
      ['Seguimos en contacto pronto', 'Let us stay in touch soon', '/let ʌs steɪ ɪn tʌtʃ suːn/', '"Stay in touch" = mantener el contacto.', '¡Felicidades por completar las 60 unidades!', ['let us stay in touch soon', "let's stay in touch soon", 'keep in touch'], ['Let us', 'stay in', 'touch', 'soon'], ['leave', 'never']],
    ],
  },
];

export const ENGLISH_CURRICULUM: TutorLevel[] = RAW_ENGLISH_UNITS.map((unit) => ({
  level: unit.level,
  titleEs: unit.titleEs,
  subtitleEs: unit.subtitleEs,
  steps: unit.steps.map((raw, idx): TutorLessonStep => {
    const [
      es,
      target,
      romanization,
      explanationEs,
      pronunciationTip,
      acceptedTextVariants,
      tokens,
      distractors,
    ] = raw;
    const kind =
      tokens && tokens.length >= 4
        ? 'oracion'
        : tokens && tokens.length >= 2
          ? 'frase'
          : 'palabra';
    const xpReward =
      unit.level <= 12
        ? 15
        : unit.level <= 24
          ? 20
          : unit.level <= 36
            ? 25
            : unit.level <= 48
              ? 30
              : 40;
    return {
      id: `en-u${unit.level}-${idx + 1}`,
      kind,
      es,
      target,
      romanization,
      explanationEs,
      pronunciationTip,
      acceptedTextVariants,
      tokens,
      distractors,
      xpReward,
    };
  }),
}));

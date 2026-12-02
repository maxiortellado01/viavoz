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

const RAW_CHINESE_UNITS: RawUnit[] = [
  // ETAPA 1: FUNDAMENTOS (1-12)
  {
    level: 1,
    titleEs: 'Unidad 1 · Primeros Saludos',
    subtitleEs: 'Saludar y despedirse con tonos básicos',
    steps: [
      ['Hola', '你好', 'Nǐ hǎo', 'Une "nǐ" (tú) + "hǎo" (bien). Saludo universal en cualquier momento.', 'Dos 3.º tonos juntos: el primero sube como 2.º tono: "Ní hǎo".', ['你好', 'nihao', 'ni hao'], ['你 (nǐ)', '好 (hǎo)'], ['水 (shuǐ)', '谢 (xiè)']],
      ['Adiós', '再见', 'Zàijiàn', 'Literalmente "volver a verse" (再 otra vez + 见 ver).', 'Ambos van en 4.º tono firme descendente.', ['再见', 'zaijian', 'zai jian'], ['再 (zài)', '见 (jiàn)'], ['你 (nǐ)', '好 (hǎo)']],
      ['Buenos días', '早上好', 'Zǎoshang hǎo', 'Saludo cálido por la mañana.', '"Zǎo" baja y sube (3.º tono) y "shang" queda neutro suave.', ['早上好', 'zaoshang hao', 'zaoshanghao'], ['早上 (zǎoshang)', '好 (hǎo)'], ['再见 (zàijiàn)', '水 (shuǐ)']],
    ],
  },
  {
    level: 2,
    titleEs: 'Unidad 2 · Cortesía Esencial',
    subtitleEs: 'Agradecer y responder con amabilidad',
    steps: [
      ['Por favor', '请', 'Qǐng', 'Un solo carácter que vuelve cortés cualquier pedido.', 'La "q" suena como "ch" sacando aire: "chǐng".', ['请', 'qing']],
      ['Gracias', '谢谢', 'Xièxie', 'Se repite el mismo carácter: el primero cae fuerte y el segundo es ligero.', 'La "x" suena como "sh" suave con sonrisa.', ['谢谢', 'xiexie', 'xie xie'], ['谢 (xiè)', '谢 (xie)'], ['不 (bù)', '请 (qǐng)']],
      ['De nada', '不客气', 'Bù kèqi', 'Literalmente "no seas tan formal / no hay cuidado".', '"Bù" (4.º) cambia a 2.º tono ("bú") antes de otro 4.º tono ("kè").', ['不客气', 'bukeqi', 'bu keqi'], ['不 (bú)', '客气 (kèqi)'], ['谢谢 (xièxie)', '好 (hǎo)']],
    ],
  },
  {
    level: 3,
    titleEs: 'Unidad 3 · Respuestas Simples',
    subtitleEs: 'Confirmar, negar y pedir disculpas',
    steps: [
      ['Sí / Correcto', '对', 'Duì', '"Duì" significa "correcto" y es la forma más natural de decir "sí".', 'Cae firme en 4.º tono ("duei").', ['对', 'dui', 'shi']],
      ['No / No es', '不是', 'Bú shì', 'Negación directa de "ser" (是).', '"Bú" sube (2.º tono) y "shì" cae (4.º tono).', ['不是', 'bushi', 'bu shi'], ['不 (bú)', '是 (shì)'], ['对 (duì)', '好 (hǎo)']],
      ['Lo siento / Disculpe', '对不起', 'Duìbuqǐ', 'Disculpa educada si tropiezas o interrumpes.', '"Duì" cae, "bu" neutro, "qǐ" sube al final.', ['对不起', 'duibuqi', 'dui bu qi'], ['对 (duì)', '不 (bu)', '起 (qǐ)'], ['谢谢 (xièxie)', '我 (wǒ)']],
    ],
  },
  {
    level: 4,
    titleEs: 'Unidad 4 · Personas Básicas',
    subtitleEs: 'Pronombres clave en mandarín',
    steps: [
      ['Yo', '我', 'Wǒ', 'Pronombre singular "yo".', 'Tercer tono profundo ("uǒ").', ['我', 'wo']],
      ['Tú', '你', 'Nǐ', 'Para hablar de tú con cercanía; con respeto se usa "您 (nín)".', 'Tercer tono claro ("nǐ").', ['你', 'ni']],
      ['Nosotros', '我们', 'Wǒmen', 'Agregar "们 (men)" vuelve plural cualquier pronombre.', '"Men" lleva tono neutro muy ligero.', ['我们', 'women', 'wo men'], ['我 (wǒ)', '们 (men)'], ['你 (nǐ)', '好 (hǎo)']],
    ],
  },
  {
    level: 5,
    titleEs: 'Unidad 5 · Números 1 al 3',
    subtitleEs: 'Contar con los primeros trazos simples',
    steps: [
      ['Uno', '一', 'Yī', 'Un solo trazo horizontal.', 'Primer tono alto y plano ("ii").', ['一', 'yi', '1']],
      ['Dos', '二', 'Èr', 'Dos trazos horizontales. Para contar objetos se suele usar 两 (liǎng).', 'Cuarto tono seco con "r" suave al final.', ['二', 'er', '2']],
      ['Tres', '三', 'Sān', 'Tres trazos horizontales.', 'Primer tono alto y sostenido ("saaan").', ['三', 'san', '3']],
    ],
  },
  {
    level: 6,
    titleEs: 'Unidad 6 · Números 4 al 10',
    subtitleEs: 'Números frecuentes para precios y horas',
    steps: [
      ['Cuatro', '四', 'Sì', 'Cae firme en 4.º tono.', 'Sílaba corta: la "i" casi no suena ("ss").', ['四', 'si', '4']],
      ['Cinco', '五', 'Wǔ', 'Tercer tono suave.', 'Redondea los labios ("uǔ").', ['五', 'wu', '5']],
      ['Diez', '十', 'Shí', 'Forma una cruz (+). Muy útil para precios.', 'Segundo tono ascendente ("shí").', ['十', 'shi', '10']],
    ],
  },
  {
    level: 7,
    titleEs: 'Unidad 7 · Bebidas Básicas',
    subtitleEs: 'Pedir agua, té o café',
    steps: [
      ['Agua', '水', 'Shuǐ', 'En China es común que sirvan agua caliente o tibia.', 'Tercer tono ("shuei").', ['水', 'shui']],
      ['Té', '茶', 'Chá', 'Bebida tradicional presente en todas las comidas.', 'Segundo tono ascendente ("chá").', ['茶', 'cha']],
      ['Café', '咖啡', 'Kāfēi', 'Adaptación fonética del sonido "café".', 'Ambos en 1.º tono alto y plano.', ['咖啡', 'kafei', 'ka fei'], ['咖 (kā)', '啡 (fēi)'], ['水 (shuǐ)', '茶 (chá)']],
    ],
  },
  {
    level: 8,
    titleEs: 'Unidad 8 · Comida Esencial',
    subtitleEs: 'Alimentos diarios básicos',
    steps: [
      ['Arroz cocido', '米饭', 'Mǐfàn', '米 (grano) + 饭 (comida cocida).', '"Mǐ" (3.º) + "fàn" (4.º).', ['米饭', 'mifan', 'mi fan'], ['米 (mǐ)', '饭 (fàn)'], ['茶 (chá)', '水 (shuǐ)']],
      ['Pan', '面包', 'Miànbāo', 'Literalmente "paquete de harina".', '"Miàn" cae (4.º) y "bāo" sube plano (1.º).', ['面包', 'mianbao', 'mian bao'], ['面 (miàn)', '包 (bāo)'], ['米 (mǐ)', '水 (shuǐ)']],
      ['Fruta', '水果', 'Shuǐguǒ', 'Literalmente "fruto con agua".', 'Dos 3.º tonos: el primero suena ascendente ("shuíguǒ").', ['水果', 'shuiguo', 'shui guo'], ['水 (shuǐ)', '果 (guǒ)'], ['饭 (fàn)', '茶 (chá)']],
    ],
  },
  {
    level: 9,
    titleEs: 'Unidad 9 · Familia y Amigos',
    subtitleEs: 'Palabras cercanas para presentar a los tuyos',
    steps: [
      ['Mamá', '妈妈', 'Māma', 'Primer carácter en 1.º tono alto y el segundo neutro.', 'Muy parecido al español, tono parejo.', ['妈妈', 'mama']],
      ['Papá', '爸爸', 'Bàba', 'Cuarto tono firme seguido de tono neutro.', 'Suena "bà-ba".', ['爸爸', 'baba']],
      ['Amigo', '朋友', 'Péngyou', 'Segundo tono ascendente + tono neutro.', '"Péng" sube como pregunta.', ['朋友', 'pengyou', 'peng you'], ['朋 (péng)', '友 (you)'], ['妈妈 (māma)', '我 (wǒ)']],
    ],
  },
  {
    level: 10,
    titleEs: 'Unidad 10 · Colores y Tamaños',
    subtitleEs: 'Describir objetos y tamaños',
    steps: [
      ['Rojo', '红色', 'Hóngsè', '色 (sè) significa color; se añade al tono base.', 'Color de buena fortuna en la cultura china.', ['红色', 'hongse', 'hong se'], ['红 (hóng)', '色 (sè)'], ['大 (dà)', '小 (xiǎo)']],
      ['Grande', '大', 'Dà', 'Parece una persona abriendo los brazos.', 'Cuarto tono firme.', ['大', 'da']],
      ['Pequeño', '小', 'Xiǎo', 'Tercer tono suave.', 'Suena "shiǎo" con sonrisa.', ['小', 'xiao']],
    ],
  },
  {
    level: 11,
    titleEs: 'Unidad 11 · Primeras Combinaciones I',
    subtitleEs: 'Pedir bebidas con educación',
    steps: [
      ['Por favor deme agua', '请给我水', 'Qǐng gěi wǒ shuǐ', '"给我" significa "deme / dame".', 'Respeta la pausa en "qǐng".', ['请给我水', 'qing gei wo shui'], ['请 (qǐng)', '给我 (gěi wǒ)', '水 (shuǐ)'], ['茶 (chá)', '谢谢 (xièxie)']],
      ['Un café, por favor', '请给我一杯咖啡', 'Qǐng gěi wǒ yī bēi kāfēi', '杯 (bēi) es el clasificador para vasos o tazas.', '"Yī" cambia a 4.º tono antes de "bēi": "yì bēi".', ['请给我一杯咖啡', 'qing gei wo yi bei kafei'], ['请给我 (qǐng gěi wǒ)', '一杯 (yī bēi)', '咖啡 (kāfēi)'], ['水 (shuǐ)', '茶 (chá)']],
      ['Muchas gracias', '非常感谢', 'Fēicháng gǎnxiè', '"非常" significa "extremadamente / mucho".', 'Más cálido y formal que "xièxie".', ['非常感谢', 'feichang ganxie'], ['非常 (fēicháng)', '感谢 (gǎnxiè)'], ['不客气 (bù kèqi)', '你好 (nǐ hǎo)']],
    ],
  },
  {
    level: 12,
    titleEs: 'Unidad 12 · Primeras Combinaciones II',
    subtitleEs: 'Expresar cuando no entiendes algo',
    steps: [
      ['No entiendo (al oír)', '我听不懂', 'Wǒ tīngbudǒng', '我 (yo) + 听 (oír) + 不 (no) + 懂 (entender).', 'Mantén alto y plano "tīng" (1.º tono).', ['我听不懂', 'wo tingbudong'], ['我 (wǒ)', '听 (tīng)', '不 (bu)', '懂 (dǒng)'], ['你 (nǐ)', '好 (hǎo)']],
      ['No sé', '我不知道', 'Wǒ bù zhīdào', '"知道" significa saber o conocer un dato.', '"Zhīdào" lleva 1.º tono + 4.º tono.', ['我不知道', 'wo bu zhidao'], ['我 (wǒ)', '不 (bù)', '知道 (zhīdào)'], ['懂 (dǒng)', '谢谢 (xièxie)']],
      ['Hablo un poco de chino', '我会说一点中文', 'Wǒ huì shuō yīdiǎn Zhōngwén', '"一点" significa "un poco".', '"Shuō" en 1.º tono ("shuo").', ['我会说一点中文', 'wo hui shuo yidian zhongwen'], ['我会说 (wǒ huì shuō)', '一点 (yīdiǎn)', '中文 (Zhōngwén)'], ['很多 (hěn duō)', '水 (shuǐ)']],
    ],
  },

  // ETAPA 2: SUPERVIVENCIA Y CIUDAD (13-24)
  {
    level: 13,
    titleEs: 'Unidad 13 · Presentarse',
    subtitleEs: 'Tu nombre y nacionalidad en mandarín',
    steps: [
      ['Mucho gusto en conocerte', '很高兴认识你', 'Hěn gāoxìng rènshi nǐ', '"高兴" = feliz; "认识" = conocer a alguien.', 'Fluido y muy bien recibido.', ['很高兴认识你', 'hen gaoxing renshi ni'], ['很 (hěn)', '高兴 (gāoxìng)', '认识你 (rènshi nǐ)'], ['谢谢 (xièxie)', '再见 (zàijiàn)']],
      ['Me llamo...', '我叫卡洛斯', 'Wǒ jiào Kǎluòsī', '"叫 (jiào)" se usa para decir cómo te llamas.', 'Cambia el nombre por el tuyo.', ['我叫卡洛斯', '我叫', 'wo jiao'], ['我 (wǒ)', '叫 (jiào)', '卡洛斯 (Kǎluòsī)'], ['是 (shì)', '你 (nǐ)']],
      ['Soy de España', '我来自西班牙', 'Wǒ láizì Xībānyá', '"来自" = venir de / ser originario de.', '"Xībānyá" suena parecido a "Hispania".', ['我来自西班牙', 'wo laizi xibanya'], ['我 (wǒ)', '来自 (láizì)', '西班牙 (Xībānyá)'], ['中国 (Zhōngguó)', '叫 (jiào)']],
    ],
  },
  {
    level: 14,
    titleEs: 'Unidad 14 · Pedir Ayuda',
    subtitleEs: 'Solicitar apoyo cuando lo necesites',
    steps: [
      ['¡Ayuda!', '救命！', 'Jiùmìng!', 'Exclamación urgente para emergencias reales.', 'Para ayuda cotidiana amable usa "帮忙 (bāngmáng)".', ['救命', 'jiuming']],
      ['Necesito ayuda', '我需要帮助', 'Wǒ xūyào bāngzhù', '"需要" = necesitar; "帮助" = ayuda.', '"Bāng" (1.º) + "zhù" (4.º).', ['我需要帮助', 'wo xuyao bangzhu'], ['我 (wǒ)', '需要 (xūyào)', '帮助 (bāngzhù)'], ['水 (shuǐ)', '知道 (zhīdào)']],
      ['¿Habla español?', '您会说西班牙语吗？', 'Nín huì shuō Xībānyáyǔ ma?', '"吗 (ma)" al final convierte cualquier afirmación en pregunta.', 'Tono neutro al final en "ma".', ['您会说西班牙语吗', '你会说西班牙语吗', 'nin hui shuo xibanyayu ma'], ['您会说 (nín huì shuō)', '西班牙语 (Xībānyáyǔ)', '吗？(ma)'], ['中文 (Zhōngwén)', '不 (bù)']],
    ],
  },
  {
    level: 15,
    titleEs: 'Unidad 15 · Orientación Básica',
    subtitleEs: 'Preguntar dónde y seguir izquierda o derecha',
    steps: [
      ['¿Dónde está...?', '在哪里？', 'Zài nǎlǐ?', 'En chino el lugar va antes de "在哪里？".', '"Zài" cae (4.º) y "nǎlǐ" sube al final.', ['在哪里', 'zai nali'], ['在 (zài)', '哪里？(nǎlǐ)'], ['多少 (duōshǎo)', '什么 (shénme)']],
      ['Gire a la derecha', '向右转', 'Xiàng yòu zhuǎn', '"右 (yòu)" = derecha; "转 (zhuǎn)" = girar.', 'Cuarto tono seco en "yòu".', ['向右转', 'xiang you zhuan'], ['向 (xiàng)', '右 (yòu)', '转 (zhuǎn)'], ['左 (zuǒ)', '直走 (zhízǒu)']],
      ['Gire a la izquierda', '向左转', 'Xiàng zuǒ zhuǎn', '"左 (zuǒ)" = izquierda.', 'Tercer tono en "zuǒ".', ['向左转', 'xiang zuo zhuan'], ['向 (xiàng)', '左 (zuǒ)', '转 (zhuǎn)'], ['右 (yòu)', '去 (qù)']],
    ],
  },
  {
    level: 16,
    titleEs: 'Unidad 16 · Lugares Esenciales',
    subtitleEs: 'Baño, entrada y salida',
    steps: [
      ['Disculpe, ¿dónde está el baño?', '请问，洗手间在哪里？', 'Qǐngwèn, xǐshǒujiān zài nǎlǐ?', '"请问" = disculpe/puedo preguntar; "洗手间" = baño.', 'Primero dices "xǐshǒujiān", luego "zài nǎlǐ?".', ['请问洗手间在哪里', '洗手间在哪里', 'qingwen xishoujian zai nali'], ['请问，(qǐngwèn)', '洗手间 (xǐshǒujiān)', '在哪里？(zài nǎlǐ)'], ['出口 (chūkǒu)', '多少 (duōshǎo)']],
      ['Entrada', '入口', 'Rùkǒu', '入 (entrar) + 口 (boca/acceso).', 'Verás este letrero en metros y parques.', ['入口', 'rukou'], ['入 (rù)', '口 (kǒu)'], ['出 (chū)', '门 (mén)']],
      ['Salida', '出口', 'Chūkǒu', '出 (salir) + 口 (acceso).', 'Pronuncia "chū" con aire y 1.º tono.', ['出口', 'chukou'], ['出 (chū)', '口 (kǒu)'], ['入 (rù)', '间 (jiān)']],
    ],
  },
  {
    level: 17,
    titleEs: 'Unidad 17 · En la Cafetería',
    subtitleEs: 'Pedir café o té a tu gusto',
    steps: [
      ['Quiero un café americano', '我要一杯美式咖啡', 'Wǒ yào yī bēi Měishì kāfēi', '"美式" significa "estilo americano".', 'Claro y directo en cualquier cafetería.', ['我要一杯美式咖啡', 'wo yao yi bei meishi kafei'], ['我要 (wǒ yào)', '一杯 (yī bēi)', '美式咖啡 (Měishì kāfēi)'], ['水 (shuǐ)', '茶 (chá)']],
      ['Sin azúcar, por favor', '请不要加糖', 'Qǐng bùyào jiā táng', '"不要加..." = no agregue...; "糖" = azúcar.', '"Táng" sube en 2.º tono.', ['请不要加糖', '不要加糖', 'qing buyao jia tang'], ['请 (qǐng)', '不要 (bùyào)', '加糖 (jiā táng)'], ['加冰 (jiā bīng)', '辣 (là)']],
      ['Para llevar', '打包带走', 'Dǎbāo dàizǒu', 'Expresión muy natural para pedir para llevar.', 'En cafeterías basta decir "带走 (dàizǒu)".', ['打包带走', '带走', 'dabao daizou', 'daizou'], ['打包 (dǎbāo)', '带走 (dàizǒu)'], ['这里 (zhèlǐ)', '喝 (hē)']],
    ],
  },
  {
    level: 18,
    titleEs: 'Unidad 18 · En el Restaurante I',
    subtitleEs: 'Menú y cuenta',
    steps: [
      ['Por favor deme el menú', '请给我菜单', 'Qǐng gěi wǒ càidān', '"菜单" = menú (literalmente "lista de platos").', '"Cài" cae en 4.º tono ("tsài").', ['请给我菜单', 'qing gei wo caidan'], ['请给我 (qǐng gěi wǒ)', '菜单 (càidān)'], ['水 (shuǐ)', '结账 (jiézhàng)']],
      ['Tengo hambre', '我饿了', 'Wǒ è le', '"了 (le)" indica cambio de estado ("ya me dio hambre").', '"È" es 4.º tono breve en la garganta.', ['我饿了', 'wo e le'], ['我 (wǒ)', '饿了 (è le)'], ['饱 (bǎo)', '渴 (kě)']],
      ['La cuenta, por favor', '请结账', 'Qǐng jiézhàng', 'Fórmula corta y educada para pedir la cuenta.', 'También se usa mucho "买单 (mǎidān)".', ['请结账', '买单', 'qing jiezhang', 'maidan'], ['请 (qǐng)', '结账 (jiézhàng)'], ['菜单 (càidān)', '水 (shuǐ)']],
    ],
  },
  {
    level: 19,
    titleEs: 'Unidad 19 · En el Restaurante II',
    subtitleEs: 'Picante, dieta y halagos',
    steps: [
      ['Está muy rico', '很好吃', 'Hěn hǎochī', '好 (bien) + 吃 (comer) = delicioso.', 'Para bebidas se dice "好喝 (hǎohē)".', ['很好吃', 'hen haochi'], ['很 (hěn)', '好吃 (hǎochī)'], ['好喝 (hǎohē)', '辣 (là)']],
      ['Por favor no ponga picante', '请不要放辣', 'Qǐng bùyào fàng là', '"放辣" = poner picante.', '"Là" cae firme en 4.º tono.', ['请不要放辣', '不要放辣', 'qing buyao fang la'], ['请 (qǐng)', '不要 (bùyào)', '放辣 (fàng là)'], ['加糖 (jiā táng)', '好吃 (hǎochī)']],
      ['Soy vegetariano', '我吃素', 'Wǒ chīsù', 'Literalmente "yo como vegetariano".', '"Chī" (1.º) + "sù" (4.º).', ['我吃素', 'wo chisu'], ['我 (wǒ)', '吃素 (chīsù)'], ['吃肉 (chīròu)', '饿了 (è le)']],
    ],
  },
  {
    level: 20,
    titleEs: 'Unidad 20 · Precios y Compras',
    subtitleEs: 'Preguntar precios y pagar',
    steps: [
      ['¿Cuánto cuesta esto?', '这个多少钱？', 'Zhège duōshǎo qián?', '"这个" = esto; "多少钱" = cuánto dinero.', '"Qián" sube (2.º tono).', ['这个多少钱', '多少钱', 'zhege duoshao qian'], ['这个 (zhège)', '多少 (duōshǎo)', '钱？(qián)'], ['那个 (nàge)', '哪里 (nǎlǐ)']],
      ['Es demasiado caro', '太贵了', 'Tài guì le', '"太...了" significa "demasiado...".', '"Guì" cae seco en 4.º tono.', ['太贵了', 'tai gui le'], ['太 (tài)', '贵 (guì)', '了 (le)'], ['便宜 (piányi)', '好 (hǎo)']],
      ['¿Puedo pagar con tarjeta?', '可以刷卡吗？', 'Kěyǐ shuākǎ ma?', '"刷卡" = pasar la tarjeta.', '"Shuā" en 1.º tono plano.', ['可以刷卡吗', 'keyi shuaka ma'], ['可以 (kěyǐ)', '刷卡 (shuākǎ)', '吗？(ma)'], ['现金 (xiànjīn)', '不要 (bùyào)']],
    ],
  },
  {
    level: 21,
    titleEs: 'Unidad 21 · Transporte Urbano',
    subtitleEs: 'Metro y paradas de autobús',
    steps: [
      ['La estación de metro', '地铁站', 'Dìtiězhàn', '地 (tierra) + 铁 (hierro) + 站 (estación).', 'Dì (4.º) + tiě (3.º) + zhàn (4.º).', ['地铁站', 'ditiezhan'], ['地铁 (dìtiě)', '站 (zhàn)'], ['公交 (gōngjiāo)', '机场 (jīchǎng)']],
      ['¿Dónde está la parada de autobús?', '公交车站在哪里？', 'Gōngjiāochēzhàn zài nǎlǐ?', '"公交车" es el autobús público.', 'Separa bien "gōngjiāochē" + "zhàn".', ['公交车站在哪里', 'gongjiaochezhan zai nali'], ['公交车站 (gōngjiāochēzhàn)', '在 (zài)', '哪里？(nǎlǐ)'], ['地铁 (dìtiě)', '多少 (duōshǎo)']],
      ['Quiero comprar un boleto', '我要买一张票', 'Wǒ yào mǎi yī zhāng piào', '张 (zhāng) es el clasificador para cosas planas como boletos.', '"Mǎi" (comprar, 3.º tono) vs "mài" (vender, 4.º tono).', ['我要买一张票', 'wo yao mai yi zhang piao'], ['我要买 (wǒ yào mǎi)', '一张 (yī zhāng)', '票 (piào)'], ['一杯 (yī bēi)', '钱 (qián)']],
    ],
  },
  {
    level: 22,
    titleEs: 'Unidad 22 · Tomar un Taxi',
    subtitleEs: 'Indicaciones claras para el conductor',
    steps: [
      ['Necesito un taxi', '我需要一辆出租车', 'Wǒ xūyào yī liàng chūzūchē', '辆 (liàng) es el clasificador para vehículos.', '"Chūzūchē" = coche de alquiler/taxi.', ['我需要一辆出租车', 'wo xuyao yi liang chuzuche'], ['我需要 (wǒ xūyào)', '一辆 (yī liàng)', '出租车 (chūzūchē)'], ['地铁 (dìtiě)', '一张 (yī zhāng)']],
      ['Conductor, lléveme a este hotel', '师傅，请带我去这个酒店', 'Shīfu, qǐng dài wǒ qù zhège jiǔdiàn', '"师傅 (shīfu)" es trato respetuoso y cordial para conductores.', 'Redondea labios en "qù" ("chü").', ['师傅请带我去这个酒店', '请带我去这个酒店', 'shifu qing dai wo qu zhege jiudian'], ['师傅，(shīfu)', '请带我去 (qǐng dài wǒ qù)', '这个酒店 (zhège jiǔdiàn)'], ['机场 (jīchǎng)', '洗手间 (xǐshǒujiān)']],
      ['Por favor pare aquí', '请在这里停车', 'Qǐng zài zhèlǐ tíngchē', '"停" = detener; "车" = vehículo.', '"Tíng" sube en 2.º tono.', ['请在这里停车', 'qing zai zheli tingche'], ['请 (qǐng)', '在这里 (zài zhèlǐ)', '停车 (tíngchē)'], ['那里 (nàlǐ)', '走 (zǒu)']],
    ],
  },
  {
    level: 23,
    titleEs: 'Unidad 23 · En el Hotel I',
    subtitleEs: 'Check-in, llave y ascensor',
    steps: [
      ['Tengo una reserva', '我有预订', 'Wǒ yǒu yùdìng', '"有 (yǒu)" = tener; "预订" = reserva.', 'Yùdìng lleva dos 4.º tonos.', ['我有预订', 'wo you yuding'], ['我 (wǒ)', '有 (yǒu)', '预订 (yùdìng)'], ['没有 (méiyǒu)', '房间 (fángjiān)']],
      ['La tarjeta de mi habitación', '我的房卡', 'Wǒ de fángkǎ', 'En la mayoría de hoteles usan tarjeta magnética ("房卡").', '"的 (de)" indica posesión ("mi").', ['我的房卡', 'wo de fangka'], ['我的 (wǒ de)', '房卡 (fángkǎ)'], ['你的 (nǐ de)', '酒店 (jiǔdiàn)']],
      ['¿Dónde está el ascensor?', '电梯在哪里？', 'Diàntī zài nǎlǐ?', '电 (eléctrico) + 梯 (escalera) = ascensor.', '"Diàn" cae (4.º), "tī" plano (1.º).', ['电梯在哪里', 'dianti zai nali'], ['电梯 (diàntī)', '在 (zài)', '哪里？(nǎlǐ)'], ['洗手间 (xǐshǒujiān)', '入口 (rùkǒu)']],
    ],
  },
  {
    level: 24,
    titleEs: 'Unidad 24 · En el Hotel II',
    subtitleEs: 'Wi-Fi, desayuno y salida',
    steps: [
      ['¿Cuál es la contraseña del Wi-Fi?', 'Wi-Fi 密码是多少？', 'Wi-Fi mìmǎ shì duōshǎo?', 'Para pedir números o contraseñas en chino preguntan "¿cuánto es?" (是多少).', '"Mìmǎ" = contraseña.', ['wifi密码是多少', 'wi-fi 密码是多少', 'wifi mima shi duoshao'], ['Wi-Fi', '密码 (mìmǎ)', '是多少？(shì duōshǎo)'], ['哪里 (nǎlǐ)', '房卡 (fángkǎ)']],
      ['¿Incluye el desayuno?', '包含早餐吗？', 'Bāohán zǎocān ma?', '"早" (temprano) + "餐" (comida) = desayuno.', 'Tono neutro al final en "ma".', ['包含早餐吗', 'baohan zaocan ma'], ['包含 (bāohán)', '早餐 (zǎocān)', '吗？(ma)'], ['晚餐 (wǎncān)', '没有 (méiyǒu)']],
      ['Quisiera hacer el check-out', '我要退房', 'Wǒ yào tuìfáng', '退 (devolver) + 房 (habitación) = check-out.', '"Tuì" cae en 4.º tono.', ['我要退房', 'wo yao tuifang'], ['我 (wǒ)', '要 (yào)', '退房 (tuìfáng)'], ['预订 (yùdìng)', '入住 (rùzhù)']],
    ],
  },

  // ETAPA 3: VIDA DIARIA Y TIEMPO (25-36)
  {
    level: 25,
    titleEs: 'Unidad 25 · Días y Tiempo',
    subtitleEs: 'Hoy, mañana y ayer sin conjugar verbos',
    steps: [
      ['Hoy hace buen tiempo', '今天天气很好', 'Jīntiān tiānqì hěn hǎo', 'En chino los verbos no cambian; la palabra temporal ("今天" hoy) marca el tiempo.', '"Jīntiān" ambos en 1.º tono.', ['今天天气很好', 'jintian tianqi hen hao'], ['今天 (jīntiān)', '天气 (tiānqì)', '很好 (hěn hǎo)'], ['明天 (míngtiān)', '昨天 (zuótiān)']],
      ['Nos vemos mañana', '明天见', 'Míngtiān jiàn', '"明天" (mañana) + "见" (ver) = hasta mañana.', '"Míng" sube en 2.º tono.', ['明天见', 'mingtian jian'], ['明天 (míngtiān)', '见 (jiàn)'], ['今天 (jīntiān)', '再 (zài)']],
      ['Llegué ayer', '我昨天到的', 'Wǒ zuótiān dào de', '"昨天" = ayer; "到" = llegar.', '"Zuó" sube (2.º) y "dào" cae (4.º).', ['我昨天到的', 'wo zuotian dao de'], ['我 (wǒ)', '昨天 (zuótiān)', '到的 (dào de)'], ['明天 (míngtiān)', '去 (qù)']],
    ],
  },
  {
    level: 26,
    titleEs: 'Unidad 26 · La Hora y Citas',
    subtitleEs: 'Decir la hora exacta con 点 (diǎn)',
    steps: [
      ['¿Qué hora es?', '现在几点？', 'Xiànzài jǐ diǎn?', '"现在" = ahora; "几点" = qué hora.', '"Jǐ" + "diǎn": el primero sube (jí diǎn).', ['现在几点', 'xianzai ji dian'], ['现在 (xiànzài)', '几 (jǐ)', '点？(diǎn)'], ['今天 (jīntiān)', '多少 (duōshǎo)']],
      ['A las ocho de la mañana', '早上八点', 'Zǎoshang bā diǎn', 'Primero momento del día ("早上"), luego la hora ("八点").', '"Bā" alto y plano (1.º tono).', ['早上八点', 'zaoshang ba dian'], ['早上 (zǎoshang)', '八 (bā)', '点 (diǎn)'], ['晚上 (wǎnshang)', '十 (shí)']],
      ['Perdón por llegar tarde', '抱歉，我迟到了', 'Bàoqiàn, wǒ chídào le', '"迟到" = llegar tarde; "了" indica que ya pasó.', '"Bàoqiàn" dos 4.º tonos.', ['抱歉我迟到了', 'baoqian wo chidao le'], ['抱歉，(bàoqiàn)', '我 (wǒ)', '迟到了 (chídào le)'], ['早 (zǎo)', '明天 (míngtiān)']],
    ],
  },
  {
    level: 27,
    titleEs: 'Unidad 27 · El Clima',
    subtitleEs: 'Calor, frío y lluvia',
    steps: [
      ['Hoy hace mucho calor', '今天很热', 'Jīntiān hěn rè', '"热 (rè)" = caluroso.', 'En chino los adjetivos no necesitan verbo "ser"; basta "很" + adjetivo.', ['今天很热', 'jintian hen re'], ['今天 (jīntiān)', '很 (hěn)', '热 (rè)'], ['冷 (lěng)', '下雨 (xiàyǔ)']],
      ['Hace frío afuera', '外面很冷', 'Wàimiàn hěn lěng', '"外面" = afuera; "冷" = frío.', '"Lěng" lleva 3.º tono.', ['外面很冷', 'waimian hen leng'], ['外面 (wàimiàn)', '很 (hěn)', '冷 (lěng)'], ['里面 (lǐmiàn)', '热 (rè)']],
      ['Está lloviendo ahora', '现在正在下雨', 'Xiànzài zhèngzài xiàyǔ', '"正在" indica acción en curso justo ahora.', '"下雨" literalmente "bajar lluvia".', ['现在正在下雨', '现在下雨', 'xianzai zhengzai xiayu'], ['现在 (xiànzài)', '正在 (zhèngzài)', '下雨 (xiàyǔ)'], ['晴天 (qíngtiān)', '热 (rè)']],
    ],
  },
  {
    level: 28,
    titleEs: 'Unidad 28 · Ropa y Tallas',
    subtitleEs: 'Probarse prendas y pedir talla',
    steps: [
      ['¿Puedo probármelo?', '可以试一下吗？', 'Kěyǐ shì yīxià ma?', '"试一下" = probar un momento.', '"Shì" cae en 4.º tono.', ['可以试一下吗', 'keyi shi yixia ma'], ['可以 (kěyǐ)', '试一下 (shì yīxià)', '吗？(ma)'], ['买 (mǎi)', '刷卡 (shuākǎ)']],
      ['¿Tiene talla mediana?', '有中号的吗？', 'Yǒu zhōnghào de ma?', '中 (medio) + 号 (talla/número).', '"Zhōng" alto y plano (1.º).', ['有中号的吗', 'you zhonghao de ma'], ['有 (yǒu)', '中号的 (zhōnghào de)', '吗？(ma)'], ['大号 (dàhào)', '小号 (xiǎohào)']],
      ['Me gusta esta camisa', '我喜欢这件衬衫', 'Wǒ xǐhuan zhè jiàn chènshān', '件 (jiàn) es el clasificador para ropa superior.', '"Xǐhuan" = gustar.', ['我喜欢这件衬衫', 'wo xihuan zhe jian chenshan'], ['我喜欢 (wǒ xǐhuan)', '这件 (zhè jiàn)', '衬衫 (chènshān)'], ['一杯 (yī bēi)', '太贵 (tàiguì)']],
    ],
  },
  {
    level: 29,
    titleEs: 'Unidad 29 · Salud y Farmacia',
    subtitleEs: 'Explicar molestias comunes',
    steps: [
      ['Me duele la cabeza', '我头疼', 'Wǒ tóuténg', '头 (cabeza) + 疼 (doler).', '"Tóu" y "téng" suben ambos (2.º tono).', ['我头疼', 'wo touteng'], ['我 (wǒ)', '头 (tóu)', '疼 (téng)'], ['好 (hǎo)', '饿 (è)']],
      ['Necesito ir a la farmacia', '我要去药店', 'Wǒ yào qù yàodiàn', '药 (medicina) + 店 (tienda) = farmacia.', '"Yàodiàn" lleva dos 4.º tonos.', ['我要去药店', 'wo yao qu yaodian'], ['我要去 (wǒ yào qù)', '药店 (yàodiàn)'], ['酒店 (jiǔdiàn)', '公园 (gōngyuán)']],
      ['Tengo un poco de fiebre', '我有点发烧', 'Wǒ yǒudiǎn fāshāo', '"有点" = un poco (para algo molesto); "发烧" = fiebre.', '"Fāshāo" dos 1.º tonos.', ['我有点发烧', 'wo youdian fashao'], ['我 (wǒ)', '有点 (yǒudiǎn)', '发烧 (fāshāo)'], ['很好 (hěn hǎo)', '冷 (lěng)']],
    ],
  },
  {
    level: 30,
    titleEs: 'Unidad 30 · Gustos y Preferencias',
    subtitleEs: 'Decir lo que prefieres',
    steps: [
      ['Me gusta mucho la música', '我很喜欢音乐', 'Wǒ hěn xǐhuan yīnyuè', '"音乐" = música.', '"Yīn" (1.º) + "yuè" (4.º).', ['我很喜欢音乐', 'wo hen xihuan yinyue'], ['我 (wǒ)', '很喜欢 (hěn xǐhuan)', '音乐 (yīnyuè)'], ['不喜欢 (bù xǐhuan)', '书 (shū)']],
      ['No me gusta esperar', '我不喜欢等待', 'Wǒ bù xǐhuan děngdài', '"等待" = esperar.', '"Děng" en 3.º tono.', ['我不喜欢等待', 'wo bu xihuan dengdai'], ['我 (wǒ)', '不喜欢 (bù xǐhuan)', '等待 (děngdài)'], ['喜欢 (xǐhuan)', '走 (zǒu)']],
      ['Prefiero tomar té', '我更喜欢喝茶', 'Wǒ gèng xǐhuan hē chá', '"更 (gèng)" delante de "喜欢" significa "preferir / gustar más".', '"Gèng" cae en 4.º tono.', ['我更喜欢喝茶', 'wo geng xihuan he cha'], ['我 (wǒ)', '更喜欢 (gèng xǐhuan)', '喝茶 (hē chá)'], ['咖啡 (kāfēi)', '吃 (chī)']],
    ],
  },
  {
    level: 31,
    titleEs: 'Unidad 31 · Rutina de la Mañana',
    subtitleEs: 'Acciones diarias con orden natural',
    steps: [
      ['Me levanto temprano', '我起得很早', 'Wǒ qǐ de hěn zǎo', 'Verbo + 得 (de) + adjetivo describe cómo realizas la acción.', '"Zǎo" 3.º tono.', ['我起得很早', 'wo qi de hen zao'], ['我 (wǒ)', '起得 (qǐ de)', '很早 (hěn zǎo)'], ['很晚 (hěn wǎn)', '睡觉 (shuìjiào)']],
      ['Desayuno a las ocho', '我八点吃早饭', 'Wǒ bā diǎn chī zǎofàn', 'En mandarín la hora ("八点") siempre va antes del verbo ("吃").', 'Orden: Sujeto + Hora + Verbo.', ['我八点吃早饭', 'wo ba dian chi zaofan'], ['我 (wǒ)', '八点 (bā diǎn)', '吃早饭 (chī zǎofàn)'], ['晚饭 (wǎnfàn)', '明天 (míngtiān)']],
      ['Voy al trabajo en metro', '我坐地铁去上班', 'Wǒ zuò dìtiě qù shàngbān', '"坐" (sentarse/tomar) + transporte + 去 + destino.', '"Shàngbān" = ir a trabajar.', ['我坐地铁去上班', 'wo zuo ditie qu shangban'], ['我 (wǒ)', '坐地铁 (zuò dìtiě)', '去上班 (qù shàngbān)'], ['回家 (huíjiā)', '走路 (zǒulù)']],
    ],
  },
  {
    level: 32,
    titleEs: 'Unidad 32 · Trabajo y Oficina',
    subtitleEs: 'Reuniones y ocupación diaria',
    steps: [
      ['Ahora tengo una reunión', '我现在有个会议', 'Wǒ xiànzài yǒu gè huìyì', '"会议" = reunión formal.', '"Huìyì" dos 4.º tonos.', ['我现在有个会议', 'wo xianzai you ge huiyi'], ['我现在 (wǒ xiànzài)', '有个 (yǒu gè)', '会议 (huìyì)'], ['休息 (xiūxi)', '明天 (míngtiān)']],
      ['Trabajo desde casa', '我在家工作', 'Wǒ zài jiā gōngzuò', '在 + lugar + verbo: "en casa trabajo".', '"Gōngzuò" 1.º + 4.º tono.', ['我在家工作', 'wo zai jia gongzuo'], ['我 (wǒ)', '在家 (zài jiā)', '工作 (gōngzuò)'], ['公司 (gōngsī)', '玩 (wán)']],
      ['Estoy un poco ocupado', '我有点忙', 'Wǒ yǒudiǎn máng', '"忙 (máng)" = ocupado.', 'Segundo tono ascendente en "máng".', ['我有点忙', 'wo youdian mang'], ['我 (wǒ)', '有点 (yǒudiǎn)', '忙 (máng)'], ['闲 (xián)', '累 (lèi)']],
    ],
  },
  {
    level: 33,
    titleEs: 'Unidad 33 · Tiempo Libre',
    subtitleEs: 'Paseos, lectura y descanso',
    steps: [
      ['Me gusta caminar en el parque', '我喜欢在公园散步', 'Wǒ xǐhuan zài gōngyuán sànbù', '"在公园" (en el parque) va antes de "散步" (pasear).', '"Sànbù" dos 4.º tonos.', ['我喜欢在公园散步', 'wo xihuan zai gongyuan sanbu'], ['我喜欢 (wǒ xǐhuan)', '在公园 (zài gōngyuán)', '散步 (sànbù)'], ['工作 (gōngzuò)', '睡觉 (shuìjiào)']],
      ['Leo un libro cada noche', '我每天晚上看书', 'Wǒ měitiān wǎnshang kànshū', 'Para "leer libro" en chino dicen "mirar libro" (看书).', '"Měitiān" = todos los días.', ['我每天晚上看书', 'wo meitian wanshang kanshu'], ['我 (wǒ)', '每天晚上 (měitiān wǎnshang)', '看书 (kànshū)'], ['早上 (zǎoshang)', '写字 (xiězì)']],
      ['Veo películas el fin de semana', '我周末看电影', 'Wǒ zhōumò kàn diànyǐng', '"周末" = fin de semana; "电影" = película.', '"Diànyǐng" = sombra eléctrica (cine).', ['我周末看电影', 'wo zhoumo kan dianying'], ['我 (wǒ)', '周末 (zhōumò)', '看电影 (kàn diànyǐng)'], ['每天 (měitiān)', '听音乐 (tīng yīnyuè)']],
    ],
  },
  {
    level: 34,
    titleEs: 'Unidad 34 · Hablar del Pasado I',
    subtitleEs: 'Usar 了 (le) para acciones completadas',
    steps: [
      ['Fui al museo', '我去了博物馆', 'Wǒ qù le bówùguǎn', 'Colocar "了" tras el verbo indica acción realizada.', '"Bówùguǎn" = museo.', ['我去了博物馆', 'wo qu le bowuguan'], ['我 (wǒ)', '去了 (qù le)', '博物馆 (bówùguǎn)'], ['明天 (míngtiān)', '药店 (yàodiàn)']],
      ['Comí comida local', '我吃了当地菜', 'Wǒ chī le dāngdì cài', '"当地" = local.', '"Chī le" = comí.', ['我吃了当地菜', 'wo chi le dangdi cai'], ['我 (wǒ)', '吃了 (chī le)', '当地菜 (dāngdì cài)'], ['喝了 (hē le)', '水 (shuǐ)']],
      ['Vi a un viejo amigo', '我见了一位老朋友', 'Wǒ jiàn le yī wèi lǎo péngyou', '位 (wèi) es clasificador respetuoso para personas.', '"Lǎo" = viejo / de hace años.', ['我见了一位老朋友', 'wo jian le yi wei lao pengyou'], ['我见了 (wǒ jiàn le)', '一位 (yī wèi)', '老朋友 (lǎo péngyou)'], ['新 (xīn)', '一杯 (yī bēi)']],
    ],
  },
  {
    level: 35,
    titleEs: 'Unidad 35 · Hablar del Pasado II',
    subtitleEs: 'Negar el pasado siempre con 没 (méi)',
    steps: [
      ['Anoche no dormí bien', '我昨晚没睡好', 'Wǒ zuówǎn méi shuìhǎo', '¡Clave! El pasado negativo en chino usa "没 (méi)", nunca "不".', '"Méi" sube en 2.º tono.', ['我昨晚没睡好', 'wo zuowan mei shuihao'], ['我 (wǒ)', '昨晚 (zuówǎn)', '没睡好 (méi shuìhǎo)'], ['不 (bù)', '很好 (hěn hǎo)']],
      ['Olvidé mi teléfono en el hotel', '我把手机忘在酒店了', 'Wǒ bǎ shǒujī wàng zài jiǔdiàn le', '"手机" (mano + máquina) = teléfono móvil.', '"Wàng" = olvidar.', ['我把手机忘在酒店了', 'wo ba shouji wang zai jiudian le'], ['我把手机 (wǒ bǎ shǒujī)', '忘在 (wàng zài)', '酒店了 (jiǔdiàn le)'], ['带了 (dài le)', '公园 (gōngyuán)']],
      ['Ya pagué la cuenta', '我已经付钱了', 'Wǒ yǐjīng fùqián le', '"已经...了" = ya hice...', '"Fùqián" = pagar.', ['我已经付钱了', 'wo yijing fuqian le'], ['我 (wǒ)', '已经 (yǐjīng)', '付钱了 (fùqián le)'], ['还没 (háiméi)', '买 (mǎi)']],
    ],
  },
  {
    level: 36,
    titleEs: 'Unidad 36 · Planes Futuros',
    subtitleEs: 'Expresar intención con 打算 (dǎsuàn) o 要 (yào)',
    steps: [
      ['Mañana voy a viajar', '我明天要去旅行', 'Wǒ míngtiān yào qù lǚxíng', '"旅行" = viajar.', 'Cuida la "ü" en "lǚ" (labios en u pronunciando i).', ['我明天要去旅行', 'wo mingtian yao qu lvxing'], ['我明天 (wǒ míngtiān)', '要去 (yào qù)', '旅行 (lǚxíng)'], ['昨天 (zuótiān)', '工作 (gōngzuò)']],
      ['Este domingo descansaré', '这个星期天我要休息', 'Zhège Xīngqītiān wǒ yào xiūxi', '"星期天" = domingo; "休息" = descansar.', '"Xiūxi" suave al final.', ['这个星期天我要休息', 'zhege xingqitian wo yao xiuxi'], ['这个星期天 (zhège Xīngqītiān)', '我要 (wǒ yào)', '休息 (xiūxi)'], ['工作 (gōngzuò)', '昨天 (zuótiān)']],
      ['¿Qué planeas hacer el fin de semana?', '你周末打算做什么？', 'Nǐ zhōumò dǎsuàn zuò shénme?', '"打算" = planear/pensar hacer.', '"Shénme" = qué.', ['你周末打算做什么', 'ni zhoumo dasuan zuo shenme'], ['你周末 (nǐ zhōumò)', '打算 (dǎsuàn)', '做什么？(zuò shénme)'], ['哪里 (nǎlǐ)', '去了 (qù le)']],
    ],
  },

  // ETAPA 4: CONVERSACIÓN FLUIDA (37-48)
  {
    level: 37,
    titleEs: 'Unidad 37 · En el Aeropuerto I',
    subtitleEs: 'Pasaporte, puerta y hora de salida',
    steps: [
      ['Aquí está mi pasaporte', '这是我的护照', 'Zhè shì wǒ de hùzhào', '"护照" = pasaporte.', '"Hùzhào" dos 4.º tonos.', ['这是我的护照', 'zhe shi wo de huzhao'], ['这是 (zhè shì)', '我的 (wǒ de)', '护照 (hùzhào)'], ['房卡 (fángkǎ)', '票 (piào)']],
      ['¿Cuál es la puerta de embarque?', '登机口在哪里？', 'Dēngjīkǒu zài nǎlǐ?', '登 (subir) + 机 (avión) + 口 (puerta).', '"Dēngjī" ambos en 1.º tono.', ['登机口在哪里', 'dengjikou zai nali'], ['登机口 (dēngjīkǒu)', '在 (zài)', '哪里？(nǎlǐ)'], ['出口 (chūkǒu)', '酒店 (jiǔdiàn)']],
      ['¿A qué hora sale el vuelo?', '航班几点起飞？', 'Hángbān jǐ diǎn qǐfēi?', '"航班" = vuelo; "起飞" = despegar.', '"Qǐfēi" 3.º + 1.º tono.', ['航班几点起飞', 'hangban ji dian qifei'], ['航班 (hángbān)', '几点 (jǐ diǎn)', '起飞？(qǐfēi)'], ['到达 (dàodá)', '火车 (huǒchē)']],
    ],
  },
  {
    level: 38,
    titleEs: 'Unidad 38 · En el Aeropuerto II',
    subtitleEs: 'Equipaje de mano, retrasos y aduanas',
    steps: [
      ['Solo tengo equipaje de mano', '我只有随身行李', 'Wǒ zhǐyǒu suíshēn xíngli', '"随身" = que llevas contigo; "行李" = equipaje.', '"Xíngli" ligero al final.', ['我只有随身行李', 'wo zhiyou suishen xingli'], ['我 (wǒ)', '只有 (zhǐyǒu)', '随身行李 (suíshēn xíngli)'], ['没有 (méiyǒu)', '很多 (hěnduō)']],
      ['El vuelo está retrasado', '航班延误了', 'Hángbān yánwù le', '"延误" = retrasarse.', '"Yán" sube (2.º), "wù" cae (4.º).', ['航班延误了', 'hangban yanwu le'], ['航班 (hángbān)', '延误了 (yánwù le)'], ['起飞了 (qǐfēi le)', '取消 (qǔxiāo)']],
      ['¿Dónde está el control de aduanas?', '海关在哪里？', 'Hǎiguān zài nǎlǐ?', '海 (mar) + 关 (paso) = aduana.', '"Hǎiguān" 3.º + 1.º tono.', ['海关在哪里', 'haiguan zai nali'], ['海关 (hǎiguān)', '在 (zài)', '哪里？(nǎlǐ)'], ['出口 (chūkǒu)', '药店 (yàodiàn)']],
    ],
  },
  {
    level: 39,
    titleEs: 'Unidad 39 · Pedidos Detallados',
    subtitleEs: 'Pedir que hablen despacio o repitan',
    steps: [
      ['Por favor hable más despacio', '请您说慢一点', 'Qǐng nín shuō màn yīdiǎn', '"慢一点" = un poco más lento.', 'Enfatiza "màn" (4.º tono).', ['请您说慢一点', '请说慢一点', 'qing nin shuo man yidian'], ['请您 (qǐng nín)', '说 (shuō)', '慢一点 (màn yīdiǎn)'], ['快一点 (kuài yīdiǎn)', '听不懂 (tīngbudǒng)']],
      ['¿Puede repetirlo otra vez?', '能请您再说一遍吗？', 'Néng qǐng nín zài shuō yībiàn ma?', '"一遍" = una vez completa.', '"Zài" = otra vez.', ['能请您再说一遍吗', '再说一遍', 'neng qing nin zai shuo yibian ma'], ['能请您 (néng qǐng nín)', '再说一遍 (zài shuō yībiàn)', '吗？(ma)'], ['写下来 (xiě xiàlái)', '不 (bù)']],
      ['¿Qué plato recomienda hoy?', '今天您推荐什么菜？', 'Jīntiān nín tuījiàn shénme cài?', '"推荐" = recomendar.', '"Tuījiàn" 1.º + 4.º tono.', ['今天您推荐什么菜', 'jintian nin tuijian shenme cai'], ['今天您 (jīntiān nín)', '推荐 (tuījiàn)', '什么菜？(shénme cài)'], ['菜单 (càidān)', '吃素 (chīsù)']],
    ],
  },
  {
    level: 40,
    titleEs: 'Unidad 40 · Alergias y Dieta',
    subtitleEs: 'Comunicar alergias con claridad',
    steps: [
      ['Soy alérgico a los mariscos', '我对海鲜过敏', 'Wǒ duì hǎixiān guòmǐn', 'Estructura: 我对 [alérgeno] 过敏.', '"Guòmǐn" = alérgico.', ['我对海鲜过敏', 'wo dui haixian guomin'], ['我对 (wǒ duì)', '海鲜 (hǎixiān)', '过敏 (guòmǐn)'], ['喜欢 (xǐhuan)', '吃素 (chīsù)']],
      ['Sin lácteos, por favor', '请不要放奶制品', 'Qǐng bùyào fàng nǎizhìpǐn', '"奶制品" = productos lácteos.', '"Nǎi" = leche.', ['请不要放奶制品', 'qing buyao fang naizhipin'], ['请不要 (qǐng bùyào)', '放 (fàng)', '奶制品 (nǎizhìpǐn)'], ['放辣 (fàng là)', '加糖 (jiā táng)']],
      ['¿Qué ingredientes tiene este plato?', '这道菜里面有什么食材？', 'Zhè dào cài lǐmiàn yǒu shénme shícái?', '道 (dào) es el clasificador para platos cocinados.', '"Shícái" = ingredientes.', ['这道菜里面有什么食材', 'zhe dao cai limian you shenme shicai'], ['这道菜 (zhè dào cài)', '里面有 (lǐmiàn yǒu)', '什么食材？(shénme shícái)'], ['多少钱 (duōshǎo qián)', '好吃 (hǎochī)']],
    ],
  },
  {
    level: 41,
    titleEs: 'Unidad 41 · Tecnología y Móvil',
    subtitleEs: 'Batería, carga y señal',
    steps: [
      ['Mi teléfono se quedó sin batería', '我的手机没电了', 'Wǒ de shǒujī méidiàn le', '"没电了" = se quedó sin electricidad/batería.', 'Súper útil en viajes.', ['我的手机没电了', 'wo de shouji meidian le'], ['我的手机 (wǒ de shǒujī)', '没电了 (méidiàn le)'], ['有电 (yǒudiàn)', '房卡 (fángkǎ)']],
      ['¿Puedo cargar mi móvil aquí?', '我可以在这里充电吗？', 'Wǒ kěyǐ zài zhèlǐ chōngdiàn ma?', '"充电" = cargar electricidad/batería.', '"Chōngdiàn" 1.º + 4.º tono.', ['我可以在这里充电吗', 'wo keyi zai zheli chongdian ma'], ['我可以 (wǒ kěyǐ)', '在这里 (zài zhèlǐ)', '充电吗？(chōngdiàn ma)'], ['停车 (tíngchē)', '刷卡 (shuākǎ)']],
      ['Aquí no hay señal', '这里没有信号', 'Zhèlǐ méiyǒu xìnhào', '"信号" = señal.', '"Xìnhào" dos 4.º tonos.', ['这里没有信号', 'zheli meiyou xinhao'], ['这里 (zhèlǐ)', '没有 (méiyǒu)', '信号 (xìnhào)'], ['密码 (mìmǎ)', '有 (yǒu)']],
    ],
  },
  {
    level: 42,
    titleEs: 'Unidad 42 · Banco y Pagos',
    subtitleEs: 'Cajeros y cambio de dinero',
    steps: [
      ['¿Dónde hay un cajero automático?', '取款机在哪里？', 'Qǔkuǎnjī zài nǎlǐ?', '取 (sacar) + 款 (dinero) + 机 (máquina).', 'También entienden "ATM".', ['取款机在哪里', 'qukuanji zai nali'], ['取款机 (qǔkuǎnjī)', '在 (zài)', '哪里？(nǎlǐ)'], ['银行 (yínháng)', '药店 (yàodiàn)']],
      ['Quiero cambiar efectivo', '我想换点现金', 'Wǒ xiǎng huàn diǎn xiànjīn', '"换" = cambiar; "现金" = efectivo.', '"Xiǎng" = querer/pensar.', ['我想换点现金', 'wo xiang huan dian xianjin'], ['我想 (wǒ xiǎng)', '换点 (huàn diǎn)', '现金 (xiànjīn)'], ['刷卡 (shuākǎ)', '买 (mǎi)']],
      ['Mi tarjeta no funciona', '我的卡刷不了', 'Wǒ de kǎ shuābuliǎo', '"刷不了" = no logra pasar al cobrar.', 'Muy natural al pagar.', ['我的卡刷不了', 'wo de ka shuabuliao'], ['我的卡 (wǒ de kǎ)', '刷不了 (shuābuliǎo)'], ['没电了 (méidiàn le)', '可以 (kěyǐ)']],
    ],
  },
  {
    level: 43,
    titleEs: 'Unidad 43 · Comparar Opciones',
    subtitleEs: 'Comparaciones con 比 (bǐ)',
    steps: [
      ['Este es más barato que aquel', '这个比那个便宜', 'Zhège bǐ nàge piányi', 'Estructura: A 比 B + adjetivo ("A es más [adj] que B").', '"Piányi" = barato.', ['这个比那个便宜', 'zhege bi nage pianyi'], ['这个 (zhège)', '比那个 (bǐ nàge)', '便宜 (piányi)'], ['贵 (guì)', '很 (hěn)']],
      ['¿Cuál es el más cercano?', '哪一个最近？', 'Nǎ yī gè zuìjìn?', '"最 (zuì)" delante de un adjetivo forma el superlativo ("el más...").', '"Jìn" = cercano.', ['哪一个最近', 'na yi ge zuijin'], ['哪一个 (nǎ yī gè)', '最近？(zuìjìn)'], ['最远 (zuìyuǎn)', '这个 (zhège)']],
      ['Así es mucho mejor', '这样好多了', 'Zhèyàng hǎo duō le', 'Adjetivo + 多了 = "mucho más...".', 'Muy expresivo y corto.', ['这样好多了', 'zheyang hao duo le'], ['这样 (zhèyàng)', '好多了 (hǎo duō le)'], ['太贵了 (tàiguì le)', '一点 (yīdiǎn)']],
    ],
  },
  {
    level: 44,
    titleEs: 'Unidad 44 · Opiniones Cotidianas',
    subtitleEs: 'Opinar y estar de acuerdo',
    steps: [
      ['Creo que es una buena idea', '我觉得是个好主意', 'Wǒ juéde shì gè hǎo zhǔyi', '"觉得" = sentir/creer/parecer; "主意" = idea.', '"Jué" sube en 2.º tono.', ['我觉得是个好主意', 'wo juede shi ge hao zhuyi'], ['我觉得 (wǒ juéde)', '是个 (shì gè)', '好主意 (hǎo zhǔyi)'], ['不知道 (bù zhīdào)', '不好 (bù hǎo)']],
      ['Estoy totalmente de acuerdo', '我完全同意', 'Wǒ wánquán tóngyì', '"完全" = completamente; "同意" = estar de acuerdo.', '"Tóngyì" 2.º + 4.º tono.', ['我完全同意', 'wo wanquan tongyi'], ['我 (wǒ)', '完全 (wánquán)', '同意 (tóngyì)'], ['反对 (fǎnduì)', '觉得 (juéde)']],
      ['Todavía no estoy seguro', '我还不确定', 'Wǒ hái bù quèdìng', '"还 (hái)" = todavía; "确定" = seguro/decidido.', '"Quèdìng" dos 4.º tonos.', ['我还不确定', 'wo hai bu queding'], ['我 (wǒ)', '还不 (hái bù)', '确定 (quèdìng)'], ['已经 (yǐjīng)', '同意 (tóngyì)']],
    ],
  },
  {
    level: 45,
    titleEs: 'Unidad 45 · Pedir Favores con Tacto',
    subtitleEs: 'Fórmulas amables en convivencia',
    steps: [
      ['¿Podría hacerme un favor?', '能帮我一个忙吗？', 'Néng bāng wǒ yī gè máng ma?', '"帮忙" se separa con "我一个": 帮我一个忙.', '"Máng" sube (2.º tono).', ['能帮我一个忙吗', 'neng bang wo yi ge mang ma'], ['能 (néng)', '帮我一个忙 (bāng wǒ yī gè máng)', '吗？(ma)'], ['谢谢 (xièxie)', '不要 (bùyào)']],
      ['¿Le importa si abro la ventana?', '介意我开一下窗户吗？', 'Jièyì wǒ kāi yīxià chuānghu ma?', '"介意" = importar/molestar; "窗户" = ventana.', '"Kāi" = abrir.', ['介意我开一下窗户吗', 'jieyi wo kai yixia chuanghu ma'], ['介意 (jièyì)', '我开一下 (wǒ kāi yīxià)', '窗户吗？(chuānghu ma)'], ['关 (guān)', '门 (mén)']],
      ['Gracias por su paciencia', '谢谢您的耐心', 'Xièxie nín de nàixīn', '"耐心" = paciencia.', '"Nàixīn" 4.º + 1.º tono.', ['谢谢您的耐心', 'xiexie nin de naixin'], ['谢谢 (xièxie)', '您的 (nín de)', '耐心 (nàixīn)'], ['帮助 (bāngzhù)', '不客气 (bù kèqi)']],
    ],
  },
  {
    level: 46,
    titleEs: 'Unidad 46 · Describir Lugares',
    subtitleEs: 'Ambientes tranquilos o concurridos',
    steps: [
      ['Este lugar es muy tranquilo', '这个地方很安静', 'Zhège dìfang hěn ānjìng', '"地方" = lugar; "安静" = tranquilo.', '"Ānjìng" 1.º + 4.º tono.', ['这个地方很安静', 'zhege difang hen anjing'], ['这个地方 (zhège dìfang)', '很 (hěn)', '安静 (ānjìng)'], ['吵 (chǎo)', '热闹 (rènao)']],
      ['Hoy hay mucha gente en el museo', '今天博物馆人很多', 'Jīntiān bówùguǎn rén hěn duō', '"人很多" = hay muchísima gente.', 'Literalmente "personas muy muchas".', ['今天博物馆人很多', 'jintian bowuguan ren hen duo'], ['今天 (jīntiān)', '博物馆 (bówùguǎn)', '人很多 (rén hěn duō)'], ['很少 (hěn shǎo)', '没有 (méiyǒu)']],
      ['Aquí hay mucha historia', '这里有很多历史', 'Zhèlǐ yǒu hěnduō lìshǐ', '"历史" = historia.', '"Lìshǐ" 4.º + 3.º tono.', ['这里有很多历史', 'zheli you henduo lishi'], ['这里有 (zhèlǐ yǒu)', '很多 (hěnduō)', '历史 (lìshǐ)'], ['地方 (dìfang)', '信号 (xìnhào)']],
    ],
  },
  {
    level: 47,
    titleEs: 'Unidad 47 · Emociones y Ánimo',
    subtitleEs: 'Expresar alegría, cansancio y calma',
    steps: [
      ['Estoy muy feliz de estar aquí', '来到这里我非常开心', 'Láidào zhèlǐ wǒ fēicháng kāixīn', '"开心" (abrir el corazón) = feliz/alegre.', '"Kāixīn" ambos en 1.º tono.', ['来到这里我非常开心', 'laidao zheli wo feichang kaixin'], ['来到这里 (láidào zhèlǐ)', '我非常 (wǒ fēicháng)', '开心 (kāixīn)'], ['难过 (nánguò)', '累 (lèi)']],
      ['Me siento un poco cansado', '我觉得有点累', 'Wǒ juéde yǒudiǎn lèi', '"累 (lèi)" = cansado.', 'Cuarto tono breve.', ['我觉得有点累', 'wo juede youdian lei'], ['我觉得 (wǒ juéde)', '有点 (yǒudiǎn)', '累 (lèi)'], ['开心 (kāixīn)', '饿 (è)']],
      ['No te preocupes, todo bien', '别担心，没关系', 'Bié dānxīn, méi guānxi', '"别" = no hagas...; "没关系" = no importa/no pasa nada.', 'Aporta mucha calma.', ['别担心没关系', '没关系', 'bie danxin mei guanxi'], ['别担心，(bié dānxīn)', '没关系 (méi guānxi)'], ['抱歉 (bàoqiàn)', '忙 (máng)']],
    ],
  },
  {
    level: 48,
    titleEs: 'Unidad 48 · Llamadas y Mensajes',
    subtitleEs: 'Compartir contacto y despedirse hasta luego',
    steps: [
      ['¿Cuál es tu número de teléfono?', '你的电话号码是多少？', 'Nǐ de diànhuà hàomǎ shì duōshǎo?', '"电话号码" = número de teléfono.', 'Usa "是多少" para pedir números.', ['你的电话号码是多少', 'ni de dianhua haoma shi duoshao'], ['你的 (nǐ de)', '电话号码 (diànhuà hàomǎ)', '是多少？(shì duōshǎo)'], ['密码 (mìmǎ)', '名字 (míngzi)']],
      ['Luego te envío un mensaje', '我回头给你发消息', 'Wǒ huítóu gěi nǐ fā xiāoxi', '"发消息" = enviar mensaje.', '"Huítóu" = luego / más tarde.', ['我回头给你发消息', 'wo huitou gei ni fa xiaoxi'], ['我回头 (wǒ huítóu)', '给你 (gěi nǐ)', '发消息 (fā xiāoxi)'], ['打电话 (dǎ diànhuà)', '昨天 (zuótiān)']],
      ['Hablamos mañana por la tarde', '我们明天下午再聊', 'Wǒmen míngtiān xiàwǔ zài liáo', '"再聊" = charlamos luego.', '"Liáo" sube en 2.º tono.', ['我们明天下午再聊', 'women mingtian xiawu zai liao'], ['我们 (wǒmen)', '明天下午 (míngtiān xiàwǔ)', '再聊 (zài liáo)'], ['早上 (zǎoshang)', '见面 (jiànmiàn)']],
    ],
  },

  // ETAPA 5: MAESTRÍA Y SITUACIONES REALES (49-60)
  {
    level: 49,
    titleEs: 'Unidad 49 · Reservas y Cambios',
    subtitleEs: 'Organizar mesas y fechas por escrito',
    steps: [
      ['Quiero reservar una mesa para cuatro', '我想预订一张四人桌', 'Wǒ xiǎng yùdìng yī zhāng sìrén zhuō', '"四人桌" = mesa de cuatro personas.', '"Zhuō" en 1.º tono.', ['我想预订一张四人桌', 'wo xiang yuding yi zhang siren zhuo'], ['我想预订 (wǒ xiǎng yùdìng)', '一张 (yī zhāng)', '四人桌 (sìrén zhuō)'], ['退房 (tuìfáng)', '两人 (liǎngrén)']],
      ['¿Podemos cambiar la fecha al viernes?', '可以把日期改到星期五吗？', 'Kěyǐ bǎ rìqī gǎi dào Xīngqīwǔ ma?', '"改到..." = cambiar hacia una fecha.', '"Xīngqīwǔ" = viernes (día 5).', ['可以把日期改到星期五吗', 'keyi ba riqi gai dao xingqiwu ma'], ['可以把日期 (kěyǐ bǎ rìqī)', '改到 (gǎi dào)', '星期五吗？(Xīngqīwǔ ma)'], ['星期一 (Xīngqīyī)', '取消 (qǔxiāo)']],
      ['Por favor confirme por correo', '请通过电子邮件确认', 'Qǐng tōngguò diànzǐ yóujiàn quèren', '"确认" = confirmar.', '"通过" = por medio de.', ['请通过电子邮件确认', 'qing tongguo dianzi youjian queren'], ['请通过 (qǐng tōngguò)', '电子邮件 (diànzǐ yóujiàn)', '确认 (quèrèn)'], ['电话 (diànhuà)', '拒绝 (jùjué)']],
    ],
  },
  {
    level: 50,
    titleEs: 'Unidad 50 · Imprevistos en el Hotel',
    subtitleEs: 'Resolver problemas de ruido o agua caliente',
    steps: [
      ['Esta habitación es demasiado ruidosa', '这个房间太吵了', 'Zhège fángjiān tài chǎo le', '"吵 (chǎo)" = ruidoso.', 'Tercer tono marcado en "chǎo".', ['这个房间太吵了', 'zhege fangjian tai chao le'], ['这个房间 (zhège fángjiān)', '太 (tài)', '吵了 (chǎo le)'], ['安静 (ānjìng)', '干净 (gānjìng)']],
      ['No hay agua caliente en la ducha', '淋浴没有热水', 'Línyù méiyǒu rèshuǐ', '"淋浴" = ducha; "热水" = agua caliente.', '"Rè" = caliente; "lěng" = fría.', ['淋浴没有热水', 'linyu meiyou reshui'], ['淋浴 (línyù)', '没有 (méiyǒu)', '热水 (rèshuǐ)'], ['冷水 (lěngshuǐ)', '电梯 (diàntī)']],
      ['¿Podemos cambiar a una habitación más tranquila?', '可以换一间更安静的房间吗？', 'Kěyǐ huàn yī jiān gèng ānjìng de fángjiān ma?', '间 (jiān) es el clasificador para habitaciones.', '"更安静" = más tranquila.', ['可以换一间更安静的房间吗', 'keyi huan yi jian geng anjing de fangjian ma'], ['可以换 (kěyǐ huàn)', '一间更安静的 (yī jiān gèng ānjìng de)', '房间吗？(fángjiān ma)'], ['大 (dà)', '退房 (tuìfáng)']],
    ],
  },
  {
    level: 51,
    titleEs: 'Unidad 51 · Equipaje Perdido',
    subtitleEs: 'Reportar una maleta faltante',
    steps: [
      ['Mi equipaje todavía no llega', '我的行李还没有到', 'Wǒ de xíngli hái méiyǒu dào', '"还没有" = todavía no.', '"Dào" cae firme (4.º).', ['我的行李还没有到', 'wo de xingli hai meiyou dao'], ['我的行李 (wǒ de xíngli)', '还没有 (hái méiyǒu)', '到 (dào)'], ['已经 (yǐjīng)', '飞了 (fēi le)']],
      ['¿Dónde puedo hacer el reporte?', '请问在哪里可以登记？', 'Qǐngwèn zài nǎlǐ kěyǐ dēngjì?', '"登记" = registrar o levantar reporte.', '"Dēngjì" 1.º + 4.º tono.', ['请问在哪里可以登记', 'qingwen zai nali keyi dengji'], ['请问 (qǐngwèn)', '在哪里 (zài nǎlǐ)', '可以登记？(kěyǐ dēngjì)'], ['取款 (qǔkuǎn)', '吃饭 (chīfàn)']],
      ['Por favor envíenlo a mi hotel', '请送到我的酒店', 'Qǐng sòng dào wǒ de jiǔdiàn', '"送到..." = enviar/entregar hasta.', '"Sòng" cae en 4.º tono.', ['请送到我的酒店', 'qing song dao wo de jiudian'], ['请送到 (qǐng sòng dào)', '我的 (wǒ de)', '酒店 (jiǔdiàn)'], ['机场 (jīchǎng)', '拿走 (názǒu)']],
    ],
  },
  {
    level: 52,
    titleEs: 'Unidad 52 · Emergencias Médicas',
    subtitleEs: 'Urgencias de salud y pérdida de documentos',
    steps: [
      ['Necesito un médico de inmediato', '我马上需要看医生', 'Wǒ mǎshàng xūyào kàn yīshēng', '"马上" = enseguida/inmediatamente; "看医生" = ver al médico.', '"Yīshēng" ambos en 1.º tono.', ['我马上需要看医生', 'wo mashang xuyao kan yisheng'], ['我马上 (wǒ mǎshàng)', '需要 (xūyào)', '看医生 (kàn yīshēng)'], ['明天 (míngtiān)', '药店 (yàodiàn)']],
      ['Por favor llame a una ambulancia', '请叫一辆救护车', 'Qǐng jiào yī liàng jiùhùchē', '救 (salvar) + 护 (proteger) + 车 (vehículo).', '"Jiùhùchē" = ambulancia.', ['请叫一辆救护车', 'qing jiao yi liang jiuhuche'], ['请叫 (qǐng jiào)', '一辆 (yī liàng)', '救护车 (jiùhùchē)'], ['出租车 (chūzūchē)', '地铁 (dìtiě)']],
      ['Perdí mi pasaporte y necesito ayuda', '我的护照丢了，需要帮助', 'Wǒ de hùzhào diū le, xūyào bāngzhù', '"丢了" = se perdió.', '"Diū" en 1.º tono.', ['我的护照丢了需要帮助', 'wo de huzhao diu le xuyao bangzhu'], ['我的护照 (wǒ de hùzhào)', '丢了，(diū le)', '需要帮助 (xūyào bāngzhù)'], ['找到了 (zhǎodào le)', '房卡 (fángkǎ)']],
    ],
  },
  {
    level: 53,
    titleEs: 'Unidad 53 · Compras y Devoluciones',
    subtitleEs: 'Defectos, cambios y recibo',
    steps: [
      ['Este producto tiene un defecto', '这个商品有瑕疵', 'Zhège shāngpǐn yǒu xiácī', '"商品" = producto/artículo; "瑕疵" = defecto.', 'Útil para cambios en tienda.', ['这个商品有瑕疵', 'zhege shangpin you xiaci'], ['这个商品 (zhège shāngpǐn)', '有 (yǒu)', '瑕疵 (xiácī)'], ['很好 (hěn hǎo)', '便宜 (piányi)']],
      ['¿Puedo cambiarlo por otro?', '可以换一个新的吗？', 'Kěyǐ huàn yī gè xīn de ma?', '"换一个新的" = cambiar por uno nuevo.', '"Xīn" = nuevo.', ['可以换一个新的吗', 'keyi huan yi ge xin de ma'], ['可以换 (kěyǐ huàn)', '一个新的 (yī gè xīn de)', '吗？(ma)'], ['旧的 (jiù de)', '退 (tuì)']],
      ['Por favor deme el recibo', '请给我小票', 'Qǐng gěi wǒ xiǎopiào', '"小票" es el ticket o recibo de compra.', '"Xiǎopiào" 3.º + 4.º tono.', ['请给我小票', 'qing gei wo xiaopiao'], ['请给我 (qǐng gěi wǒ)', '小票 (xiǎopiào)'], ['菜单 (càidān)', '现金 (xiànjīn)']],
    ],
  },
  {
    level: 54,
    titleEs: 'Unidad 54 · Reuniones de Trabajo',
    subtitleEs: 'Proyectos, calendarios y resúmenes',
    steps: [
      ['Hoy presentaré el nuevo proyecto', '今天我来介绍新项目', 'Jīntiān wǒ lái jièshào xīn xiàngmù', '"介绍" = presentar; "项目" = proyecto.', '"Jièshào" dos 4.º tonos.', ['今天我来介绍新项目', 'jintian wo lai jieshao xin xiangmu'], ['今天我来 (jīntiān wǒ lái)', '介绍 (jièshào)', '新项目 (xīn xiàngmù)'], ['取消 (qǔxiāo)', '休息 (xiūxi)']],
      ['Revisemos el calendario juntos', '我们一起看一下日程表', 'Wǒmen yīqǐ kàn yīxià rìchéngbiǎo', '"一起" = juntos; "日程表" = agenda/calendario.', '"Yīqǐ" = juntos.', ['我们一起看一下日程表', 'women yiqi kan yixia richengbiao'], ['我们一起 (wǒmen yīqǐ)', '看一下 (kàn yīxià)', '日程表 (rìchéngbiǎo)'], ['菜单 (càidān)', '手机 (shǒujī)']],
      ['Te enviaré el resumen por correo', '我会发邮件给你总结', 'Wǒ huì fā yóujiàn gěi nǐ zǒngjié', '"总结" = resumen.', '"Zǒngjié" 3.º + 2.º tono.', ['我会发邮件给你总结', 'wo hui fa youjian gei ni zongjie'], ['我会发邮件 (wǒ huì fā yóujiàn)', '给你 (gěi nǐ)', '总结 (zǒngjié)'], ['昨天 (zuótiān)', '小票 (xiǎopiào)']],
    ],
  },
  {
    level: 55,
    titleEs: 'Unidad 55 · Negociación Amable',
    subtitleEs: 'Acuerdos, impuestos y reflexión',
    steps: [
      ['¿Podemos llegar a un acuerdo?', '我们可以达成协议吗？', 'Wǒmen kěyǐ dáchéng xiéyì ma?', '"达成协议" = alcanzar un acuerdo.', '"Xiéyì" = acuerdo.', ['我们可以达成协议吗', 'women keyi dacheng xieyi ma'], ['我们可以 (wǒmen kěyǐ)', '达成协议 (dáchéng xiéyì)', '吗？(ma)'], ['放弃 (fàngqì)', '刷卡 (shuākǎ)']],
      ['¿El precio incluye impuestos?', '这个价格含税吗？', 'Zhège jiàgé hánshuì ma?', '"价格" = precio; "含税" = incluye impuestos.', '"Hán" sube (2.º), "shuì" cae (4.º).', ['这个价格含税吗', 'zhege jiage hanshui ma'], ['这个价格 (zhège jiàgé)', '含税 (hánshuì)', '吗？(ma)'], ['免费 (miǎnfèi)', '很贵 (hěn guì)']],
      ['Necesito pensarlo un momento', '我需要考虑一下', 'Wǒ xūyào kǎolǜ yīxià', '"考虑" = considerar/pensar con calma.', 'Cuida la "ü" en "lǜ".', ['我需要考虑一下', 'wo xuyao kaolv yixia'], ['我需要 (wǒ xūyào)', '考虑 (kǎolǜ)', '一下 (yīxià)'], ['马上 (mǎshàng)', '确定 (quèdìng)']],
    ],
  },
  {
    level: 56,
    titleEs: 'Unidad 56 · Cultura y Hospitalidad',
    subtitleEs: 'Cortesía profunda y brindis',
    steps: [
      ['Este lugar es verdaderamente hermoso', '这个地方真是太美了', 'Zhège dìfang zhēnshì tài měi le', '"真是" = verdaderamente; "美" = hermoso.', 'Expresa admiración sincera.', ['这个地方真是太美了', 'zhege difang zhenshi tai mei le'], ['这个地方 (zhège dìfang)', '真是 (zhēnshì)', '太美了 (tài měi le)'], ['太吵了 (tài chǎo le)', '一般 (yībān)']],
      ['La gente aquí es muy amable', '这里的人非常热情', 'Zhèlǐ de rén fēicháng rèqíng', '"热情" = cálido/hospitalario.', '"Rèqíng" 4.º + 2.º tono.', ['这里的人非常热情', 'zheli de ren feichang reqing'], ['这里的人 (zhèlǐ de rén)', '非常 (fēicháng)', '热情 (rèqíng)'], ['冷淡 (lěngdàn)', '忙 (máng)']],
      ['Brindemos por nuestra amistad', '为我们的友谊干杯', 'Wèi wǒmen de yǒuyì gānbēi', '"干杯 (gānbēi)" = ¡salud! (literalmente "vaciar el vaso").', '"友谊" = amistad.', ['为我们的友谊干杯', 'wei women de youyi ganbei'], ['为我们的 (wèi wǒmen de)', '友谊 (yǒuyì)', '干杯 (gānbēi)'], ['工作 (gōngzuò)', '休息 (xiūxi)']],
    ],
  },
  {
    level: 57,
    titleEs: 'Unidad 57 · Contar una Anécdota',
    subtitleEs: 'Conectores narrativos paso a paso',
    steps: [
      ['Primero tomamos el tren temprano', '首先我们坐了早班火车', 'Shǒuxiān wǒmen zuò le zǎobān huǒchē', '"首先" = primero; "火车" = tren.', '"Shǒuxiān" 3.º + 1.º tono.', ['首先我们坐了早班火车', 'shouxian women zuo le zaoban huoche'], ['首先 (shǒuxiān)', '我们坐了 (wǒmen zuò le)', '早班火车 (zǎobān huǒchē)'], ['最后 (zuìhòu)', '飞机 (fēijī)']],
      ['De repente empezó a llover fuerte', '突然下起了大雨', 'Tūrán xià qǐ le dàyǔ', '"突然" = de repente; "大雨" = lluvia fuerte.', '"Tūrán" 1.º + 2.º tono.', ['突然下起了大雨', 'turan xia qi le dayu'], ['突然 (tūrán)', '下起了 (xià qǐ le)', '大雨 (dàyǔ)'], ['晴天 (qíngtiān)', '慢慢 (mànman)']],
      ['Al final todo salió muy bien', '最后一切都很顺利', 'Zuìhòu yīqiè dōu hěn shùnlì', '"一切" = todo; "顺利" = sin contratiempos/bien.', 'Cierre natural de historias.', ['最后一切都很顺利', 'zuihou yiqie dou hen shunli'], ['最后 (zuìhòu)', '一切都 (yīqiè dōu)', '很顺利 (hěn shùnlì)'], ['首先 (shǒuxiān)', '麻烦 (máfan)']],
    ],
  },
  {
    level: 58,
    titleEs: 'Unidad 58 · Consejos y Recomendaciones',
    subtitleEs: 'Guiar y advertir con naturalidad',
    steps: [
      ['Te recomiendo ir más temprano', '我建议你早点去', 'Wǒ jiànyì nǐ zǎodiǎn qù', '"建议" = sugerir/recomendar.', '"Jiànyì" dos 4.º tonos.', ['我建议你早点去', 'wo jianyini zaodian qu'], ['我建议你 (wǒ jiànyì nǐ)', '早点 (zǎodiǎn)', '去 (qù)'], ['晚点 (wǎndiǎn)', '回来 (huílái)']],
      ['Definitivamente vale la pena visitarlo', '绝对值得一去', 'Juéduì zhídé yī qù', '"值得" = valer la pena; "绝对" = definitivamente.', 'Expresión muy nativa.', ['绝对值得一去', 'juedui zhide yi qu'], ['绝对 (juéduì)', '值得 (zhídé)', '一去 (yī qù)'], ['无聊 (wúliáo)', '不去 (bù qù)']],
      ['Ten cuidado con el tráfico', '路上小心交通', 'Lùshang xiǎoxīn jiāotōng', '"小心" = tener cuidado; "交通" = tráfico.', '"Xiǎoxīn" = pequeño corazón (cuidado).', ['路上小心交通', 'lushang xiaoxin jiaotong'], ['路上 (lùshang)', '小心 (xiǎoxīn)', '交通 (jiāotōng)'], ['天气 (tiānqì)', '快速 (kuàisù)']],
    ],
  },
  {
    level: 59,
    titleEs: 'Unidad 59 · Expresar Matices',
    subtitleEs: 'Contrastes elegantes en conversación',
    steps: [
      ['Por un lado es más rápido', '一方面这样更快', 'Yī fāngmiàn zhèyàng gèng kuài', '"一方面..." = por un lado.', '"更快" = más rápido.', ['一方面这样更快', 'yi fangmian zheyang geng kuai'], ['一方面 (yī fāngmiàn)', '这样 (zhèyàng)', '更快 (gèng kuài)'], ['更慢 (gèng màn)', '总是 (zǒngshì)']],
      ['Sin embargo cuesta un poco más', '不过价格稍微高一点', 'Bùguò jiàgé shāowēi gāo yīdiǎn', '"不过" = sin embargo/pero.', '"稍微" = ligeramente.', ['不过价格稍微高一点', 'buguo jiage shaowei gao yidian'], ['不过 (bùguò)', '价格 (jiàgé)', '稍微高一点 (shāowēi gāo yīdiǎn)'], ['便宜 (piányi)', '而且 (érqiě)']],
      ['Todo depende de la situación', '这要看具体情况', 'Zhè yào kàn jùtǐ qíngkuàng', '"要看..." = depende de...; "情况" = situación.', 'Muy natural al dialogar.', ['这要看具体情况', 'zhe yao kan juti qingkuang'], ['这要看 (zhè yào kàn)', '具体 (jùtǐ)', '情况 (qíngkuàng)'], ['天气 (tiānqì)', '一定 (yīdìng)']],
    ],
  },
  {
    level: 60,
    titleEs: 'Unidad 60 · Despedida y Fluidez Total',
    subtitleEs: 'Cerrar el curso con maestría y gratitud',
    steps: [
      ['Muchas gracias por su paciente ayuda', '非常感谢您的耐心帮助', 'Fēicháng gǎnxiè nín de nàixīn bāngzhù', '"耐心帮助" = ayuda paciente y generosa.', 'Fórmula elegante y cálida.', ['非常感谢您的耐心帮助', 'feichang ganxie nin de naixin bangzhu'], ['非常感谢 (fēicháng gǎnxiè)', '您的 (nín de)', '耐心帮助 (nàixīn bāngzhù)'], ['对不起 (duìbuqǐ)', '没关系 (méi guānxi)']],
      ['Aprendí mucho en este viaje', '这次旅行我学到了很多', 'Zhè cì lǚxíng wǒ xuédào le hěnduō', '"学到了" = logré aprender.', 'Celebra tus 60 unidades.', ['这次旅行我学到了很多', 'zhe ci lvxing wo xuedao le henduo'], ['这次旅行 (zhè cì lǚxíng)', '我学到了 (wǒ xuédào le)', '很多 (hěnduō)'], ['忘了 (wàng le)', '一点 (yīdiǎn)']],
      ['Seguimos en contacto pronto', '我们回头再联系', 'Wǒmen huítóu zài liánxì', '"联系" = estar en contacto.', '¡Felicidades por completar las 60 unidades de chino!', ['我们回头再联系', 'women huitou zai lianxi'], ['我们 (wǒmen)', '回头 (huítóu)', '再联系 (zài liánxì)'], ['再见 (zàijiàn)', '现在 (xiànzài)']],
    ],
  },
];

export const CHINESE_CURRICULUM: TutorLevel[] = RAW_CHINESE_UNITS.map((unit) => ({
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
      tokens && tokens.length >= 3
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
      id: `zh-u${unit.level}-${idx + 1}`,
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

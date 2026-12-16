// Pure WordGames catalog: Pinterest Color Palettes, Pinterest Gallery & 18 Mini-Games

export const THEME_ITEMS = [
  {
    id: 'autumn_lilac',
    name: 'Осенний мандарин',
    emoji: '🍊',
    desc: 'Терракота, тёплый апельсин, золото и пыльная сирень',
    swatches: ['#642F37', '#C0350F', '#F3904B', '#F7C767', '#B89DBB']
  },
  {
    id: 'cherry_fizz',
    name: 'Cherry Fizz',
    emoji: '🍒',
    desc: 'Фарфоровый крем, вишня, нежный румянец и какао',
    swatches: ['#F3E8EC', '#E5B3B3', '#B15B64', '#D6D1CC', '#775E54']
  },
  {
    id: 'blue_silk',
    name: 'Голубой шёлк 052',
    emoji: '🌊',
    desc: 'Свежий голубой, деним и нежная лаванда',
    swatches: ['#F2F6F7', '#80DCF2', '#59B3F6', '#3467B8', '#B589DD']
  },
  {
    id: 'guava_citron',
    name: 'Гуава и Цитрон',
    emoji: '🍈',
    desc: 'Сочная ягода, розовая гуава и свежий лайм',
    swatches: ['#2C3626', '#8FA82E', '#D6336C', '#EC7794', '#F7A9B8']
  },
  {
    id: 'raspberry_macaron',
    name: 'Малиновый макарун',
    emoji: '🧁',
    desc: 'Яркая малина, персик, ваниль и сиреневый крем',
    swatches: ['#FF3197', '#FF99DF', '#FFAC8F', '#FEFBB2', '#9B87E8']
  },
  {
    id: 'cornell_moss',
    name: 'Корнелл и Мох',
    emoji: '🍂',
    desc: 'Винно-красный, лосось, тёплый лимон и лесной мох',
    swatches: ['#A81B18', '#E68871', '#DFCE79', '#4D5922', '#35140E']
  }
];

export const PINTEREST_GALLERY = [
  { id: 'pin_01', title: 'Нежный арт #1', src: './art_01.jpg' },
  { id: 'pin_02', title: 'Нежный арт #2', src: './art_02.jpg' },
  { id: 'pin_03', title: 'Нежный арт #3', src: './art_03.jpg' },
  { id: 'pin_04', title: 'Нежный арт #4', src: './art_04.jpg' },
  { id: 'pin_05', title: 'Нежный арт #5', src: './art_05.jpg' },
  { id: 'pin_06', title: 'Нежный арт #6', src: './art_06.jpg' },
  { id: 'pin_07', title: 'Нежный арт #7', src: './art_07.jpg' },
  { id: 'pin_08', title: 'Нежный арт #8', src: './art_08.jpg' },
  { id: 'pin_09', title: 'Нежный арт #9', src: './art_09.jpg' },
  { id: 'pin_10', title: 'Нежный арт #10', src: './art_10.jpg' }
];

export const GAMES_CATALOG = [
  { id: 'filword', cat: 'puzzles', icon: '🔍', title: 'Филворд', desc: 'Найди слова недели в сетке букв по переводам' },
  { id: 'cipher', cat: 'puzzles', icon: '🔐', title: 'Цифровой шифр', desc: 'Расшифруй слово по ключу цифр (Лайт / Детектив)' },
  { id: 'pixelart', cat: 'puzzles', icon: '🖼️', title: 'Открой картинку', desc: 'Угадывай слова и открой красивую картинку в коллекцию' },
  { id: 'crossword', cat: 'puzzles', icon: '✏️', title: 'Мини-кроссворд', desc: 'Пересекающиеся слова по подсказкам-переводам' },
  { id: 'wordle', cat: 'puzzles', icon: '🟩', title: 'Wordle', desc: '3 слова по переводу — проверь правописание по цветам букв' },
  { id: 'skeleton', cat: 'puzzles', icon: '🦴', title: 'Скелет слова', desc: 'Часть букв пропала — верни их на свои места' },

  { id: 'match', cat: 'fast', icon: '⚡', title: 'Блиц-пары', desc: 'Схлопни 6 пар слово ↔ перевод на скорость' },
  { id: 'swipe', cat: 'fast', icon: '💘', title: 'Свайп: Правда/Ложь', desc: 'Свайпай вправо или влево на скорость и комбо' },
  { id: 'memory', cat: 'fast', icon: '🃏', title: 'Мемори', desc: 'Открывай карточки рубашкой вверх и ищи пары' },
  { id: 'bingo', cat: 'fast', icon: '🎲', title: 'Бинго слов', desc: 'Закрывай слова на поле 3×3 до линии Бинго' },
  { id: 'bomb', cat: 'fast', icon: '💣', title: 'Бомба с таймером', desc: 'Успей выбрать перевод, пока горит фитиль' },
  { id: 'fake', cat: 'fast', icon: '🕵️', title: 'Найди фейк', desc: 'Среди 4 пар одна с подвохом — выкинь чужака' },
  { id: 'fortune', cat: 'fast', icon: '🎡', title: 'Колесо фортуны', desc: 'Крути барабан на очки и отвечай на слова' },

  { id: 'wheelwords', cat: 'build', icon: '🔤', title: 'Колесо букв', desc: 'Собери слово из букв по кругу (как Wordscapes)' },
  { id: 'typo', cat: 'build', icon: '🔎', title: 'Опечатка-детектив', desc: 'Найди единственный правильный вариант написания' },
  { id: 'streak', cat: 'build', icon: '🔥', title: 'Цепочка', desc: 'Сколько слов подряд переведёшь без единой ошибки?' },
  { id: 'audio', cat: 'build', icon: '🎧', title: 'Аудио-блиц', desc: 'Послушай произношение слова и угадай перевод' },
  { id: 'context', cat: 'build', icon: '📖', title: 'В контексте', desc: 'Живые английские фразы — вставь нужное слово по смыслу' },
  { id: 'boss', cat: 'build', icon: '👾', title: 'Босс-битва', desc: 'Ротация из 8 разных боссов — побеждай их словами и комбо!' }
];

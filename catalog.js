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
  { id: 'pin_01', title: 'Нежный арт #1', src: 'https://i.pinimg.com/736x/db/3b/d0/db3bd07a70cc3da88c264f7317e5bf6a.jpg' },
  { id: 'pin_02', title: 'Нежный арт #2', src: 'https://i.pinimg.com/736x/6a/82/06/6a82069ddc43c4977d4df112b5555193.jpg' },
  { id: 'pin_03', title: 'Нежный арт #3', src: 'https://i.pinimg.com/736x/bc/d8/a4/bcd8a435a7d2a4923352f953fb50cac9.jpg' },
  { id: 'pin_04', title: 'Нежный арт #4', src: 'https://i.pinimg.com/736x/c5/0a/55/c50a55844bdd87eb2eae4c24080debcf.jpg' },
  { id: 'pin_05', title: 'Нежный арт #5', src: 'https://i.pinimg.com/736x/63/b7/54/63b754095036e6292ec648b8722468ca.jpg' },
  { id: 'pin_06', title: 'Нежный арт #6', src: 'https://i.pinimg.com/736x/ac/20/fb/ac20fb146c049dd6b2370c9d5f0fb23b.jpg' },
  { id: 'pin_07', title: 'Нежный арт #7', src: 'https://i.pinimg.com/736x/e2/b3/5a/e2b35af662579d7158d6df86ba65d446.jpg' },
  { id: 'pin_08', title: 'Нежный арт #8', src: 'https://i.pinimg.com/736x/51/8c/f2/518cf2ef7347ae9e90b99c1dcad47d5b.jpg' },
  { id: 'pin_09', title: 'Нежный арт #9', src: 'https://i.pinimg.com/736x/e2/0c/29/e20c29af8e086c689e15d4720f16308f.jpg' },
  { id: 'pin_10', title: 'Нежный арт #10', src: 'https://i.pinimg.com/736x/ce/dc/2f/cedc2f863764fb24622d2fcdfcd86101.jpg' }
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

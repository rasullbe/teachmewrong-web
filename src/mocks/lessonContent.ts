import type { Localized } from '@/i18n';

export interface StageContent {
  paragraphs: Localized[];
  bullets?: Localized[];
  code?: string;
  codeCaption?: Localized;
}

const l = (ru: string, uz: string, en: string): Localized => ({ ru, uz, en });

/** Editorial demo content. Approved lesson content comes from the backend lesson material API. */
export const stageContent: Record<string, StageContent> = {
  introduction: {
    paragraphs: [
      l(
        'Программа: не набор магических команд, а точное описание шагов, которые компьютер выполняет с данными. Эта тема создаёт фундамент: вы учитесь отделять задачу от способа её решения.',
        'Dastur: sehrli buyruqlar to‘plami emas, balki kompyuter ma’lumotlar bilan bajaradigan aniq qadamlar tavsifi. Bu mavzu asos yaratadi: vazifani uning yechim usulidan ajratishni o‘rganasiz.',
        'A program is not a set of magical commands. It is a precise description of steps a computer performs on data. This topic builds the foundation: separating a problem from the method used to solve it.',
      ),
      l(
        'Мы начнём с алгоритма как конечной последовательности действий, затем посмотрим, как она превращается в код и почему важно проверять граничные случаи.',
        'Avval algoritmni chekli harakatlar ketma-ketligi sifatida ko‘rib chiqamiz, so‘ng u kodga qanday aylanishini va chegara holatlarini tekshirish nega muhimligini o‘rganamiz.',
        'We start with an algorithm as a finite sequence of actions, then see how it becomes code and why checking edge cases matters.',
      ),
    ],
    bullets: [
      l('Что считается алгоритмом', 'Algoritm nima hisoblanadi', 'What counts as an algorithm'),
      l('Как данные представлены в программе', 'Ma’lumot dasturda qanday ifodalanadi', 'How data is represented in a program'),
      l('Почему запуск не равен правильности', 'Nega bajarilish to‘g‘rilikni anglatmaydi', 'Why running is not the same as being correct'),
    ],
  },
  theory: {
    paragraphs: [
      l(
        'Алгоритм должен быть конечным, однозначным и иметь понятный результат. Псевдокод также может быть алгоритмом: язык описания не делает последовательность алгоритмом или не-алгоритмом.',
        'Algoritm tugallangan, aniq va tushunarli natijaga ega bo‘lishi kerak. Pseudokod ham algoritm bo‘la oladi: tavsif tili uni algoritm qilmaydi yoki inkor etmaydi.',
        'An algorithm must be finite, unambiguous, and produce a defined result. Pseudocode can also be an algorithm: the notation does not make or break it.',
      ),
      l(
        'Программа: алгоритм, записанный на языке программирования для конкретного исполнителя. Она добавляет детали: типы данных, синтаксис, ошибки времени выполнения и ограничения среды.',
        'Dastur: muayyan bajaruvchi uchun dasturlash tilida yozilgan algoritm. U qo‘shimcha tafsilotlarni qo‘shadi: ma’lumot turlari, sintaksis, ish vaqti xatolari va muhit cheklovlari.',
        'A program is an algorithm expressed in a programming language for a specific executor. It adds details: data types, syntax, runtime errors, and environment constraints.',
      ),
      l(
        'Сложность алгоритма описывает рост времени или памяти относительно размера входа. Это не гарантия скорости на конкретном компьютере, а способ сравнивать подходы.',
        'Algoritm murakkabligi kirish hajmiga nisbatan vaqt yoki xotira o‘sishini tavsiflaydi. Bu aniq kompyuterda tezlik kafolati emas, balki yondashuvlarni solishtirish usuli.',
        'Algorithm complexity describes how time or memory grows relative to input size. It is not a speed guarantee on a particular machine, but a way to compare approaches.',
      ),
    ],
    bullets: [
      l('Вход → обработка → выход', 'Kirish → qayta ishlash → chiqish', 'Input → processing → output'),
      l('Детерминированность и повторяемость', 'Aniqlik va takrorlanuvchanlik', 'Determinism and repeatability'),
      l('Корректность важнее скорости', 'To‘g‘rilik tezlikdan muhimroq', 'Correctness before speed'),
    ],
  },
  syntax: {
    paragraphs: [
      l(
        'Минимальная программа на C# показывает точку входа и один шаг. Обратите внимание: тело метода ограничено фигурными скобками, а инструкции заканчиваются точкой с запятой.',
        'C# dagi eng kichik dastur kirish nuqtasi va bitta qadamni ko‘rsatadi. E’tibor bering: metod tanasi figurali qavslar bilan cheklangan, operatorlar esa nuqta-vergul bilan tugaydi.',
        'A minimal C# program shows an entry point and one step. Note that the method body is bounded by braces and statements end with a semicolon.',
      ),
    ],
    code: `using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int[] values = { 4, 7, 2 };\n        int sum = 0;\n\n        foreach (int value in values)\n        {\n            sum += value;\n        }\n\n        Console.WriteLine(sum);\n    }\n}`,
    codeCaption: l('Точка входа, данные и один проход', 'Kirish nuqtasi, ma’lumotlar va bitta o‘tish', 'Entry point, data, and one pass'),
  },
  examples: {
    paragraphs: [
      l(
        'Один и тот же результат можно получить разными способами. Ниже: линейный поиск. Он проходит по элементам и останавливается, когда находит совпадение.',
        'Bir xil natijaga turli usullar bilan erishish mumkin. Quyida chiziqli qidiruv: elementlar bo‘ylab o‘tadi va moslik topilganda to‘xtaydi.',
        'The same result can be reached in different ways. Below is a linear scan: it walks through items and stops when it finds a match.',
      ),
    ],
    code: `static bool Contains(int[] values, int target)\n{\n    foreach (int value in values)\n    {\n        if (value == target) return true;\n    }\n\n    return false;\n}`,
    codeCaption: l('Линейный поиск', 'Chiziqli qidiruv', 'Linear search'),
  },
  application: {
    paragraphs: [
      l(
        'Этот фундамент используется в каждом backend-сервисе. Обработка запроса: последовательность шагов над входными данными, а корректность проверяется тестами на граничных значениях.',
        'Bu asos har bir backend xizmatida qo‘llanadi. So‘rovni qayta ishlash: kirish ma’lumotlari ustidagi qadamlar ketma-ketligi, to‘g‘rilik esa chegara qiymatlari bilan testlarda tekshiriladi.',
        'This foundation appears in every backend service: handling a request is a sequence of steps over input data, and correctness is checked with boundary tests.',
      ),
    ],
    bullets: [
      l('Валидация входных данных', 'Kirish ma’lumotlarini tekshirish', 'Input validation'),
      l('Обработка ошибок без сокрытия причины', 'Sababni yashirmasdan xatolarni boshqarish', 'Error handling without hiding the cause'),
      l('Тесты на пустом и предельном вводе', 'Bo‘sh va chegaraviy kiritish uchun testlar', 'Tests for empty and boundary input'),
    ],
  },
  mistakes: {
    paragraphs: [
      l(
        'Ошибка №1: считать, что код, который запускается, корректно. Запуск доказывает только то, что синтаксис допустим. Ошибка №2: проверять только «счастливый путь» и забывать пустой ввод.',
        '1-xato: ishga tushgan kod to‘g‘ri deb hisoblash. Ishga tushish faqat sintaksisning yaroqliligini isbotlaydi. 2-xato: faqat «baxtli yo‘l»ni tekshirib, bo‘sh kiritishni unutish.',
        'Mistake 1: assuming running code is correct. Running only proves the syntax is acceptable. Mistake 2: checking only the happy path and forgetting empty input.',
      ),
    ],
    bullets: [
      l('«У меня нет ошибок компиляции, значит всё правильно»', '«Kompyatsiya xatoligi yo‘q, demak hamma narsa to‘g‘ri»', '«It compiles, so it must be correct»'),
      l('Пропуск проверки пустого массива', 'Bo‘sh massivni tekshirishni unutish', 'Skipping the empty-array case'),
      l('Слишком ранняя оптимизация', 'Juda erta optimizatsiya', 'Premature optimisation'),
    ],
  },
};

export function starterCode(language: string): string {
  switch (language) {
    case 'python':
      return `# Write a function that sums a list of values.\ndef sum_values(values):\n    total = 0\n    for value in values:\n        total += value\n    return total\n\nprint(sum_values([4, 7, 2]))`;
    case 'typescript':
    case 'javascript':
      return `// Write a function that sums a list of values.\nfunction sumValues(values: number[]): number {\n  return values.reduce((total, value) => total + value, 0);\n}\n\nconsole.log(sumValues([4, 7, 2]));`;
    case 'java':
      return `// Write a method that sums an array of values.\nclass Program {\n    static int sumValues(int[] values) {\n        int total = 0;\n        for (int value : values) total += value;\n        return total;\n    }\n}`;
    case 'go':
      return `// Write a function that sums a slice of values.\npackage main\n\nimport "fmt"\n\nfunc sumValues(values []int) int {\n    total := 0\n    for _, value := range values {\n        total += value\n    }\n    return total\n}\n\nfunc main() {\n    fmt.Println(sumValues([]int{4, 7, 2}))\n}`;
    default:
      return `using System;\n\nclass Program\n{\n    static int SumValues(int[] values)\n    {\n        int total = 0;\n        foreach (int value in values)\n        {\n            total += value;\n        }\n        return total;\n    }\n}`;
  }
}

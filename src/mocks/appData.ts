import type { Localized } from '@/i18n';

export type ProjectDifficulty = 'easy' | 'medium' | 'hard';
export type ProjectStatus = 'available' | 'pending' | 'approved';

export interface DemoProject {
  id: string;
  title: Localized;
  description: Localized;
  difficulty: ProjectDifficulty;
  requiredKnowledge: Localized;
  requirements: Localized[];
  constraints: Localized[];
  acceptance: Localized[];
  status: ProjectStatus;
  directionId: string;
}

/** Example project used only on the public landing page. */
export const projects: DemoProject[] = [
  {
    id: 'task-queues',
    title: { ru: 'Управление задачами с очередями', uz: 'Navbatlar bilan vazifalarni boshqarish', en: 'Task manager with queues' },
    description: {
      ru: 'Сервис, который принимает задачи, обрабатывает их в фоне и позволяет безопасно повторять неудачные попытки.',
      uz: 'Vazifalarni qabul qilib, ularni fonda bajaradigan va muvaffaqiyatsiz urinishlarni xavfsiz qaytlaydigan xizmat.',
      en: 'A service that accepts tasks, processes them in the background, and safely retries failed attempts.',
    },
    difficulty: 'medium',
    requiredKnowledge: { ru: 'Классы, интерфейсы, асинхронность', uz: 'Classes, Interfaces, async', en: 'Classes, Interfaces, async' },
    requirements: [
      { ru: 'Создать задачу с приоритетом и сроком', uz: 'Create a task with priority and deadline', en: 'Create a task with priority and deadline' },
      { ru: 'Обрабатывать задачи в фоновом цикле', uz: 'Process tasks in a background loop', en: 'Process tasks in a background loop' },
      { ru: 'Записать результат в текстовой лог', uz: 'Write the result to a text log', en: 'Write the result to a text log' },
    ],
    constraints: [
      { ru: 'Без внешних очередей и баз данных', uz: 'No external queues or databases', en: 'No external queues or databases' },
      { ru: 'Максимум три попытки на задачу', uz: 'At most three attempts per task', en: 'At most three attempts per task' },
    ],
    acceptance: [
      { ru: 'Повтор не создаёт дубликатов', uz: 'A retry creates no duplicates', en: 'A retry creates no duplicates' },
      { ru: 'Ошибка задачи не останавливает очередь', uz: 'A task error does not stop the queue', en: 'A task error does not stop the queue' },
    ],
    status: 'pending',
    directionId: 'csharp',
  },
  {
    id: 'http-client',
    title: { ru: 'Устойчивый HTTP-клиент', uz: 'Chidamli HTTP mijozi', en: 'Resilient HTTP client' },
    description: {
      ru: 'Клиент для внешнего API с таймаутами, ограничением повторов и понятными ошибками.',
      uz: 'Tashqi API uchun mijoz: vaqt cheklovi, qayta urinishlar va tushunarli xatolar.',
      en: 'A client for an external API with timeouts, bounded retries, and clear errors.',
    },
    difficulty: 'easy',
    requiredKnowledge: { ru: 'HTTP, исключения, тесты', uz: 'HTTP, exceptions, tests', en: 'HTTP, exceptions, tests' },
    requirements: [
      { ru: 'Настроить таймаут на запрос', uz: 'Set a request timeout', en: 'Set a request timeout' },
      { ru: 'Различать сетевые ошибки и ошибки ответа', uz: 'Distinguish network and response errors', en: 'Distinguish network and response errors' },
    ],
    constraints: [{ ru: 'Не более двух повторов', uz: 'At most two retries', en: 'At most two retries' }],
    acceptance: [{ ru: 'Тесты покрывают все ветки ошибок', uz: 'Tests cover all error branches', en: 'Tests cover all error branches' }],
    status: 'available',
    directionId: 'python',
  },
  {
    id: 'metrics-api',
    title: { ru: 'API метрик с проверкой ввода', uz: 'Kiritishni tekshiruvchi metrikalar API’si', en: 'Metrics API with input validation' },
    description: {
      ru: 'Небольшой API, который принимает метрики, проверяет ввод и возвращает агрегаты.',
      uz: 'Kiritishni tekshirib, agregatlar qaytaradigan kichik metrikalar API’si.',
      en: 'A small API that accepts metrics, validates input, and returns aggregates.',
    },
    difficulty: 'hard',
    requiredKnowledge: { ru: 'REST, валидация, тесты', uz: 'REST, validation, tests', en: 'REST, validation, tests' },
    requirements: [
      { ru: 'Описать контракт запроса и ответа', uz: 'Define request and response contract', en: 'Define request and response contract' },
      { ru: 'Отклонять некорректные значения', uz: 'Reject invalid values', en: 'Reject invalid values' },
    ],
    constraints: [{ ru: 'Без внешнего хранилища', uz: 'No external storage', en: 'No external storage' }],
    acceptance: [{ ru: 'Корректные и некорректные запросы покрыты тестами', uz: 'Valid and invalid requests are tested', en: 'Valid and invalid requests are tested' }],
    status: 'available',
    directionId: 'javascript',
  },
];

# ⚡ AI Team Balancer

> **Розумний інструмент балансування навантаження команди на базі Gemini AI**

[![Next.js](https://img.shields.io/badge/Next.js-16.2-black?logo=next.js)](https://nextjs.org)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.5%20Flash-blue?logo=google)](https://ai.google.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss)](https://tailwindcss.com)

---

## 📖 Про проєкт

**AI Team Balancer** — це інтелектуальна SPA-система для Project Manager'ів та Team Lead'ів, яка допомагає в реальному часі аналізувати навантаження команди, виявляти ризики вигорання та отримувати конкретні рекомендації від Gemini AI щодо перерозподілу задач.

Розроблено у рамках 5-годинного ідеатону як повноцінний MVP із реальною AI-інтеграцією.

---

## 🚀 Ключові можливості

| Функція | Опис |
|---------|------|
| 📊 **AI Аналіз навантаження** | Gemini AI аналізує поточні задачі, години та навички і генерує бізнес-звіт |
| ✨ **Генератор команд** | Опишіть проєкт — AI створить реалістичну команду з навмисним дисбалансом для демо |
| 💬 **AI Copilot (чат)** | Задайте будь-яке запитання щодо команди: "Хто підходить для нової задачі?" |
| 🖐 **Drag & Drop** | Перетягуйте задачі між співробітниками з миттєвою AI-валідацією ризиків |
| 📡 **Radar Chart** | Візуалізація загальних компетенцій команди в різних технічних зонах |
| 📩 **Інтеграції** | Імітація експорту в Slack та Jira з toast-нотифікаціями |
| 🌙 **Dark / Light тема** | Адаптивне перемикання теми |
| ✏️ **JSON-редактор** | Завантажте власні дані команди у форматі JSON |

---

## 🛠 Технічний стек

```
Frontend:   Next.js 16 (App Router) + React 19 + TypeScript 5
Styling:    Tailwind CSS 4 + Vanilla CSS (glassmorphism, анімації)
AI:         Google Gemini 2.5 Flash (via @google/generative-ai)
DnD:        @dnd-kit/core + @dnd-kit/sortable
Charts:     Recharts (RadarChart)
Toast:      Sonner
Icons:      Lucide React
Deploy:     Firebase App Hosting / Vercel
```

---

## ⚙️ Встановлення та запуск

### 1. Клонування репозиторію
```bash
git clone <repo-url>
cd ai-team-balancer
npm install
```

### 2. Налаштування API ключа
Створіть файл `.env.local` у корені проєкту:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

> Отримати API ключ: [Google AI Studio](https://aistudio.google.com/app/apikey)

### 3. Запуск
```bash
npm run dev
```

Відкрийте [http://localhost:3000](http://localhost:3000)

---

## 📂 Структура проєкту

```
/
├── app/
│   ├── page.tsx                     # Головна сторінка (SPA)
│   ├── globals.css                  # Система дизайну (CSS змінні, анімації)
│   └── api/
│       ├── analyze-team/route.ts    # POST /api/analyze-team — AI аналіз
│       ├── chat/route.ts            # POST /api/chat — AI Copilot чат
│       ├── validate-transfer/route.ts # POST /api/validate-transfer — DnD валідація
│       └── generate-team/route.ts   # POST /api/generate-team — генератор команди
├── components/
│   ├── AnalysisPanel.tsx            # Права панель (аналіз + чат + інтеграції)
│   ├── TeamMemberCard.tsx           # Картка учасника (Droppable + Draggable задачі)
│   ├── SkillsRadarChart.tsx         # Radar Chart компетенцій
│   ├── MarkdownRenderer.tsx         # Відображення Markdown відповідей AI
│   └── StatusBadge.tsx              # Бейдж статусу (overloaded/optimal/bench)
├── lib/
│   └── prompts.ts                   # Системні та користувацькі промпти для Gemini
├── data/
│   └── team_data.json               # Дефолтні дані команди (in-memory)
└── types/
    └── team.ts                      # TypeScript інтерфейси (TeamData, TeamMember, Task...)
```

---

## 🎮 Сценарій для демо

1. **Відкрийте** [localhost:3000](http://localhost:3000) — побачите дефолтну команду "Alpha Squad"
2. **Натисніть "✨ Згенерувати"** → оберіть "ML-команда з 6 людей" → AI створить нову команду за 5-10 сек
3. **Натисніть "Проаналізувати команду"** → Gemini проаналізує навантаження та відповість розгорнутим бізнес-звітом (~15 сек)
4. **Запитайте AI Copilot**: *"Хто підходить для нової задачі з безпеки?"* — отримайте персоналізовану відповідь
5. **Перетягніть задачу** від перевантаженого до вільного співробітника → AI миттєво оцінить ризики
6. **Натисніть "Slack"** або **"Jira"** → побачите інтеграційні нотифікації

---

## 🔒 Безпека

- API ключ зберігається виключно на сервері (`.env.local`), не потрапляє у браузер
- Всі запити до Gemini проходять через Next.js API Routes (server-side proxy)

---

## 📄 Формат даних команди (JSON)

```json
{
  "team_name": "Назва команди",
  "sprint_capacity_hours_per_person": 40,
  "members": [
    {
      "id": 1,
      "name": "Ім'я Прізвище",
      "skills": ["React", "TypeScript", "Node.js"],
      "logged_hours_this_week": 52,
      "status": "overloaded",
      "current_tasks": [
        { "task_name": "Міграція на Kubernetes", "estimated_hours_left": 20 }
      ]
    }
  ]
}
```

**Статуси:** `overloaded` (> 40 год) · `optimal` (30-40 год) · `bench` (< 25 год)

---

## 📜 Ліцензія

MIT © 2025 AI Team Balancer — Ideathon MVP

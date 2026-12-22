# BudgetFlow 💰

### Personal Finance & Expense Analytics PWA

**Take control of your money. Track expenses, manage budgets, and understand your spending habits.**

BudgetFlow is a responsive, offline-first Progressive Web Application built with React 19, TypeScript, Tailwind CSS v4, and Recharts. It helps users manage monthly budgets, track expenses, analyze spending patterns, and maintain financial records with local data storage.

🌐 **Live Demo:** https://budgetflow-26.ai.studio/

---

## 📸 Screenshots
<img width="1918" height="815" alt="Screenshot 2026-12-22 132807" src="https://github.com/user-attachments/assets/f70dc954-c712-497b-860f-61f5d03f721f" />
<img width="1913" height="811" alt="Screenshot 2026-12-22 132841" src="https://github.com/user-attachments/assets/f74a2cdc-bea9-496f-bfce-82bd9f9c3d77" />



### Dashboard
Get an overview of your monthly budget, available balance, spending pace, budget health, and recent transactions.

![BudgetFlow Dashboard](docs/screenshots/dashboard.png)

### Analytics
Explore your spending habits through interactive charts, category breakdowns, weekly spending patterns, and financial summaries.

![BudgetFlow Analytics](docs/screenshots/analytics.png)

---

## ✨ Key Features

- **Smart Dashboard:** Monthly budget tracking, remaining balance, daily spending pace, and budget health gauge.
- **Expense Management:** Add, edit, delete, categorize, search, filter, and sort transactions.
- **Interactive Analytics:** Spending trends, category distribution, weekly spending rhythm, and payment method breakdown.
- **Multi-Currency Support:** INR, USD, EUR, GBP, and JPY.
- **Data Portability:** CSV exports and validated JSON backup and restore.
- **Offline-First PWA:** Installable application with custom Service Worker caching.
- **Responsive Design:** Adaptive desktop and mobile layouts.
- **Dark & Light Themes:** Persistent theme preferences.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS v4 |
| Charts | Recharts 3 |
| Animations | Motion |
| Icons | Lucide Icons |
| Date Handling | date-fns v4 |
| Storage | localStorage |
| Offline Support | Service Workers, PWA |

---

## ⚙️ Getting Started

### Prerequisites
- Node.js
- npm
- Git

### Installation

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd BudgetFlow
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🧠 Technical Highlights

- Built a local-first state management system using localStorage.
- Implemented custom Service Worker caching strategies for offline support.
- Developed interactive financial dashboards using Recharts.
- Implemented data validation and sanitization for JSON imports.
- Added CSV and JSON data export functionality.
- Created animated SVG budget progress indicators.
- Implemented responsive navigation and persistent dark/light themes.

---

## 🔒 Privacy & Data Storage

BudgetFlow stores financial information locally in the user's browser using localStorage. It does not require a backend server.

Users can export and restore their data using CSV and JSON functionality.

**Note:** Clearing browser storage may delete locally saved information. Users should maintain backups.

---

## 🚀 Future Improvements

- Cloud synchronization and user authentication.
- Recurring expense tracking.
- Savings goals and financial planning.
- Enhanced financial insights.

---

## 👨‍💻 Author

**Mann Patel**

B.Tech Computer Science & Engineering Student

- GitHub: https://github.com/mannptl261
- LinkedIn: https://www.linkedin.com/in/mann-patel-bb4022368/

---

## 📄 License

No open-source license has been specified for this project.

---

**Built with curiosity and a passion for creating useful software.** ❤️

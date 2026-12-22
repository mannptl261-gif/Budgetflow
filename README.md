# BudgetFlow 💰

### Personal Finance & Expense Analytics PWA

**Take control of your money. Track expenses, manage budgets, and understand your spending habits.**

BudgetFlow is a responsive, offline-first Progressive Web Application (PWA) designed to make personal finance management simple and accessible. It allows users to set monthly budgets, record and categorize expenses, monitor daily spending, and visualize financial habits through interactive analytics.

Built with React 19, TypeScript, Tailwind CSS v4, and Recharts, BudgetFlow provides a smooth experience across desktop and mobile devices, with offline support and local data storage.

🌐 **Live Demo:** [Add your deployed website URL here]

---

## ✨ Key Features

### 📊 Smart Dashboard
- Monitor total spending and remaining monthly budget.
- Track daily spending pace and safe-to-spend allowance.
- Animated circular budget progress indicator.
- Quick overview of recent transactions and top spending categories.

### 💳 Expense Management
- Add, edit, and delete expenses.
- Organize transactions into 10 spending categories.
- Support for 5 payment methods.
- Search, filter, and sort transactions.
- Undo deleted expenses.

### 📈 Interactive Analytics
- Daily spending trends using Area Charts.
- Category-wise expense breakdown using Pie Charts.
- Weekly spending patterns using animated column charts.
- Track daily averages and largest transactions.
- Payment method spending analysis.

### 🌍 Multi-Currency Support
Supports five currencies:
- INR (₹)
- USD ($)
- EUR (€)
- GBP (£)
- JPY (¥)

Uses locale-aware currency formatting for better readability.

### 💾 Data Management
- Export expenses as CSV.
- Create JSON backups.
- Import and validate JSON backup files.
- Restore sample data.
- Store information locally using browser localStorage.

### 📱 Offline-First PWA
- Installable on supported desktop and mobile devices.
- Custom Service Worker caching.
- Offline access to cached application resources.
- Live online/offline status indicator.
- Responsive mobile and desktop navigation.

### 🎨 User Experience
- Light and Dark themes.
- Smooth animations and transitions.
- Responsive layouts.
- Accessible dialogs and interface controls.
- Reduced-motion accessibility support.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS v4 |
| UI Utilities | clsx, tailwind-merge |
| Icons | Lucide Icons |
| Charts | Recharts 3 |
| Animations | Motion |
| Date Handling | date-fns v4 |
| Storage | Browser localStorage |
| Offline Support | Service Worker, PWA |
| Formatting | JavaScript Intl API |

---

## ⚙️ Getting Started

Follow these steps to run BudgetFlow locally.

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the project directory

```bash
cd BudgetFlow
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

### 5. Open in browser

Visit the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

---

## 🧠 Technical Highlights

Some important engineering implementations behind BudgetFlow:

**1. Offline-First Architecture**

Implemented a custom Service Worker with multiple caching strategies:
- Pre-caching for application shell and essential resources.
- Network-first strategy for page navigation.
- Cache-first strategy for Google Fonts.
- Stale-while-revalidate for same-origin static assets.

**2. Local Data Management**

Implemented a custom client-side state store backed by localStorage to manage expenses and budget information without requiring a backend server.

**3. Data Validation**

JSON imports are validated before being added to application state. This includes checking expense amounts, date formats, categories, payment methods, and duplicate IDs.

**4. Interactive Data Visualization**

Used Recharts and custom animated SVG components to transform expense records into meaningful financial insights.

**5. Responsive User Interface**

Designed adaptive navigation and layouts for mobile and desktop, with persistent theme preferences and smooth UI transitions.

---

## 🔒 Privacy & Data Storage

BudgetFlow uses browser localStorage for storing financial information.

- No backend server is required.
- User expense records remain in the browser's local storage.
- Users can manually export and restore their data.
- Clearing browser storage may remove saved application data, so regular backups are recommended.

---

## 🚀 Future Improvements

Potential improvements for future versions:

- Cloud synchronization and account authentication.
- Monthly and yearly financial reports.
- Savings goals and spending predictions.
- Recurring expense tracking.
- Enhanced financial insights and recommendations.

---

## 👨‍💻 Author

**Mann Patel**

B.Tech Computer Science & Engineering Student  
Interested in Software Development, Web Technologies, and Cloud Computing.

- GitHub: [mannptl261](https://github.com/mannptl261)
- LinkedIn: [Mann Patel](https://www.linkedin.com/in/mann-patel-bb4022368/)

---

## 📄 License

No open-source license has been specified for this project.

---

**Built with curiosity and a passion for creating useful software.** ❤️

If you find BudgetFlow interesting, feel free to explore the project and share your feedback!

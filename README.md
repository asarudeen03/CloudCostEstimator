# ☁️ CloudResource Cost Estimator

> **Live Web Dashboard:** [Open on Vercel](https://cloud-cost-estimator-iota.vercel.app/))

A cross-cloud infrastructure cost estimator (AWS, Azure, GCP) that evolved from a Java console + H2 DAO application into an interactive FinOps web dashboard with dynamic USD/INR currency conversion, multi-cloud comparisons, and persistent estimate history.

## 🛠️ Key Features
- **Dynamic Cost Calculation:** Computes monthly compute and storage estimates from active runtime hours, instance sizing (vCPU/RAM), and storage capacity.
- **Multi-Cloud Comparison:** Benchmarks closest-equivalent tiers across AWS, Azure, and GCP with stacked and side-by-side Recharts visualizations.
- **USD / INR Currency Toggle:** Switch between USD (`en-US`) and INR (`en-IN` Indian numbering) across KPI cards, charts, and saved records.
- **Dual Persistence:** Uses an embedded H2 SQL database (`cloudcost_db.mv.db`) in the Java app and `localStorage` in the web dashboard.
- **Modular DAO Architecture:** Separates database access (`DAO`), calculation logic (`Service`), and UI layers.

## 💻 Tech Stack
- **Web Dashboard:** React, Vite, Tailwind CSS, Lucide React, Recharts
- **Backend / Console:** Java (JDK 17+), JDBC, H2 Database Engine (Embedded SQL)
- **Pattern:** Data Access Object (DAO)

## 🏗️ Project Architecture
```text
CloudCostEstimator/
├── cloudcost_db.mv.db
├── lib/
├── src/com/cloudcost/
│   ├── app/App.java
│   ├── dao/
│   ├── model/
│   ├── service/CostCalculationService.java
│   └── util/DatabaseConnection.java
└── web-dashboard/
    ├── src/
    │   ├── data/pricing.js
    │   ├── utils/calculator.js
    │   ├── App.jsx
    │   └── index.css
    └── vite.config.js

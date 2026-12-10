# InvenTrack — Final Year Project Presentation Master Document

> **How to use this document:** Copy this slide-by-slide content directly into **Gamma.app**, **Canva**, **Google Slides**, or **PowerPoint** to generate your complete final-year project presentation deck. Every slide includes **On-Slide Content**, **Visual/Diagram Suggestions**, and **Speaker Notes**.

---

## Slide 1: Title Slide
- **Title:** **InvenTrack: Smart Inventory, Warehouse Mapping & AI Demand Forecasting Suite**
- **Subtitle:** An Intelligent Multi-Tier Inventory Management System for Retail SMEs & Organizations
- **Tagline:** *Predictive Stock Intelligence • Real-Time Auditability • Interactive Warehouse Simulation*
- **Metadata:** Final Year Capstone Project | Full-Stack Web & Machine Learning System
- **Visual Suggestion:** Split hero graphic showing the InvenTrack logo, Light Mode Dashboard screenshot, and a clean 3-tier badge (`Next.js` • `Laravel` • `Python ML`).
- **Speaker Notes:**
  > "Good morning/afternoon everyone. Today I am presenting **InvenTrack**, an intelligent inventory management and AI demand forecasting system designed specifically for retail SMEs and organizational asset tracking. Unlike traditional CRUD-only stock trackers, InvenTrack combines real-time warehouse visibility, third-party borrowing control, visual simulation, and machine-learning demand forecasting in one unified platform."

---

## Slide 2: Problem Statement & Motivation
- **Title:** Why Traditional Inventory Systems Fail SMEs
- **On-Slide Points:**
  - **Reactive Stock Management:** Businesses only notice shortages *after* a stockout occurs, causing lost sales.
  - **Overstock & Dead-Stock Capital Lockup:** Slow-moving items sit unnoticed in storage for months.
  - **Zero Physical Location Visibility:** Staff waste time searching across cupboards, racks, and shelves.
  - **Untracked Third-Party Borrowings:** Tools/equipment lent to staff or events are frequently lost or overdue.
  - **Lack of Audit Accountability:** Manual spreadsheets cannot prove *who* changed stock quantities or *when*.
- **Visual Suggestion:** 4-quadrant problem icon grid (Stockouts, Dead Stock, Lost Loans, No Audit Trail).
- **Speaker Notes:**
  > "Small and medium enterprises often rely on spreadsheets or basic CRUD apps. Those tools record what happened yesterday, but they cannot warn you what will run out next week, they don't track where an item sits physically, and they have no audit accountability."

---

## Slide 3: Proposed Solution & Objectives
- **Title:** The InvenTrack Solution
- **On-Slide Points:**
  - **Unified Inventory & Location Hierarchy:** `Cupboards → Storage Places (Shelves) → Items (SKUs)`.
  - **Proactive AI Demand Forecasting:** Predicts daily demand velocity, days-to-stockout, and exact reorder quantities with seasonal multipliers.
  - **Interactive Visual Warehouse Simulation:** 2D floor-map heat-map + 4-tier Supply Chain Disruption Ripple Graph.
  - **Trilingual & Voice-Enabled AI Assistant:** Live natural-language Q&A in **English, Tamil (`தமிழ்`), and Sinhala (`සිංහල`)** with English Voice I/O.
  - **Strict Auditability & Role-Based Access Control (RBAC):** Separate **Admin** and **Staff** permissions with immutable stock & activity logs.
- **Speaker Notes:**
  > "To solve these problems, InvenTrack integrates three layers: operational inventory & borrowing control, predictive machine learning, and interactive visual analytics—all secured behind role-based access control."

---

## Slide 4: System Architecture (3-Tier Microservice Design)
- **Title:** High-Level System Architecture
- **Architecture Flow:**
  ```text
  [ Next.js 16 Frontend (Port 3000) ]
     │  TypeScript • Tailwind CSS v4 • Axios + Bearer Auth
     ▼  REST API (JSON)
  [ Laravel REST API Backend (Port 8000) ]
     │  PHP 8.3 • Sanctum Auth • RBAC Middleware • Eloquent ORM
     ├──────────────────────────────┐
     ▼                              ▼
  [ SQLite Database ]      [ Python Flask ML Service (Port 5000) ]
    9 Relational Tables      scikit-learn • joblib • demand_model.pkl
  ```
- **Visual Suggestion:** Clean 3-tier architecture diagram with ports (`3000`, `8000`, `5000`) and arrows showing HTTP/JSON and ORM connections.
- **Speaker Notes:**
  > "Our architecture decouples presentation, business logic, and machine learning into three services. The Next.js frontend communicates with the Laravel API using Sanctum Bearer tokens. Laravel handles validation, RBAC, database transactions, and audit logging in SQLite, while delegating ML predictions to our Python Flask microservice."

---

## Slide 5: Technology Stack
- **Title:** Technologies & Tools Used
- **On-Slide Table:**
  | Layer | Technology | Purpose |
  | :--- | :--- | :--- |
  | **Frontend** | Next.js 16 (App Router), React, TypeScript, Tailwind CSS v4 | Responsive Light/Dark UI, animated charts, SVG visualizations |
  | **Backend API** | Laravel (PHP 8.3), Laravel Sanctum | RESTful endpoints, RBAC (`admin` / `staff`), atomic DB transactions |
  | **Database** | SQLite | Lightweight relational storage with migrations & seeders |
  | **AI / ML** | Python, Flask, scikit-learn, pandas, numpy, joblib | Trained `demand_model.pkl` + real-time inference & metrics |
  | **Voice & UX** | Web Speech API (`SpeechRecognition` & `speechSynthesis`) | English voice input/output for the AI Assistant |
- **Speaker Notes:**
  > "We chose Next.js 16 with TypeScript for type-safe UI, Laravel for secure API and transaction management, and Python Flask so our scikit-learn model can run independently as a microservice."

---

## Slide 6: Database Design & Entity Relationships
- **Title:** Relational Database Schema (9 Core Tables)
- **On-Slide Points:**
  - `users`: Authentication & roles (`admin`, `staff`).
  - `cupboards` → `places` → `items`: Physical storage hierarchy (`Cupboard → Shelf → Item`).
  - `categories` & `suppliers`: Product grouping and vendor directory linked to `items`.
  - `stock_transactions`: Append-only Stock In (`+`), Stock Out (`-`), and Adjustment ledger.
  - `borrowing_logs`: Third-party loan lifecycle (`borrowed`, `returned`, `overdue`).
  - `activity_logs`: System-wide audit trail storing `previous_value` and `new_value` JSON diffs.
- **Visual Suggestion:** ER Diagram showing `cupboards (1) ──< (N) places (1) ──< (N) items`, `categories/suppliers ──< items`, and `items ──< stock_transactions / borrowing_logs`.
- **Speaker Notes:**
  > "The database schema enforces referential integrity across 9 tables. Every stock change and borrowing action atomically updates item quantities and writes a corresponding audit record."

---

## Slide 7: Security, Authentication & Role-Based Access Control
- **Title:** Security & Role-Based Access Control (RBAC)
- **On-Slide Points:**
  - **Token Authentication:** Laravel Sanctum Bearer tokens with automatic `401` session handling.
  - **Two-Tier Permissions (Enforced in Both Frontend & Backend):**
    - **Admin (`admin@inventory.com`):** Full CRUD on Items, Categories, Suppliers, Cupboards, Places + User Management (`/users`) + System Audit Trail (`/activity-logs`).
    - **Staff (`staff@inventory.com`):** Read-only catalog & warehouse views; operational access to Borrowings, Stock Movements, AI Forecast, Reports, and Ask AI.
  - **Light & Dark Theme:** Default clean Light Mode with instant Dark Mode toggle.
- **Visual Suggestion:** Split screenshot of `/signin` and `/users` + RBAC permission matrix table.
- **Speaker Notes:**
  > "Security is enforced at both the UI layer and the Laravel route middleware layer. Staff cannot modify master catalog data or view admin audit logs, while admins retain full governance."

---

## Slide 8: Core Operations — Dashboard, Items, Stock Ledger & Borrowings
- **Title:** End-to-End Operational Workflows
- **On-Slide Points:**
  - **Executive Dashboard (`/dashboard`):** Animated KPI counters, Stock Availability Health bar, 7-Day Outbound Bar Chart, SKU Status Donut Chart, Top Moving Items, and Low-Stock Alerts.
  - **Inventory Catalog (`/items`):** Search by name/SKU/serial number + multi-filter by Category & Status (`in-store`, `borrowed`, `damaged`, `missing`).
  - **Immutable Stock Ledger (`/stock-transactions`):** `Stock In (+)`, `Stock Out (-)` with insufficient-stock protection (`422`), and `Adjustment`, plus safe note-only editing (`PATCH`).
  - **Borrowing Lifecycle (`/borrowings`):** Automatically deducts stock on checkout, restores stock on return, flags **Overdue** items automatically, and restores stock if a mistaken entry is deleted.
- **Visual Suggestion:** Dashboard screenshot showing the KPI cards, 7-day bar chart, and SKU donut chart.
- **Speaker Notes:**
  > "On the operational side, the Dashboard gives an instant live snapshot. Stock Movements maintain an immutable ledger so quantities cannot be silently altered, and Borrowings automatically manage stock deductions, returns, and overdue detection."

---

## Slide 9: Visual Warehouse Slot Map (`/cupboards` & `/places`)
- **Title:** Visual Warehouse & Cupboard Slot Mapping
- **On-Slide Points:**
  - **Interactive Slot Map + Card Grid Toggle:** View physical storage as color-coded shelf slots rather than plain text lists.
  - **Real-Time Slot Health Indicators:**
    - **Green:** Healthy stock (`> 5` units)
    - **Amber:** Low stock (`1–5` units inside)
    - **Red:** Empty or damaged/missing item
    - **Dashed:** Unassigned empty shelf
  - **Slot Inspector Modal:** Click any shelf slot to inspect all stored SKUs, quantities, and statuses immediately.
- **Visual Suggestion:** Screenshot of `/cupboards` in Slot Map mode + Slot Inspector modal.
- **Speaker Notes:**
  > "Instead of forcing staff to read tables to find items, our Visual Warehouse Slot Map displays every cupboard and shelf as color-coded health tiles. Clicking any shelf opens a live Slot Inspector."

---

## Slide 10: AI Demand Forecasting & ML Engine (`/ai-forecast`)
- **Title:** AI Demand Forecasting & Proactive Reordering
- **On-Slide Points:**
  - **Proactive Stockout & Reorder Intelligence (`GET /api/ai/forecast-all`):**
    - Calculates **Daily Demand Velocity**, **Days Until Stockout**, and **Confidence Score (%)**.
    - Detects **Stockout Imminent**, **Low Stock**, **Overstocked**, **Dead Stock**, and **Optimal** SKUs.
    - **1-Click Apply Reorder:** Automatically triggers a `Stock In` transaction from AI recommendations.
  - **Seasonal / Festive Multiplier Engine:** Simulates **Christmas Peak (`1.45×`)**, **Festive (`1.40×`)**, **New Year (`1.35×`)**, **Winter (`1.20×`)**, and **Summer (`1.15×`)**.
  - **ML Demand Simulator (`POST /api/ai/predict`):** Uses `demand_model.pkl` (Linear Regression) with Category, Region, Price, Discount, Weather, and Promotion inputs + **MAE / RMSE / MAPE (%)** benchmark table.
- **Visual Suggestion:** Screenshot of `/ai-forecast` showing clickable KPI filters, forecast table, and Current Stock vs. 30-Day Demand chart.
- **Speaker Notes:**
  > "Our AI module bridges machine learning with daily operations. It combines our trained Linear Regression model with live 30-day transaction velocity and seasonal multipliers to predict exact stockout dates and recommend reorder quantities—which users can apply in one click."

---

## Slide 11: Interactive Warehouse Flow & Supply Chain Ripple Simulator (`/warehouse-sim`)
- **Title:** 2D Warehouse Flow & Supply Chain Disruption Simulator
- **On-Slide Points:**
  - **Mode 1 — Animated 2D Warehouse Flow & Heat-Map:**
    - Simulates a 24-hour cycle (`H1 → H24`) from **Receiving Dock (Inbound)** → **Live Shelf Heat-Map** → **Dispatch & Borrowing Bay (Outbound)** with animated SVG cargo particles.
    - Supports **Normal Day (`1.0×`)**, **Festive Rush (`1.8×`, no restock)**, and **Inbound Restock Wave** scenarios without modifying real database stock.
  - **Mode 2 — Supply Chain Disruption Ripple Graph:**
    - 4-tier interactive dependency graph: **Suppliers → Categories → Affected SKUs → Impacted Shelves**.
    - Simulates supplier delays (`1–21 days`) and **Bulk Borrowing Surges**, highlighting stockout-risk SKUs and at-risk shelves in real time.
- **Visual Suggestion:** Side-by-side screenshots of **2D Warehouse Flow** (with Amber shelf heat-map) and **Supply Chain Ripple Graph**.
- **Speaker Notes:**
  > "To help managers stress-test their warehouse without touching live stock, we built a 2D Warehouse Flow simulator and a 4-tier Supply Chain Ripple Graph. You can watch how shelves heat up during a Festive Rush or see which shelves are at risk if a key supplier is delayed by 7 days."

---

## Slide 12: Trilingual & Voice-Enabled AI Assistant ("Ask AI")
- **Title:** Conversational AI Inventory Assistant (`EN | தமிழ் | සිංහල`)
- **On-Slide Points:**
  - **Available on Every Page:** Floating **Ask AI** drawer powered by `POST /api/ai/ask`.
  - **Trilingual Support + Auto-Detection:** Supports **English**, **Tamil (`தமிழ்`)**, and **Sinhala (`සිංහල`)** with automatic Unicode script detection.
  - **Understands Live Data + Typos:** Answers queries on specific items (name/SKU), balance stock (`levenshtein` fuzzy typo tolerance), reorders, Christmas demand, overdue borrowings, dead stock, and top sellers.
  - **English Voice I/O:** Built-in **Speech-to-Text (`🎤`)** and **Text-to-Speech (`Listen (EN)`)** *(explicitly noted as English-only in UI)*.
- **Visual Suggestion:** Screenshot of the **Ask AI** chat drawer open with highlight metric cards and language switcher (`EN | தமிழ் | සිංහල`).
- **Speaker Notes:**
  > "For accessibility across diverse teams in Sri Lanka, our Ask AI assistant supports English, Tamil, and Sinhala text queries backed by live database and ML forecast data, plus English voice input and spoken answers."

---

## Slide 13: Reports, Analytics & Business Insights (`/reports`)
- **Title:** Period Analytics, Turnover & Market Basket Insights
- **On-Slide Points:**
  - **Time-Window Filtering:** **Daily**, **Weekly**, **Quarterly**, and **Yearly** analytics + **1-Click CSV Export**.
  - **Key Business Metrics:** Period Outbound Units, **Inventory Turnover Ratio**, Low Stock Alerts, and Dead/Overstock Counts.
  - **Actionable Insights:** Daily Sales Trend Bar Chart, Top 5 Best-Selling Products, 30-Day Dead-Stock & Overstock lists, and **Frequently Bought Together** product pairs.
- **Visual Suggestion:** Screenshot of `/reports` showing KPIs and the Sales/Outbound Trend bar chart.
- **Speaker Notes:**
  > "The Reports module translates raw transactions into management KPIs like Inventory Turnover, 30-day dead-stock detection, and Frequently Bought Together pairs for bundling."

---

## Slide 14: Live Demo Flow (5-Minute Presentation Script)
- **Title:** Live System Demonstration Plan
- **Step-by-Step Demo Flow:**
  1. **Sign In (`/signin`):** Log in as Admin (`admin@inventory.com` / `password123`) — highlight default Light Mode + Dark Mode toggle.
  2. **Dashboard (`/dashboard`):** Show animated KPIs, 7-day bar chart, and SKU status donut chart.
  3. **Visual Warehouse (`/cupboards`):** Click a shelf slot in **Slot Map** view to inspect items.
  4. **AI Demand Forecast (`/ai-forecast`):** Switch Season to **Christmas Peak (`1.45×`)**, filter **Needs Reorder**, and click **Apply Reorder** (prove live stock update).
  5. **Warehouse Simulation (`/warehouse-sim`):** Run **Festive Rush** in **2D Warehouse Flow**, then switch to **Supply Chain Ripple Graph**.
  6. **Ask AI Assistant:** Ask *"balance stock?"* (with voice/text), then switch to **தமிழ்** or **සිංහල** and click a prompt.
- **Speaker Notes:**
  > "Keep the demo under 5 minutes by following this end-to-end flow: start at the Dashboard, show physical location mapping, trigger a live AI reorder, run the visual simulation, and close with the trilingual Ask AI assistant."

---

## Slide 15: Conclusion & Future Enhancements
- **Title:** Conclusion & Future Scope
- **On-Slide Points:**
  - **Summary:** Successfully delivered a 3-tier full-stack inventory & AI forecasting platform combining operational control, ML predictions, visual simulation, and trilingual AI assistance.
  - **Future Enhancements:**
    - Automated **Purchase Order (PO)** generation & supplier email integration.
    - **Mobile QR/Barcode Scanner** for instant warehouse check-in/out.
    - Automated **scheduled ML retraining** pipeline on live store history.
    - **Tamil & Sinhala neural voice synthesis** for full multilingual voice support.
- **Speaker Notes:**
  > "In conclusion, InvenTrack demonstrates how modern web engineering and practical machine learning can solve real inventory challenges for SMEs. Thank you, and I am happy to answer any questions."

---

## Bonus: Anticipated Viva / Lecturer Q&A Cheat Sheet
1. **Q: Why did you separate the Python AI service from Laravel?**
   - **A:** PHP/Laravel excels at authentication, RBAC, and relational transactions, whereas Python (`scikit-learn`, `pandas`, `joblib`) is the industry standard for ML inference. Separating them over HTTP (`port 5000`) keeps both services modular and independently scalable.
2. **Q: What happens if the Python ML service goes offline?**
   - **A:** `AIController.php` includes a graceful fallback baseline formula so the application never crashes and still provides baseline demand estimates.
3. **Q: Why doesn't Stock Movements allow editing quantities or deleting past rows?**
   - **A:** To preserve **audit trail integrity**. Every `StockTransaction` mutates `items.quantity` atomically; instead of rewriting history, users can safely edit the `reason/note` (`PATCH`) or record a new `Adjustment` transaction.
4. **Q: How does the Ask AI chatbot handle typos or different languages without external paid LLM APIs?**
   - **A:** It runs 100% locally in `AIController::ask()` using Unicode script auto-detection (Tamil/Sinhala/English), `levenshtein` fuzzy matching for typos, and live queries against SQLite + `forecastAll`.
5. **Q: How is role security enforced?**
   - **A:** Both in the React `AuthContext` (`isAdmin`) and on the backend in `routes/api.php` using `auth:sanctum` + custom `admin` middleware on all catalog write routes (`POST`/`PUT`/`DELETE`), `/users`, and `/activity-logs`.

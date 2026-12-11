# InvenTrack — Detailed Speaker Notes (9-Slide Deck)

> **Total Presentation Time:** ~10–12 minutes + Q&A  
> **Deck:** `InvenTrack_–_8-Slide_Submission.pdf` (9 Slides)  
> **How to Use This Doc:**  
> - Read the **What to Say** section naturally — short paragraphs and **bolded cues** make it easy to glance up at the audience.  
> - Use **`[POINT]`** and **`[PAUSE]`** markers to pace your delivery.  
> - If you prefer improvising, just glance at the **Quick Bullets** box on each slide.

---

## Slide 1 — Title Slide
**Title:** *InvenTrack: An AI-powered inventory platform with warehouse simulators and smart demand forecasting*  
**Time:** ~45 seconds  
**Slide Goal:** Introduce yourself, the project name, and the core idea in one clear hook.

### What to Say
> "Good [morning / afternoon] everyone. My name is **[Your Name]**, and today I am presenting my final project, **InvenTrack** — an AI-powered inventory management platform built with interactive warehouse simulators and smart demand forecasting.
>
> `[PAUSE]`
>
> Most small businesses still track stock using spreadsheets or basic ledgers that only tell them what happened *yesterday*. **InvenTrack** changes that by combining three things in one place: **real-time warehouse visibility**, **strict operational accountability**, and **machine learning demand forecasting**.
>
> `[POINT to the 5×5 color-coded grid on the right]`
>
> Even on this opening slide, you can see a preview of our live warehouse slot map — where green, amber, and red slots immediately tell staff which shelves are healthy and which ones need attention. Let's walk through how the system works."

### Quick Bullets
- **Name:** InvenTrack (AI-powered inventory + warehouse simulators)
- **Problem solved:** Replaces passive spreadsheets with predictive, visual, accountable control
- **Visual hook:** 5×5 grid = live shelf health at a glance

---

## Slide 2 — Introduction & Agenda (`InvenTrack · 02`)
**Time:** ~55 seconds  
**Slide Goal:** Give the big picture of the platform and preview the 6-part presentation structure.

### What to Say
> "To introduce the project: **InvenTrack** is a full-stack inventory management, warehouse visualization, and AI demand forecasting platform designed specifically for **retail SMEs** and **asset-tracking teams**. Its purpose is to turn a passive stock ledger into a predictive, visual, and accountable decision tool.
>
> `[POINT to the 4 KPI boxes on the left]`
>
> Before diving into the details, four quick numbers summarize the scale of what we built:
> - **3 tiers:** A decoupled Next.js frontend, a Laravel REST API, and a Python Flask ML service.
> - **9 tables:** A normalized relational database covering storage locations, products, borrowings, stock movements, and audit logs.
> - **3 languages:** A built-in AI assistant that understands **English, Tamil, and Sinhala**.
> - **3 ML models:** Evaluated side-by-side to pick the most accurate demand predictor.
>
> `[POINT to the right card — What we will discuss]`
>
> Today's presentation follows six steps: **Motivation**, **Objectives**, **Methodology** (both system design and AI simulators), **Evaluation**, **Recommendations**, and **Lessons Learned**."

### Transition
> *"Let's start with the motivation — why this project was needed in the first place."*

---

## Slide 3 — Motivation: *Why I chose this project* (`InvenTrack · 03`)
**Time:** ~65 seconds  
**Slide Goal:** Explain the three real-world pain points that led to InvenTrack.

### What to Say
> "When small retail stores, labs, or offices manage stock manually, they consistently run into three costly problems:
>
> `[POINT to Card 1 — Stockouts cost sales]`
>
> **First, stockouts cost sales.** Basic ledgers only record numbers after an item is sold or used. There is no early warning when a fast-moving product — like Wireless Mice or AA Batteries — is about to run out in a few days.
>
> `[POINT to Card 2 — Hidden dead stock]`
>
> **Second, hidden dead stock.** Slow-moving or obsolete items sit untouched in back shelves for months. Without rack-and-shelf visibility, that dead stock quietly ties up cash and physical warehouse space.
>
> `[POINT to Card 3 — Unaccountable loans]`
>
> **Third, unaccountable loans.** In many workplaces, staff borrow tools or equipment temporarily. Without a proper borrower name, due date, and overdue flag, items go missing and nobody knows who has them.
>
> `[POINT to bottom banner — Opportunity]`
>
> That revealed a clear **opportunity**: build a low-cost, locally deployable platform that predicts demand early, visualizes the physical warehouse, and enforces accountability on every single stock movement."

### Transition
> *"With those three problems clearly defined, here are the exact objectives we set out to achieve."*

---

## Slide 4 — Objectives: *What the project set out to achieve* (`InvenTrack · 04`)
**Time:** ~60 seconds  
**Slide Goal:** Connect each problem from Slide 3 to a concrete engineering objective.

### What to Say
> "We structured the project around four core objectives:
>
> 1. **Unify Control:** Enforce strict **Admin and Staff roles** so only authorized users can alter catalog structures, backed by an **append-only stock ledger** and automatic **activity logs** for full traceability.
> 2. **Visualize:** Turn raw database rows into clear visuals — a color-coded **warehouse slot map**, an animated **2D warehouse flow heat-map**, and a **supply-chain ripple simulator**.
> 3. **Predict:** Forecast 30-day demand using machine learning, measure model accuracy with **MAE, RMSE, and MAPE**, and group every product into **five clear risk classes**.
> 4. **Include:** Make the platform accessible to non-technical local staff through a **trilingual AI assistant** supporting English, Tamil, and Sinhala text, along with **English voice input and output**."

### Transition
> *"Next, let's look at how we engineered the system architecture to support all four of these goals."*

---

## Slide 5 — Methodology: System Design — *Three-tier architecture* (`InvenTrack · 05`)
**Time:** ~80 seconds  
**Slide Goal:** Explain how the Frontend, Backend, Database, and AI Microservice talk to each other safely.

### What to Say
> "InvenTrack uses a **decoupled three-tier architecture**, meaning each layer has one clear responsibility and can run or scale independently:
>
> `[POINT left to right across the architecture diagram]`
>
> - **Tier 1 — Frontend (Port 3000):** Built with **Next.js 16, React, TypeScript, and Tailwind CSS**. Every API call goes through Axios, which automatically attaches the user's Sanctum **Bearer token**.
> - **Tier 2 — Backend API (Port 8000):** Built with **Laravel (PHP 8.3)** and **Laravel Sanctum**. It handles authentication, role-based access control, business validation, and database persistence across **9 relational tables** — covering cupboards, storage shelves, items, categories, suppliers, borrowings, stock transactions, users, and activity logs.
> - **Tier 3 — AI Microservice (Port 5000):** A **Python Flask** service running a trained `scikit-learn` model (`demand_model.pkl`) to serve demand predictions and model benchmarks.
>
> `[POINT to the fallback arrow & bottom 3 cards]`
>
> Notice a key reliability decision here: **graceful fallback**. If the Flask AI service is ever offline or overloaded, Laravel automatically switches to a built-in **heuristic fallback** so users never see a broken forecast page.
>
> On the security and integrity side, **RBAC** is enforced in both the UI and backend middleware, **stock movements are append-only** — meaning mistakes are fixed with a new adjustment entry rather than deleting history — and **activity logs** record before-and-after JSON snapshots of every change."

### Quick Bullets (If asked about the database)
- **Production target:** MySQL (9 relational tables)
- **Local / Demo runtime:** Runs cleanly on SQLite via Laravel Eloquent ORM with zero schema changes — great for one-click academic demos.

### Transition
> *"Now that we've seen the architecture, let's look at the intelligence layer inside it — the AI forecasting and simulators."*

---

## Slide 6 — Methodology: Intelligence — *AI forecasting and simulators* (`InvenTrack · 06`)
**Time:** ~85 seconds  
**Slide Goal:** Walk through the ML prediction pipeline and show how the forecast table and ripple simulator work in practice.

### What to Say
> "This slide shows how InvenTrack turns historical stock movement into clear, proactive actions.
>
> `[POINT to the bottom pipeline]`
>
> Our prediction pipeline works in five steps: we take each item's **30-day sales velocity**, multiply it by a **seasonal multiplier** — such as `1.0x` for a Normal Day or `1.8x` during a Festive Rush — pass it into the **ML model**, calculate a **confidence score between 40% and 98%**, assign a **risk class**, and generate a one-click **Apply Reorder** action.
>
> `[POINT to the left screenshot — AI Forecast table]`
>
> On the left, you can see live results from our catalog:
> - **Wireless Mouse** has only **8 units** left, selling at **1.95 units per day**, giving us just **4.1 days** before stockout. The AI flags it as **Low Stock** with **80% High confidence** and recommends **+57 units**.
> - **Fairy Lights** has **8.9 days** left and recommends **+20 units**.
> - At the same time, **A4 Paper Ream** (`120 units`, `1,090.9 days` of supply) is flagged **Overstocked**, and **Old Cable** (`80 units`, zero recent sales) is flagged **Dead Stock**.
>
> `[POINT to the right screenshot — Ripple Simulator]`
>
> On the right is our **Supply Chain Ripple Simulator**. A manager can select any supplier and simulate a delay from **1 to 21 days**. Here, simulating a **7-day delay** on *Festive Wholesale Co* immediately traces the impact downstream across categories, SKUs, and physical warehouse shelves — before a real disruption happens."

### Transition
> *"So how accurate is the AI model, and how did the overall system perform in testing?"*

---

## Slide 7 — Evaluation — *AI model evaluation* (`InvenTrack · 07`)
**Time:** ~75 seconds  
**Slide Goal:** Present the ML benchmark numbers honestly, explain why MAPE looks high, and summarize live system results.

### What to Say
> "We benchmarked three regression algorithms on our Retail SME Demand dataset using three standard error metrics: **MAE** (average unit error), **RMSE** (penalizes larger errors), and **MAPE** (percentage error).
>
> `[POINT to the benchmark table screenshot]`
>
> - **Linear Regression** achieved the best overall fit with an **MAE of 68.66** and **RMSE of 87.66**, and was selected as our production model.
> - **Gradient Boosting** came second (**MAE 68.75**, **RMSE 87.84**), followed closely by **Random Forest** (**MAE 68.88**, **RMSE 88.84**).
>
> `[PAUSE — explain the nuance clearly]`
>
> Looking critically at these numbers, two things stand out. First, the gap between all three models is very narrow (`68.66` to `68.88`), which tells us the current dataset is relatively small. Second, the **MAPE of 248.53%** looks high at first glance — that happens because **low-volume and dead-stock items** have near-zero actual sales in the denominator, which mathematically inflates percentage error even when unit error is controlled.
>
> `[POINT to System Evaluation on the right]`
>
> On the **system side**, the live dashboard tracks **11 SKUs and 456 total units**, categorizes every SKU into five risk states with confidence scores and one-click reorders, and our 7-day supplier delay simulation successfully identifies **5 critical stockouts** ahead of time."

### Transition
> *"Based on these findings, here are our practical recommendations for the business and future development."*

---

## Slide 8 — Recommendations (`InvenTrack · 08`)
**Time:** ~60 seconds  
**Slide Goal:** Give a clear, prioritized action plan: Business first, Model second, Platform third.

### What to Say
> "We grouped our recommendations into three clear stages of priority:
>
> 1. **Immediate Business Actions:** Act on the current AI insights right away — reorder **Wireless Mouse** (`+57 units` at `80%` confidence), **pause purchasing** on overstocked items like **A4 Paper Ream** (`120 units`), run clearance or bundle promotions on dead stock like **Old Cable** (`80 units`), and test **Festive Rush** and **supplier-delay** scenarios before peak season.
> 2. **Model Improvement Next:** Retrain the ML model with a longer multi-month sales history, evaluate errors separately by product category and region, and set a concrete target to bring **MAPE down from 248.53%**.
> 3. **System Roadmap Last:** Move to cloud hosting with automated **MySQL backups**, add **barcode and QR scanning** for faster shelf check-in/out, and expand voice support beyond English to **Tamil and Sinhala**.
>
> `[POINT to the bottom line]`
>
> In one sentence: **act on reorders now, improve the model next, and extend the platform last.**"

### Transition
> *"To wrap up, I want to share the three biggest engineering lessons I took away from building InvenTrack."*

---

## Slide 9 — Lessons Learned — *What this project taught me* (`InvenTrack · 09`)
**Time:** ~50 seconds  
**Slide Goal:** End strongly with 3 memorable takeaways and open the floor for questions.

### What to Say
> "Building InvenTrack taught me three important lessons:
>
> - **First, simple models can win.** On a smaller SME dataset, **Linear Regression** slightly outperformed heavier ensemble methods like Gradient Boosting and Random Forest — proving that empirical benchmarking always beats guessing.
> - **Second, design for failure.** Building a **heuristic fallback** inside Laravel ensures that even if the Python AI microservice goes down, the user still gets reliable reorder guidance instead of a crashed page.
> - **Third, visuals make risk clear.** Color-coded slot maps and interactive simulators help non-technical warehouse staff spot stock risk long before it turns into a real stockout.
>
> `[PAUSE]`
>
> My key takeaway is simple: **prediction, visibility, and accountability** transform inventory from a passive ledger into a genuine decision-making tool.
>
> Thank you very much for your time. I would be happy to answer any questions."

---

## Viva / Lecturer Q&A Cheat Sheet

| Likely Question | Clear, Confident Answer |
| :--- | :--- |
| **Why did Linear Regression beat Random Forest and Gradient Boosting?** | On smaller tabular datasets with strong linear velocity/seasonal features, tree ensembles can overfit noise. Linear Regression generalized slightly better (`MAE 68.66` vs `68.88`). |
| **Why is MAPE 248.53% so high?** | MAPE divides error by actual demand (`|actual - predicted| / actual`). Low-volume or dead-stock items with near-zero actual sales inflate the percentage dramatically even when absolute error (`MAE`) is normal. |
| **Why can't users edit Stock Movement quantities?** | Audit integrity. Inventory and financial ledgers must be **append-only**. If someone enters a wrong count, they record an `Adjustment` transaction so the audit history is never silently rewritten. Users can still edit the text `Note` for clarity. |
| **What happens if the Python Flask AI server crashes?** | Laravel catches the connection/timeout error and automatically uses a deterministic velocity-based **heuristic fallback**, returning valid risk classes and reorder quantities with zero downtime. |
| **Your slide says MySQL — what database is running locally?** | The system is designed for **MySQL** in cloud/production, and runs locally on **SQLite** via Laravel's Eloquent ORM (`DB_CONNECTION=sqlite`) so anyone can launch and test it in one click without installing a separate DB server. |
| **How does the Trilingual AI Assistant work?** | The floating **Ask AI** widget accepts English, Tamil, and Sinhala text (auto-detecting script or using the language toggle), queries live database stats via `POST /api/ai/ask`, and supports **English voice input/output** using the browser's Web Speech API. |

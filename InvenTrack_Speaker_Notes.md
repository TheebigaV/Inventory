# InvenTrack — Speaker Notes (9-Slide Presentation)

> **Estimated Total Presentation Time:** ~8–10 minutes (approx. 45–75 seconds per slide) + Q&A  
> **Deck Reference:** `InvenTrack_–_8-Slide_Submission.pdf` (9 slides)

---

## Slide 1: Title Slide — *InvenTrack: An AI-powered inventory platform with warehouse simulators and smart demand forecasting*
**Target Time:** ~30 seconds

### Spoken Script
"Good [morning/afternoon] everyone. My name is [Your Name], and today I am presenting my final project, **InvenTrack** — an AI-powered inventory management platform built with interactive warehouse simulators and smart demand forecasting.

Traditional inventory systems only tell you what happened yesterday. InvenTrack goes a step further by combining real-time warehouse visibility, strict operational accountability, and machine learning forecasting in one unified platform. Let's walk through what we built and what we learned."

### Delivery Cue
- Briefly gesture toward the 5×5 color-coded grid on the right — mention that it previews the live warehouse slot map where green, amber, and red slots show stock health at a glance.

---

## Slide 2: Introduction & Agenda (`InvenTrack · 02`)
**Target Time:** ~45 seconds

### Spoken Script
"To introduce the project: **InvenTrack** is a full-stack inventory management, warehouse visualization, and AI demand forecasting platform designed for retail SMEs and asset-tracking teams. Its core goal is to turn a passive stock ledger into a predictive, visual, and accountable system.

At a high level, the platform is built across **3 tiers**, backed by **9 relational database tables**, supports **3 languages** in its AI assistant — English, Tamil, and Sinhala — and evaluates **3 machine learning models** for demand forecasting.

Over the next few minutes, I will cover six areas: first, the **motivation** behind the project; second, our **objectives**; third, the **methodology** covering both system architecture and AI simulators; fourth, our **model and system evaluation**; fifth, practical **recommendations**; and finally, the key **lessons learned**."

### Transition
"Let's start with why this problem matters."

---

## Slide 3: Motivation — *Why I chose this project* (`InvenTrack · 03`)
**Target Time:** ~50 seconds

### Spoken Script
"Small and medium retail businesses and lab or office stores commonly struggle with three everyday problems when they rely on spreadsheets or basic ledgers:

First, **stockouts cost sales**. Passive ledgers only record numbers after the fact — there is no early warning when a fast-moving item is about to run out.

Second, **hidden dead stock**. Slow-moving or obsolete items sit untouched on shelves, tying up cash and space without any visual rack or shelf visibility.

Third, **unaccountable loans**. When equipment or items are lent out to staff or third parties, there is often no owner, no due date, and no overdue flag — leading to lost assets.

This creates a clear opportunity: a low-cost, locally deployable platform that predicts demand, visualizes the physical warehouse, and enforces accountability on every movement."

### Transition
"With those gaps in mind, here is what InvenTrack set out to achieve."

---

## Slide 4: Objectives — *What the project set out to achieve* (`InvenTrack · 04`)
**Target Time:** ~50 seconds

### Spoken Script
"We defined four core objectives for InvenTrack:

1. **Unify control:** Enforce role-based access between Admin and Staff, backed by an append-only stock ledger and full activity audit logs so no stock change goes untracked.
2. **Visualize:** Give staff instant spatial awareness through a color-coded warehouse slot map, a 2D warehouse flow heat-map, and a supply-chain ripple simulator.
3. **Predict:** Forecast 30-day demand using machine learning, benchmarked with MAE, RMSE, and MAPE, and classify every SKU into five actionable risk levels.
4. **Include:** Make the system accessible through a trilingual AI assistant supporting English, Tamil, and Sinhala text, plus English voice input and output."

### Transition
"Next, let's look at how we designed the system architecture to meet these objectives."

---

## Slide 5: Methodology: System Design — *Three-tier architecture* (`InvenTrack · 05`)
**Target Time:** ~65 seconds

### Spoken Script
"InvenTrack follows a decoupled **three-tier architecture** so each layer can scale and run independently:

- **On the left, the Frontend** is built with Next.js 16, React, TypeScript, and Tailwind CSS on port 3000. Axios automatically injects Bearer tokens into every authenticated API request.
- **In the middle, the Backend API** runs on Laravel (PHP 8.3) with Sanctum authentication, role-based access control, and audit logging on port 8000, persisting data across **9 relational tables** covering the storage hierarchy, catalog, and audit trail.
- **On the right, the AI Service** is a Python Flask microservice on port 5000 serving a trained `scikit-learn` `demand_model.pkl` along with evaluation benchmarks. Crucially, if the Flask AI service is ever unreachable, the Laravel backend automatically switches to a **heuristic fallback** so forecasting never breaks for the user.

Two key integrity rules stand out: **Sanctum RBAC** enforces Admin vs. Staff permissions in both the UI and backend middleware, and the **stock ledger is append-only** — mistakes are corrected with an adjustment entry rather than editing history, while activity logs store before-and-after JSON snapshots."

### Presenter Note (For Q&A)
- *If a lecturer asks about the database:* The architecture targets **MySQL** for cloud/production deployment, while local development and single-click academic demos run seamlessly on **SQLite** via Laravel's Eloquent ORM with zero schema changes required.

### Transition
"Now let's move from system architecture to the intelligence layer."

---

## Slide 6: Methodology: Intelligence — *AI forecasting and simulators* (`InvenTrack · 06`)
**Target Time:** ~70 seconds

### Spoken Script
"On this slide, you can see how InvenTrack turns raw stock data into proactive decisions.

At the bottom is our forecasting pipeline: we take **30-day sales velocity** multiplied by a **seasonal factor** — for example, `1.0x` on a Normal Day or `1.8x` during a Festive Rush — feed it into the **ML model**, compute a **confidence score between 40% and 98%**, assign a **risk class**, and provide a one-click **Apply Reorder** button.

In the **left screenshot**, you can see this in action: items like *Wireless Mouse* (8 in stock, selling at `1.95/day`, `4.1` days left) and *Fairy Lights* (`8.9` days left) are flagged as **Low Stock** with exact reorder recommendations (`+57` and `+20` units). Meanwhile, *A4 Paper Ream* (`120` units, `1090.9` days left) is flagged **Overstocked**, and *Old Cable* (`80` units, zero movement) is flagged **Dead Stock**.

In the **right screenshot**, our **Supply Chain Ripple Simulator** lets managers test supplier delays from **1 to 21 days**. Here, simulating a **7-day delay** on *Festive Wholesale Co* immediately highlights which categories, SKUs, and warehouse shelves are exposed — before a real disruption hits."

### Transition
"Let's evaluate how well both the ML model and the overall system performed."

---

## Slide 7: Evaluation — *AI model evaluation* (`InvenTrack · 07`)
**Target Time:** ~65 seconds

### Spoken Script
"We benchmarked three regression models on our Retail SME Demand dataset using MAE, RMSE, and MAPE:

- **Linear Regression** achieved the best fit with an **MAE of 68.66** and **RMSE of 87.66**, slightly outperforming **Gradient Boosting** (MAE `68.75`, RMSE `87.84`) and **Random Forest** (MAE `68.88`, RMSE `88.84`).
- Notice two honest observations here: first, the error margins between all three models are very close (`68.66` to `68.88`), because the current dataset is relatively small. Second, the **MAPE of 248.53%** appears high — this is a well-known mathematical effect when low-volume or near-zero-demand items sit in the denominator of a percentage error metric.

On the **system evaluation** side, the dashboard tracks **11 SKUs and 456 total units** live, classifies every SKU into five risk states with confidence scores and one-click reorders, and our 7-day supplier delay simulation identifies **5 critical stockouts** in advance."

### Transition
"Based on these evaluation results, here are our recommendations."

---

## Slide 8: Recommendations (`InvenTrack · 08`)
**Target Time:** ~55 seconds

### Spoken Script
"Our recommendations fall into three clear priorities:

1. **Immediate Business Actions:** Act on the AI reorder alerts right now — for instance, restock *Wireless Mouse* (`+57 units` at `80%` confidence), **hold orders** on overstocked items like *A4 Paper Ream* (`120 units`), run clearance promotions on dead stock like *Old Cable* (`80 units`), and run the Festive Rush and supplier-delay simulators before peak seasons.
2. **Model Improvement Next:** Retrain the model on a longer multi-month sales history, evaluate error separately by category and region, and set a clear target to bring MAPE down from `248.53%`.
3. **System Roadmap Last:** Deploy to the cloud with automated MySQL backups, add barcode and QR scanning for faster stock-in/out, and expand voice support to Tamil and Sinhala.

In short: **act on reorders now, improve the model next, and extend the platform last.**"

### Transition
"Finally, I'd like to share the three biggest lessons this project taught me."

---

## Slide 9: Lessons Learned — *What this project taught me* (`InvenTrack · 09`)
**Target Time:** ~45 seconds

### Spoken Script
"Building InvenTrack reinforced three practical engineering lessons:

- **Simple models can win:** On a smaller SME dataset, Linear Regression outperformed heavier ensemble models like Gradient Boosting and Random Forest — proving that benchmarking beats assuming complexity is better.
- **Design for failure:** Adding a heuristic fallback in Laravel ensures that even if the Flask AI microservice goes down, users still receive reliable forecasts instead of an error screen.
- **Visuals make risk clear:** Color-coded slot maps and interactive simulators allow non-technical store staff to see stock risk long before it turns into a stockout.

My key takeaway is that combining **prediction, visibility, and accountability** transforms inventory management from a passive ledger into a real decision-making tool.

Thank you very much for listening. I am now happy to take any questions."

---

## Quick Viva / Q&A Cheat Sheet
- **Why Linear Regression over Random Forest?** On small/medium tabular datasets with linear seasonal velocity features, Linear Regression avoids overfitting and generalizes slightly better (`MAE 68.66` vs `68.88`).
- **Why is MAPE 248.53% so high?** Items with near-zero actual daily sales (like dead stock) inflate percentage error `( |actual - pred| / actual )` even when absolute unit error (MAE/RMSE) is reasonable.
- **Why is Stock Movement quantity non-editable?** Audit integrity — financial and inventory ledgers should be append-only; corrections are recorded as explicit `Adjustment` entries so the audit trail is never rewritten.
- **What happens if the Python AI server crashes?** Laravel catches the connection/timeout error and falls back to a deterministic velocity-based heuristic, returning valid risk classes and reorder quantities seamlessly.

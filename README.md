# Amla AI – Intelligent Food Spoilage Risk Prediction System

A full-stack B2B web application for food distributors, wholesalers, supermarkets, and cold-storage operators to monitor perishable inventory, predict food spoilage risk using Machine Learning, track environmental history, and prioritize dispatches.

> **Important Scientific Disclaimer:**  
> The initial ML models in this repository are trained on a **synthetic, rule-informed experimental dataset** (`ml-service/data/food_spoilage_dataset.csv`). Predictions are **experimental estimates** intended for operational decision support and software demonstration—they **do not guarantee food safety** or replace regulatory food-safety inspections (e.g., HACCP, FSSAI, FDA guidelines). See [ml-service/README.md](ml-service/README.md) for dataset generation details and instructions on replacing it with validated real-world sensor and lab data.

---

## Architecture Overview

```
┌────────────────────────┐       REST / JSON        ┌──────────────────────────┐
│   React + Vite UI      │ ◄──────────────────────► │  Node.js + Express API   │
│   (Port 5173)          │       JWT Auth           │  (Port 5000)             │
└────────────────────────┘                          └────────────┬─────────────┘
                                                                 │
                                           ┌─────────────────────┴─────────────────────┐
                                           ▼                                           ▼
                              ┌─────────────────────────┐                 ┌─────────────────────────┐
                              │   MongoDB + Mongoose    │                 │  Python FastAPI ML      │
                              │   (Port 27017)          │                 │  Scikit-learn + Joblib  │
                              └─────────────────────────┘                 │  (Port 8000)            │
                                                                          └─────────────────────────┘
```

- **Frontend (`frontend/`)**: React.js (Vite), JavaScript, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React.
- **Backend (`backend/`)**: Node.js, Express.js, Mongoose (MongoDB), JWT authentication, bcryptjs password hashing.
- **AI/ML Service (`ml-service/`)**: Python, FastAPI, Pandas, NumPy, Scikit-learn (`RandomForestClassifier` + `RandomForestRegressor`), Joblib.

---

## Quick Start Guide

### Prerequisites
- **Node.js** (v18+ recommended)
- **Python** (v3.10+ recommended)
- **MongoDB** (local `mongod` running on `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

### 1. Start the Python ML Service (`ml-service/`)
```bash
cd ml-service
pip install -r requirements.txt
python generate_data.py
python train_model.py
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```
The FastAPI docs will be available at `http://localhost:8000/docs`.

### 2. Start the Node.js Backend (`backend/`)
```bash
cd backend
npm install
# Copy .env.example to .env and adjust if needed
npm run seed    # Optional: populates sample users, batches, readings, and predictions
npm run dev
```
Backend runs on `http://localhost:5001`.

### 3. Start the React Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Default Seeded Accounts (after running `npm run seed`)
- **Admin**: `admin@amla.ai` / `Admin@123`
- **Inventory Manager**: `manager@amla.ai` / `Manager@123`

You can also register new accounts directly from the `/register` page.

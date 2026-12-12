# Amla AI – Python ML Service

This service runs the Scikit-learn Machine Learning pipeline for **Amla AI** and exposes a FastAPI REST interface called by the Node.js backend.

## Pipeline Steps
1. **`generate_data.py`**: Generates a 6,000-row food-category-aware dataset (`data/food_spoilage_dataset.csv`) using distinct cold-chain profiles (`category_profiles.py`) for all 7 perishable categories (`Fruits`, `Vegetables`, `Dairy Products`, `Meat`, `Seafood`, `Bakery Products`, `Other Perishable Foods`).
2. **`train_model.py`**:
   - Cleans data and splits 80/20 with stratification (`random_state=42`) before any preprocessing to avoid data leakage.
   - Uses `ColumnTransformer` + `OneHotEncoder` inside `sklearn.pipeline.Pipeline`.
   - Trains a `RandomForestClassifier` (risk level classification) and two `RandomForestRegressor` models (remaining shelf life in days + continuous spoilage risk percentage).
   - Evaluates Classification (Precision, Recall, F1-score, ROC-AUC) and Regression (MAE, RMSE, R²), saving metrics to `models/model_metrics.json`.
   - Serializes models with `joblib`.
3. **`app.py`**: Loads the `.joblib` models on startup and serves `/predict`, `/model-info`, and `/health`, including counterfactual baseline-replacement explainability (`contributingFactors`) and configurable risk thresholds.

## Experimental Data Disclaimer
The bundled dataset is **synthetic** so the application works end-to-end immediately. Predictions are **experimental estimates** and do **not** guarantee food safety. To deploy in production, replace `data/food_spoilage_dataset.csv` with validated historical sensor/inspection records using the same column schema and re-run `python train_model.py`.

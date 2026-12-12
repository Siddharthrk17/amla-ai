"""
Training Pipeline for Amla AI Food Spoilage Models.

Trains and evaluates:
1. RandomForestClassifier -> Predicts spoilage risk category (Low, Medium, High, Critical)
2. RandomForestRegressor  -> Predicts remaining shelf life in days
3. RandomForestRegressor  -> Predicts continuous spoilage risk percentage (0-100%)

All preprocessing is encapsulated inside Scikit-learn Pipelines and fitted
strictly on the training split to prevent data leakage.
"""

import json
import os
from datetime import datetime, timezone

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import (
    classification_report,
    f1_score,
    mean_absolute_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
    root_mean_squared_error,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

FEATURE_COLUMNS = [
    "category",
    "storage_temperature",
    "humidity",
    "transportation_duration",
    "storage_duration",
    "quantity",
    "initial_shelf_life",
]

CATEGORICAL_FEATURES = ["category"]
NUMERIC_FEATURES = [
    "storage_temperature",
    "humidity",
    "transportation_duration",
    "storage_duration",
    "quantity",
    "initial_shelf_life",
]

RISK_CLASSES = ["Low", "Medium", "High", "Critical"]


def build_preprocessor() -> ColumnTransformer:
    """Create a clean preprocessing step for categorical and numerical features."""
    return ColumnTransformer(
        transformers=[
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                CATEGORICAL_FEATURES,
            ),
            ("num", "passthrough", NUMERIC_FEATURES),
        ]
    )


def load_and_clean_data(csv_path: str) -> pd.DataFrame:
    """Load dataset and perform basic data cleaning."""
    if not os.path.exists(csv_path):
        raise FileNotFoundError(
            f"Dataset not found at {csv_path}. Run `python generate_data.py` first."
        )

    df = pd.read_csv(csv_path)
    required = FEATURE_COLUMNS + ["risk_level", "spoilage_risk", "remaining_shelf_life"]
    df = df.dropna(subset=required).copy()

    # Keep valid ranges
    df = df[df["quantity"] > 0]
    df = df[df["initial_shelf_life"] > 0]
    df = df[df["humidity"].between(0, 100)]
    df = df[df["risk_level"].isin(RISK_CLASSES)]
    return df


def extract_grouped_feature_importances(pipeline: Pipeline) -> dict[str, float]:
    """Aggregate one-hot category importances back to human-readable feature names."""
    preprocessor = pipeline.named_steps["preprocessor"]
    model = pipeline.named_steps["model"]
    feature_names = preprocessor.get_feature_names_out()
    importances = model.feature_importances_

    grouped = {
        "Food Category": 0.0,
        "Storage Temperature": 0.0,
        "Storage Humidity": 0.0,
        "Transportation Duration": 0.0,
        "Storage Duration": 0.0,
        "Batch Quantity": 0.0,
        "Initial Shelf Life": 0.0,
    }

    name_map = {
        "num__storage_temperature": "Storage Temperature",
        "num__humidity": "Storage Humidity",
        "num__transportation_duration": "Transportation Duration",
        "num__storage_duration": "Storage Duration",
        "num__quantity": "Batch Quantity",
        "num__initial_shelf_life": "Initial Shelf Life",
    }

    for fname, imp in zip(feature_names, importances):
        if fname.startswith("cat__category_"):
            grouped["Food Category"] += float(imp)
        elif fname in name_map:
            grouped[name_map[fname]] += float(imp)

    total = sum(grouped.values()) or 1.0
    return {k: round((v / total) * 100.0, 2) for k, v in grouped.items()}


def train_and_evaluate():
    data_path = os.path.join(BASE_DIR, "data", "food_spoilage_dataset.csv")
    df = load_and_clean_data(data_path)

    X = df[FEATURE_COLUMNS]
    y_class = df["risk_level"]
    y_shelf = df["remaining_shelf_life"]
    y_risk_score = df["spoilage_risk"]

    # Single reproducible stratified split (80% train / 20% test) to prevent leakage
    (
        X_train,
        X_test,
        y_class_train,
        y_class_test,
        y_shelf_train,
        y_shelf_test,
        y_score_train,
        y_score_test,
    ) = train_test_split(
        X,
        y_class,
        y_shelf,
        y_risk_score,
        test_size=0.2,
        random_state=42,
        stratify=y_class,
    )

    # 1. Spoilage Risk Classification Model
    clf_pipeline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "model",
                RandomForestClassifier(
                    n_estimators=180,
                    max_depth=18,
                    min_samples_leaf=2,
                    class_weight="balanced_subsample",
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    clf_pipeline.fit(X_train, y_class_train)

    y_class_pred = clf_pipeline.predict(X_test)
    y_class_proba = clf_pipeline.predict_proba(X_test)
    class_labels = list(clf_pipeline.named_steps["model"].classes_)

    precision = precision_score(y_class_test, y_class_pred, average="weighted", zero_division=0)
    recall = recall_score(y_class_test, y_class_pred, average="weighted", zero_division=0)
    f1 = f1_score(y_class_test, y_class_pred, average="weighted", zero_division=0)
    roc_auc = roc_auc_score(
        y_class_test,
        y_class_proba,
        multi_class="ovr",
        average="weighted",
        labels=class_labels,
    )

    # 2. Remaining Shelf Life Regression Model
    shelf_pipeline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=180,
                    max_depth=18,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    shelf_pipeline.fit(X_train, y_shelf_train)

    y_shelf_pred = shelf_pipeline.predict(X_test)
    shelf_mae = mean_absolute_error(y_shelf_test, y_shelf_pred)
    shelf_rmse = root_mean_squared_error(y_shelf_test, y_shelf_pred)
    shelf_r2 = r2_score(y_shelf_test, y_shelf_pred)

    # 3. Continuous Spoilage Risk Score Regression Model (0-100%)
    risk_score_pipeline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=180,
                    max_depth=18,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    risk_score_pipeline.fit(X_train, y_score_train)

    y_score_pred = risk_score_pipeline.predict(X_test)
    score_mae = mean_absolute_error(y_score_test, y_score_pred)
    score_rmse = root_mean_squared_error(y_score_test, y_score_pred)
    score_r2 = r2_score(y_score_test, y_score_pred)

    models_dir = os.path.join(BASE_DIR, "models")
    os.makedirs(models_dir, exist_ok=True)
    joblib.dump(clf_pipeline, os.path.join(models_dir, "risk_classifier.joblib"))
    joblib.dump(shelf_pipeline, os.path.join(models_dir, "shelf_life_regressor.joblib"))
    joblib.dump(risk_score_pipeline, os.path.join(models_dir, "risk_score_regressor.joblib"))

    metrics = {
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "path": data_path,
            "totalRows": int(len(df)),
            "trainRows": int(len(X_train)),
            "testRows": int(len(X_test)),
            "isSyntheticPrototype": True,
        },
        "classification": {
            "algorithm": "RandomForestClassifier",
            "precisionWeighted": round(float(precision), 4),
            "recallWeighted": round(float(recall), 4),
            "f1Weighted": round(float(f1), 4),
            "rocAucWeightedOvr": round(float(roc_auc), 4),
            "classes": class_labels,
        },
        "shelfLifeRegression": {
            "algorithm": "RandomForestRegressor",
            "maeDays": round(float(shelf_mae), 4),
            "rmseDays": round(float(shelf_rmse), 4),
            "r2Score": round(float(shelf_r2), 4),
        },
        "riskScoreRegression": {
            "algorithm": "RandomForestRegressor",
            "maePercent": round(float(score_mae), 4),
            "rmsePercent": round(float(score_rmse), 4),
            "r2Score": round(float(score_r2), 4),
        },
        "globalFeatureImportancesPct": extract_grouped_feature_importances(risk_score_pipeline),
    }

    metrics_path = os.path.join(models_dir, "model_metrics.json")
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print("=== Training Complete ===")
    print("Classification Report:")
    print(classification_report(y_class_test, y_class_pred, zero_division=0))
    print(f"ROC-AUC (Weighted OVR): {roc_auc:.4f}")
    print(f"Shelf Life Regressor -> MAE: {shelf_mae:.3f} days | RMSE: {shelf_rmse:.3f} days | R2: {shelf_r2:.4f}")
    print(f"Risk Score Regressor -> MAE: {score_mae:.3f}% | RMSE: {score_rmse:.3f}% | R2: {score_r2:.4f}")
    print(f"Models and metrics saved in ./models/")


if __name__ == "__main__":
    train_and_evaluate()

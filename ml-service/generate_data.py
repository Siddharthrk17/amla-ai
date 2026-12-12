"""
Synthetic Food Spoilage Dataset Generator for Amla AI (Experimental Prototype).

This script creates a food-category-aware synthetic dataset modeling how storage
temperature, relative humidity, transportation duration, storage duration, batch
quantity, and initial shelf life interact across 7 distinct perishable categories.

IMPORTANT:
- Synthetic data is used ONLY so the full-stack ML pipeline works out of the box.
- Predictions produced from this dataset are experimental estimates, NOT
  scientifically validated food-safety certifications.
- Replace `data/food_spoilage_dataset.csv` with real historical cold-chain logs
  and lab shelf-life measurements when available, then re-run `train_model.py`.
"""

import os
import sys
import numpy as np
import pandas as pd

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from category_profiles import CATEGORY_PROFILES, FOOD_CATEGORIES

SAMPLE_PRODUCTS = {
    "Fruits": ["Alphonso Mangoes", "Strawberries", "Bananas", "Shimla Apples", "Grapes"],
    "Vegetables": ["Baby Spinach", "Tomatoes", "Broccoli", "Bell Peppers", "Carrots"],
    "Dairy Products": ["Whole Milk", "Greek Yogurt", "Paneer", "Cheddar Cheese", "Fresh Cream"],
    "Meat": ["Chicken Breast", "Lamb Cuts", "Minced Beef", "Pork Chops"],
    "Seafood": ["Atlantic Salmon", "Tiger Prawns", "Rohu Fillet", "Mackerel"],
    "Bakery Products": ["Sourdough Bread", "Croissants", "Multigrain Loaf", "Cupcakes"],
    "Other Perishable Foods": ["Fresh Tofu", "Hummus", "Cold-Pressed Juice", "Prepared Salad"],
}


def compute_sample_targets(row: dict, rng: np.random.Generator) -> tuple[float, str, float]:
    """
    Simulate realistic non-linear spoilage behavior specific to each food category.
    Returns (spoilage_risk_pct, risk_level, remaining_shelf_life_days).
    """
    profile = CATEGORY_PROFILES[row["category"]]
    temp = row["storage_temperature"]
    humidity = row["humidity"]
    transport_hrs = row["transportation_duration"]
    storage_days = row["storage_duration"]
    initial_shelf_life = row["initial_shelf_life"]
    quantity = row["quantity"]

    # 1. Temperature deviation penalty (food-category-aware)
    if temp > profile["ideal_temp_max"]:
        temp_excess = temp - profile["ideal_temp_max"]
        # Q10-inspired exponential acceleration for warm storage abuse
        temp_penalty = profile["temp_sensitivity"] * (3.2 * temp_excess + 0.14 * (temp_excess ** 1.6))
    elif temp < profile["chilling_injury_temp"]:
        cold_excess = profile["chilling_injury_temp"] - temp
        temp_penalty = 0.85 * profile["temp_sensitivity"] * (2.2 * cold_excess)
    elif temp < profile["ideal_temp_min"]:
        # Mild cold deviation (e.g. bakery staling when refrigerated)
        mild_cold = profile["ideal_temp_min"] - temp
        factor = 1.6 if row["category"] == "Bakery Products" else 0.45
        temp_penalty = factor * mild_cold
    else:
        temp_penalty = 0.0

    # 2. Humidity deviation penalty
    if humidity > profile["ideal_humidity_max"]:
        hum_excess = humidity - profile["ideal_humidity_max"]
        humidity_penalty = profile["humidity_sensitivity"] * (1.25 * hum_excess)
    elif humidity < profile["ideal_humidity_min"]:
        hum_deficit = profile["ideal_humidity_min"] - humidity
        humidity_penalty = profile["humidity_sensitivity"] * (0.9 * hum_deficit)
    else:
        humidity_penalty = 0.0

    # 3. Age / duration consumption ratio
    age_ratio = storage_days / max(initial_shelf_life, 1.0)
    age_penalty = 48.0 * (age_ratio ** 1.25)

    # 4. Transportation stress (longer transit amplifies temperature abuse)
    transport_penalty = profile["transport_sensitivity"] * (0.45 * transport_hrs)
    if temp > profile["ideal_temp_max"] and transport_hrs > 8:
        transport_penalty += 0.15 * (temp - profile["ideal_temp_max"]) * (transport_hrs / 10.0)

    # 5. Large batch thermal inertia slight risk factor
    volume_penalty = min(6.0, np.log1p(quantity / 200.0) * 1.8)

    # Combine with realistic random measurement variance
    noise = rng.normal(0.0, 3.2)
    raw_risk = 5.0 + temp_penalty + humidity_penalty + age_penalty + transport_penalty + volume_penalty + noise
    spoilage_risk = float(np.clip(raw_risk, 1.0, 99.5))

    if spoilage_risk <= 30.0:
        risk_level = "Low"
    elif spoilage_risk <= 60.0:
        risk_level = "Medium"
    elif spoilage_risk <= 80.0:
        risk_level = "High"
    else:
        risk_level = "Critical"

    # Remaining shelf life decays faster under high temperature / humidity / transit stress
    acceleration_rate = 1.0 + (temp_penalty / 28.0) + (humidity_penalty / 45.0) + (transport_penalty / 40.0)
    effective_elapsed = storage_days * acceleration_rate + (transport_hrs / 24.0) * (0.6 + profile["transport_sensitivity"] * 0.4)
    remaining_raw = initial_shelf_life - effective_elapsed + rng.normal(0.0, 0.35)
    remaining_shelf_life = float(np.clip(round(remaining_raw, 2), 0.0, initial_shelf_life))

    return round(spoilage_risk, 2), risk_level, remaining_shelf_life


def generate_dataset(n_samples: int = 10000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    records = []

    for _ in range(n_samples):
        category = str(rng.choice(FOOD_CATEGORIES))
        profile = CATEGORY_PROFILES[category]
        product_name = str(rng.choice(SAMPLE_PRODUCTS[category]))

        initial_shelf_life = round(
            float(rng.uniform(profile["base_shelf_life_min"], profile["base_shelf_life_max"])),
            1,
        )

        # Sample across diverse regimes including single-factor abuse (e.g. warm temp on day 1)
        # so the Random Forest learns category-specific temperature/humidity curves cleanly.
        regime = rng.choice(
            ["ideal", "temp_abuse", "humidity_abuse", "aged_stock", "combined_abuse"],
            p=[0.30, 0.25, 0.15, 0.15, 0.15],
        )

        if regime == "ideal":
            temp = rng.uniform(profile["ideal_temp_min"], profile["ideal_temp_max"])
            humidity = rng.uniform(profile["ideal_humidity_min"], profile["ideal_humidity_max"])
            transport_hrs = rng.uniform(1.0, 12.0)
            storage_days = rng.uniform(0.2, initial_shelf_life * 0.5)
        elif regime == "temp_abuse":
            # Independent temperature abuse across both fresh and stored batches
            if rng.random() < 0.8:
                temp = rng.uniform(profile["ideal_temp_max"] + 2.0, profile["ideal_temp_max"] + 22.0)
            else:
                temp = rng.uniform(profile["ideal_temp_min"] - 8.0, profile["ideal_temp_min"] - 1.0)
            humidity = rng.uniform(profile["ideal_humidity_min"] - 5.0, profile["ideal_humidity_max"] + 5.0)
            transport_hrs = rng.uniform(1.0, 24.0)
            storage_days = rng.uniform(0.2, initial_shelf_life * 0.8)
        elif regime == "humidity_abuse":
            temp = rng.uniform(profile["ideal_temp_min"] - 1.0, profile["ideal_temp_max"] + 2.0)
            humidity = rng.uniform(28.0, 99.0)
            transport_hrs = rng.uniform(2.0, 20.0)
            storage_days = rng.uniform(0.3, initial_shelf_life * 0.7)
        elif regime == "aged_stock":
            temp = rng.uniform(profile["ideal_temp_min"], profile["ideal_temp_max"] + 2.0)
            humidity = rng.uniform(profile["ideal_humidity_min"], profile["ideal_humidity_max"])
            transport_hrs = rng.uniform(2.0, 18.0)
            storage_days = rng.uniform(initial_shelf_life * 0.55, initial_shelf_life * 1.15)
        else:
            temp = rng.uniform(profile["ideal_temp_min"] - 4.0, profile["ideal_temp_max"] + 20.0)
            humidity = rng.uniform(30.0, 99.0)
            transport_hrs = rng.uniform(8.0, 52.0)
            storage_days = rng.uniform(0.5, initial_shelf_life * 1.1)

        temp = round(float(np.clip(temp, -10.0, 38.0)), 1)
        humidity = round(float(np.clip(humidity, 25.0, 99.0)), 1)
        transport_hrs = round(float(transport_hrs), 1)
        storage_days = round(float(storage_days), 1)
        quantity = round(float(rng.uniform(25.0, 1500.0)), 1)

        row = {
            "category": category,
            "product_name": product_name,
            "storage_temperature": temp,
            "humidity": humidity,
            "transportation_duration": transport_hrs,
            "storage_duration": storage_days,
            "quantity": quantity,
            "initial_shelf_life": initial_shelf_life,
        }

        spoilage_risk, risk_level, remaining_shelf_life = compute_sample_targets(row, rng)
        row["spoilage_risk"] = spoilage_risk
        row["risk_level"] = risk_level
        row["remaining_shelf_life"] = remaining_shelf_life
        records.append(row)

    return pd.DataFrame(records)


def main():
    data_dir = os.path.join(BASE_DIR, "data")
    os.makedirs(data_dir, exist_ok=True)
    df = generate_dataset(n_samples=10000, seed=42)
    output_path = os.path.join(data_dir, "food_spoilage_dataset.csv")
    df.to_csv(output_path, index=False)
    print(f"Generated {len(df)} rows -> {output_path}")
    print("Risk level distribution:")
    print(df["risk_level"].value_counts())


if __name__ == "__main__":
    main()

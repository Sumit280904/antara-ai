import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib
import os

print("--- ANTARA PROPRIETARY ML TRAINING RUNTIME ---")
print("Initializing dataset generation...")

# 1. GENERATE SYNTHETIC TRAINING DATA
# Real-world scenario: We synthesize 500 logs spanning various states of distress
np.random.seed(42)
num_samples = 1500

# Features: Energy(1-10), Sleep Quality(1-10), Stress Level(1-10), Social Interaction(0-1)
energy = np.random.randint(1, 11, num_samples)
sleep = np.random.randint(1, 11, num_samples)
stress = np.random.randint(1, 11, num_samples)
social = np.random.randint(0, 2, num_samples)

# Proprietary Target Logic (What we want the model to learn to predict without rules)
# 0 = Stable, 1 = Monitor (Moderate Decline), 2 = Intervention Required
flags = []
for i in range(num_samples):
    risk_score = (stress[i] * 1.5) - (energy[i] * 1.2) - (sleep[i] * 0.8) + (social[i] * -2.0)
    if risk_score > 6:
        flags.append(2) # High Risk
    elif risk_score > 0:
        flags.append(1) # Monitor
    else:
        flags.append(0) # Stable

df = pd.DataFrame({
    'energy_level': energy,
    'sleep_quality': sleep,
    'stress_level': stress,
    'social_active': social,
    'target_flag': flags
})

print(f"Generated {num_samples} rows of heuristic training data.")

# 2. SPLIT & TRAIN CUSTOM MODEL
X = df[['energy_level', 'sleep_quality', 'stress_level', 'social_active']]
y = df['target_flag']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

print("Training Random Forest Classifier on Local Hardware...")
# Using 100 deep decision trees
classifier = RandomForestClassifier(n_estimators=100, max_depth=5, random_state=42)
classifier.fit(X_train, y_train)

# 3. EVALUATE PROPRIETARY MODEL
predictions = classifier.predict(X_test)
acc = accuracy_score(y_test, predictions)
print(f"\nModel Accuracy: {acc * 100:.2f}%")
print("\nClassification Report:")
print(classification_report(y_test, predictions, target_names=["Stable", "Monitor", "Intervention"]))

# 4. SAVE MODEL TO DISK
model_dir = "models"
if not os.path.exists(model_dir):
    os.makedirs(model_dir)

model_path = os.path.join(model_dir, "cognitive_classifier.pkl")
joblib.dump(classifier, model_path)
print(f"\n[SUCCESS] Custom proprietary model successfully compiled and saved to {model_path}.")

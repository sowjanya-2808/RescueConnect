import math
import threading
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import Ridge
from sklearn.multioutput import MultiOutputRegressor
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Training dataset: (emergency_type, severity, affected_people, description,
#                    priority_label, medical_kits, food_water_packs, rescue_personnel, shelter_beds)
TRAINING_DATA = [
    ("Building Collapse", "Critical", 45, "Multi-story apartment collapsed people trapped under debris urgent rescue", "Critical", 40, 60, 28, 45),
    ("Building Collapse", "High", 18, "Old warehouse roof collapsed workers injured trapped inside", "Critical", 20, 25, 16, 18),
    ("Building Collapse", "Medium", 6, "Partial wall collapse minor injuries area cordoned off", "High", 8, 10, 8, 6),
    ("Building Collapse", "Low", 2, "Unoccupied shed damaged after storm no one trapped", "Medium", 2, 4, 3, 2),
    ("Earthquake", "Critical", 120, "Major tremor collapsed bridge families stranded hospitals overwhelmed", "Critical", 85, 160, 45, 110),
    ("Earthquake", "High", 60, "Strong aftershock cracked buildings power outage residents evacuated", "High", 35, 80, 20, 60),
    ("Earthquake", "Medium", 25, "Moderate quake shook neighborhood cracked walls need inspection", "Medium", 10, 30, 8, 20),
    ("Earthquake", "Low", 5, "Minor tremor felt no structural damage reported precautionary check", "Low", 2, 5, 2, 0),
    ("Flood", "Critical", 150, "Flash flood submerged ground floors elderly stranded on rooftops water rising fast", "Critical", 45, 200, 35, 140),
    ("Flood", "High", 75, "River overflowed streets blocked drinking water contaminated families need boat rescue", "High", 25, 110, 18, 70),
    ("Flood", "Medium", 30, "Heavy waterlogging in low lying area drainage blocked vehicles stuck", "Medium", 8, 40, 8, 25),
    ("Flood", "Low", 8, "Knee deep water on main road minor traffic disruption", "Low", 2, 10, 3, 4),
    ("Fire", "Critical", 50, "Chemical factory fire spreading rapidly toxic smoke residents trapped", "Critical", 45, 50, 30, 40),
    ("Fire", "High", 22, "Apartment complex fire third floor smoke inhalation injuries", "Critical", 24, 30, 18, 22),
    ("Fire", "Medium", 10, "Shop fire contained mostly smoke damage few minor burns", "High", 10, 12, 10, 8),
    ("Fire", "Low", 3, "Dry grass fire near vacant lot smoke visible no structures threatened", "Low", 1, 3, 4, 0),
    ("Medical", "Critical", 12, "Multiple severe trauma casualties cardiac arrest urgent ambulance blood needed", "Critical", 25, 12, 10, 0),
    ("Medical", "High", 8, "Bus accident severe bleeding fractures urgent paramedics required", "Critical", 18, 10, 8, 0),
    ("Medical", "Medium", 4, "Heat stroke dehydration patients fainted need medical camp", "Medium", 8, 12, 4, 2),
    ("Medical", "Low", 2, "Minor cuts sprains requesting first aid kit checkup", "Low", 3, 4, 2, 0),
    ("Cyclone", "Critical", 200, "Severe cyclone landfall uprooted trees power lines down coastal homes destroyed", "Critical", 60, 260, 40, 180),
    ("Cyclone", "High", 90, "Strong gale winds roofs blown off families seeking emergency shelter", "High", 25, 120, 22, 90),
    ("Cyclone", "Medium", 35, "Heavy squalls fallen branches blocked roads temporary power loss", "Medium", 8, 45, 10, 30),
    ("Cyclone", "Low", 10, "Coastal wind advisory minor debris clearing needed", "Low", 2, 12, 4, 5),
    ("Landslide", "Critical", 40, "Massive hillside landslide buried houses people missing heavy mudflow", "Critical", 35, 60, 30, 40),
    ("Landslide", "High", 20, "Highway blocked by boulder mudslide commuters stranded", "High", 14, 30, 16, 18),
    ("Landslide", "Medium", 8, "Slope erosion near road edge warning barrier needed", "Medium", 4, 10, 6, 6),
    ("Landslide", "Low", 2, "Small rockfall on rural trail path partially blocked", "Low", 1, 2, 3, 0),
    ("Other", "Critical", 55, "Gas pipeline leak explosion risk immediate evacuation required", "Critical", 30, 70, 24, 55),
    ("Other", "High", 25, "Major power substation failure hospital backup generator low on fuel", "High", 15, 35, 12, 20),
    ("Other", "Medium", 12, "Fallen transformer blocking neighborhood lane sparks reported", "Medium", 4, 15, 6, 8),
    ("Other", "Low", 4, "Streetlight outage and minor tree branch blocking footpath", "Low", 0, 4, 2, 0),
    ("Flood", "Critical", 95, "Dam release flooding villages pregnant women and children stranded", "Critical", 40, 140, 28, 95),
    ("Medical", "High", 15, "Waterborne disease outbreak diarrhea fever cluster in relief camp", "High", 30, 40, 8, 10),
    ("Fire", "High", 30, "Market fire spreading to adjacent shops gas cylinders nearby", "Critical", 25, 35, 22, 25),
    ("Earthquake", "Critical", 80, "Hospital wing damaged patients evacuated outdoors urgent triage", "Critical", 70, 100, 32, 80),
    ("Other", "Medium", 15, "Drinking water pipeline burst supply disrupted for block", "Medium", 2, 30, 5, 0),
    ("Cyclone", "High", 65, "Storm surge inundated fishing colony boats damaged", "High", 20, 95, 18, 65),
    ("Landslide", "High", 16, "Monsoon mudslide cut off mountain village medical access lost", "High", 18, 30, 14, 16),
    ("Flood", "Medium", 20, "Basement parking flooded power cut off no casualties", "Medium", 4, 25, 6, 10),
]

PRIORITY_BASE_SCORE = {
    "Low": 22.0,
    "Medium": 48.0,
    "High": 74.0,
    "Critical": 93.0,
}

RECOMMENDED_CATEGORIES_BY_TYPE = {
    "Flood": ["Rescue Team", "Shelter", "Food Distribution", "Hospital"],
    "Fire": ["Rescue Team", "Hospital", "Shelter"],
    "Earthquake": ["Rescue Team", "Hospital", "Shelter", "Food Distribution"],
    "Medical": ["Hospital", "Blood Bank", "Rescue Team"],
    "Building Collapse": ["Rescue Team", "Hospital", "Blood Bank", "Shelter"],
    "Cyclone": ["Shelter", "Food Distribution", "Rescue Team", "Hospital"],
    "Landslide": ["Rescue Team", "Hospital", "Shelter"],
    "Other": ["Rescue Team", "Hospital", "Food Distribution"],
}


class EmergencyPriorityAnalyzer:
    """Scikit-learn based emergency priority classifier and resource-demand estimator."""

    def __init__(self):
        self._lock = threading.Lock()
        self._trained = False
        self._priority_pipeline = None
        self._demand_pipeline = None

    def _build_feature_matrix(self, rows):
        # Convert list of dicts/tuples into parallel numpy object arrays for ColumnTransformer
        return {
            "emergency_type": [r[0] for r in rows],
            "severity": [r[1] for r in rows],
            "affected_people": [float(r[2]) for r in rows],
            "description": [r[3] for r in rows],
        }

    def _to_structured_array(self, rows):
        import numpy as np

        # Use a 2D object array so ColumnTransformer can index columns by integer position
        arr = np.empty((len(rows), 4), dtype=object)
        for idx, r in enumerate(rows):
            arr[idx, 0] = r[0]
            arr[idx, 1] = r[1]
            arr[idx, 2] = float(r[2])
            arr[idx, 3] = r[3]
        return arr

    def train(self):
        with self._lock:
            if self._trained:
                return

            X = self._to_structured_array(TRAINING_DATA)
            y_priority = np.array([r[4] for r in TRAINING_DATA])
            y_demand = np.array([[r[5], r[6], r[7], r[8]] for r in TRAINING_DATA], dtype=float)

            preprocessor_cls = ColumnTransformer(
                transformers=[
                    ("cat", OneHotEncoder(handle_unknown="ignore"), [0, 1]),
                    ("num", StandardScaler(), [2]),
                    ("txt", TfidfVectorizer(ngram_range=(1, 2), max_features=250, stop_words="english"), 3),
                ]
            )
            preprocessor_reg = ColumnTransformer(
                transformers=[
                    ("cat", OneHotEncoder(handle_unknown="ignore"), [0, 1]),
                    ("num", StandardScaler(), [2]),
                    ("txt", TfidfVectorizer(ngram_range=(1, 2), max_features=250, stop_words="english"), 3),
                ]
            )

            self._priority_pipeline = Pipeline(
                [
                    ("prep", preprocessor_cls),
                    (
                        "clf",
                        RandomForestClassifier(
                            n_estimators=80,
                            max_depth=10,
                            random_state=42,
                        ),
                    ),
                ]
            )
            self._demand_pipeline = Pipeline(
                [
                    ("prep", preprocessor_reg),
                    ("reg", MultiOutputRegressor(Ridge(alpha=1.5))),
                ]
            )

            self._priority_pipeline.fit(X, y_priority)
            self._demand_pipeline.fit(X, y_demand)
            self._trained = True

    def analyze(self, emergency_type: str, severity: str, affected_people: int, description: str) -> dict:
        if not self._trained:
            self.train()

        safe_type = emergency_type or "Other"
        safe_severity = severity or "Medium"
        safe_people = max(1, int(affected_people or 1))
        safe_desc = (description or "").strip() or f"{safe_type} emergency reported"

        sample = self._to_structured_array([(safe_type, safe_severity, safe_people, safe_desc)])

        predicted_label = str(self._priority_pipeline.predict(sample)[0])
        proba = self._priority_pipeline.predict_proba(sample)[0]
        classes = list(self._priority_pipeline.classes_)

        weighted_score = sum(
            PRIORITY_BASE_SCORE.get(cls, 50.0) * float(p) for cls, p in zip(classes, proba)
        )
        # Small bounded adjustment for large affected population
        pop_boost = min(7.0, math.log1p(safe_people) * 1.4)
        priority_score = round(min(99.5, max(10.0, weighted_score + pop_boost)), 2)

        raw_demand = self._demand_pipeline.predict(sample)[0]
        # Blend regression output with scale-aware minimum bounds so huge incidents scale sensibly
        scale_factor = max(1.0, safe_people / 25.0) if safe_people > 30 else 1.0
        medical_kits = max(1 if safe_severity != "Low" else 0, int(round(max(0.0, raw_demand[0]) * (0.7 + 0.3 * scale_factor))))
        food_water_packs = max(safe_people if safe_people <= 200 else 200, int(round(max(0.0, raw_demand[1]))))
        rescue_personnel = max(2, int(round(max(1.0, raw_demand[2]))))
        shelter_beds = max(0, int(round(max(0.0, raw_demand[3]))))
        if safe_type == "Medical" and safe_severity in {"Low", "Medium"}:
            shelter_beds = 0

        reasons = [
            f"Reported severity: {safe_severity}",
            f"Incident category: {safe_type}",
            f"Estimated people affected: {safe_people}",
        ]
        urgent_keywords = [
            "trapped",
            "collapsed",
            "rising",
            "toxic",
            "bleeding",
            "cardiac",
            "stranded",
            "buried",
            "explosion",
            "urgent",
        ]
        matched_keywords = [kw for kw in urgent_keywords if kw in safe_desc.lower()]
        if matched_keywords:
            reasons.append(f"High-urgency text signals detected: {', '.join(matched_keywords[:4])}")

        return {
            "priority_label": predicted_label,
            "priority_score": priority_score,
            "class_probabilities": {
                str(cls): round(float(p), 3) for cls, p in zip(classes, proba)
            },
            "estimated_demand": {
                "medical_kits": medical_kits,
                "food_water_packs": food_water_packs,
                "rescue_personnel": rescue_personnel,
                "shelter_beds": shelter_beds,
            },
            "recommended_resources": RECOMMENDED_CATEGORIES_BY_TYPE.get(
                safe_type, ["Rescue Team", "Hospital"]
            ),
            "reasoning": reasons,
        }

    def analyze_batch_demand(self, reports: list[dict]) -> dict:
        totals = {
            "medical_kits": 0,
            "food_water_packs": 0,
            "rescue_personnel": 0,
            "shelter_beds": 0,
        }
        priority_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
        for r in reports:
            if r.get("status") in {"Resolved", "Dismissed"}:
                continue
            analysis = self.analyze(
                r.get("emergency_type", "Other"),
                r.get("severity", "Medium"),
                r.get("affected_people", 1),
                r.get("description", ""),
            )
            lbl = analysis["priority_label"]
            priority_counts[lbl] = priority_counts.get(lbl, 0) + 1
            for k in totals:
                totals[k] += analysis["estimated_demand"][k]
        return {
            "active_report_count": sum(priority_counts.values()),
            "priority_breakdown": priority_counts,
            "aggregate_estimated_demand": totals,
        }


analyzer = EmergencyPriorityAnalyzer()

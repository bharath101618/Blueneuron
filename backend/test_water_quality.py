
from app.ml.water_quality_analyzer import analyze_water_quality

measurements = {
    "ph": 8.0,
    "temperature": 30,
    "dissolved_oxygen": 6.5,
    "ammonia": 0.01,
    "nitrite": 0.2,
    "nitrate": 20,
    "salinity": 20,
    "alkalinity": 150,
    "hardness": 200
}

result = analyze_water_quality(measurements)

print("\nBLUE NEURON WATER QUALITY REPORT")
print("=" * 40)

print("Overall Status:", result["overall_status"])
print("Risk Level:", result["risk_level"])

for key, parameter in result["parameter_results"].items():
    print(
        parameter["name"],
        parameter["value"],
        parameter["unit"],
        parameter["status"]
    )

print("\nRecommendations:")

for recommendation in result["recommendations"]:
    print("-", recommendation["advice"])

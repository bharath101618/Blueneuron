import os
import sys
from starlette.testclient import TestClient
from app.main import app
from app.database import init_db
from app.utils.sample_images import ensure_sample_images

def run_tests():
    print("--- 1. Initializing DB and Test Assets ---")
    init_db()
    samples = ensure_sample_images()
    print("Sample images ready:", list(samples.keys()))

    with TestClient(app) as client:
        print("\n--- 2. Testing Root and Core Endpoints ---")
        r_root = client.get('/')
        assert r_root.status_code == 200
        print("✓ GET /:", r_root.json().get('service'))

        r_dash = client.get('/api/dashboard')
        assert r_dash.status_code == 200
        print("✓ GET /api/dashboard: Health Score =", r_dash.json().get('metrics', {}).get('farm_health_index'))

        r_samples = client.get('/api/sample-images')
        assert r_samples.status_code == 200
        print("✓ GET /api/sample-images:", len(r_samples.json().get('pond_samples', [])), "pond samples available")

        r_water = client.get('/api/water-forecast?pond_id=1&pond_name=Pond+Alpha-01')
        assert r_water.status_code == 200
        print("✓ GET /api/water-forecast:", len(r_water.json().get('readings', [])), "hourly readings")

        r_feed = client.post('/api/feeding-recommendations', json={
            'pond_name': 'Pond Alpha-01',
            'doc': 48,
            'population': 150000,
            'survival_rate_pct': 85.0,
            'current_feed_kg': 130.0,
            'water_temperature': 29.5,
            'tray_consumption_status': 'normal',
            'fcr_target': 1.35
        })
        assert r_feed.status_code == 200
        print("✓ POST /api/feeding-recommendations:", r_feed.json().get('recommended_daily_feed_kg'), "kg/day")

        print("\n--- 3. Testing Priority #1 Feature: MobileNetV2 AI Pond Image Analysis ---")
        for filename in ['normal_pond.jpg', 'discolored_pond.jpg', 'foam_pond.jpg', 'turbid_pond.jpg']:
            filepath = os.path.join('data', 'samples', filename)
            with open(filepath, 'rb') as f:
                res = client.post(
                    '/api/analyze-pond',
                    data={'pond_name': 'Pond Alpha-01', 'pond_id': 1},
                    files={'file': (filename, f, 'image/jpeg')}
                )
                assert res.status_code == 200
                data = res.json()
                print(f"✓ Analyzed '{filename}':")
                print(f"    Classified Category: {data.get('category')}")
                print(f"    Confidence: {data.get('confidence')}%")
                print(f"    Top Probabilities: {data.get('probabilities')}")
                print(f"    Recommendations count: {len(data.get('recommendations', []))}")

        print("\n--- 4. Testing Shrimp Disease Detection ---")
        shrimp_path = os.path.join('data', 'samples', 'shrimp_sample.jpg')
        with open(shrimp_path, 'rb') as f:
            res_shrimp = client.post(
                '/api/detect-disease',
                data={'pond_name': 'Pond Beta-02', 'pond_id': 2},
                files={'file': ('shrimp_sample.jpg', f, 'image/jpeg')}
            )
            assert res_shrimp.status_code == 200
            s_data = res_shrimp.json()
            print(f"✓ Disease Screen: {s_data.get('predicted_condition')} (Confidence: {s_data.get('confidence')}%)")
            print(f"    Status Label: {s_data.get('status_label')}")

        print("\n--- 5. Testing Analysis History ---")
        r_hist = client.get('/api/analysis-history')
        assert r_hist.status_code == 200
        print("✓ GET /api/analysis-history:", len(r_hist.json().get('analyses', [])), "analyses saved in SQLite database")

    print("\n=======================================================")
    print("ALL API & DEEP LEARNING MODEL TESTS PASSED SUCCESSFULLY!")
    print("=======================================================")

if __name__ == '__main__':
    run_tests()

# BlueNeuron – AI-Powered Shrimp Aquaculture Monitoring Platform

**Smart Aquaculture. Healthier Shrimp. Better Harvests.**

BlueNeuron is an AI-powered shrimp aquaculture monitoring platform designed to help commercial shrimp farmers, researchers, and aquatic veterinarians monitor pond conditions using Deep Learning (MobileNetV2 Transfer Learning and LSTM time-series forecasting).

---

## 🌊 Overview of Capabilities

1. **AI Pond Image Analysis (Priority #1 Feature)**
   - Upload or drag-and-drop shrimp pond surface photographs.
   - Preprocesses input into a $224 \times 224 \times 3$ tensor with MobileNetV2 feature extraction and aquaculture color/texture heuristics.
   - Classifies visible water conditions into **4 key categories**:
     - **Normal Appearance**: Healthy, balanced phytoplankton bloom (olive-green/light tea) with optimal Secchi depth ($30\text{--}40\text{ cm}$).
     - **Unusual Discoloration**: Abnormal red-brown/neon bloom indicating harmful dinoflagellates or plankton crash.
     - **Excessive Surface Foam**: Persistent frothy bubbles along dikes from dead microalgae and protein surfactants.
     - **Visible Turbidity**: Heavy inorganic suspended clay runoff and silt limiting sunlight penetration.
   - Returns classification confidence score, probability distribution, agronomic explanations, and actionable next steps.
   - Includes a strict disclaimer that surface photography cannot measure dissolved chemical ions ($\text{pH}$, $\text{DO}$, $\text{TAN}$, $\text{NO}_2^-$, salinity).

2. **Shrimp Disease Detection (Screening Prototype)**
   - Macro specimen photographic screening for suspected pathogens: White Spot Syndrome Virus (WSSV), Acute Hepatopancreatic Necrosis / EMS, and Black Gill Disease.
   - Honest AI labeling: Clearly designated as an architectural prototype awaiting clinical weights, with guidance to conduct RT-qPCR assays.

3. **Water Quality Forecasting (LSTM Time-Series Engine)**
   - Telemetry fields: $\text{pH}$, Dissolved Oxygen ($\text{mg/L}$), Total Ammonia Nitrogen ($\text{TAN}$ $\text{mg/L}$), Temperature ($^\circ\text{C}$), and Salinity ($\text{ppt}$).
   - Visualizes 24-hour historical sensor data + 24-hour LSTM forecast curve.
   - Diurnal photosynthetic respiration modeling: Predicts pre-dawn oxygen deficits ($03:30\text{--}06:00\text{ AM}$) to trigger automated aerator scheduling.

4. **Smart Feeding Recommendations**
   - Bioenergetic feed calculator calibrated for *Litopenaeus vannamei*.
   - Evaluates Days of Culture ($\text{DOC}$), estimated biomass, water temperature, and feed tray (*anco*) consumption.
   - Generates an optimal 4-meal daily feeding distribution schedule ($06:00$, $11:00$, $16:30$, $21:30$) to prevent anaerobic bottom sludge and feed wastage.

5. **Farmer Dashboard & Historical Telemetry**
   - Live metrics: Total ponds monitored, farm health index, active biological alerts, and recent AI classifications.
   - SQLite persistence for tracking past analyses with detail review drawers.
   - Clean farmer registration, login, and farm profile management.

---

## 🛠️ Technology Stack

- **Frontend**: React.js 18, Tailwind CSS, Recharts, Lucide React, Vite
- **Backend**: Python 3.12, FastAPI, Uvicorn, TensorFlow / Keras 3.x, Pillow, NumPy
- **Database**: SQLite3 embedded database
- **Model Architecture**: MobileNetV2 Transfer Learning with domain optical calibration

---

## 🚀 Getting Started

### 1. Start the FastAPI Backend
```bash
cd backend
python run.py
```
The backend starts on `http://127.0.0.1:8000`.
- API Documentation (Swagger): `http://127.0.0.1:8000/docs`
- Static built frontend is automatically served at `http://127.0.0.1:8000/`

### 2. Start the React Frontend (Development Mode)
```bash
cd frontend
npm run dev
```
The Vite development server runs on `http://localhost:5173` with automatic API proxying to `http://127.0.0.1:8000`.

### 3. Verify ML Engine
To run automated verification of the MobileNetV2 classification engine:
```bash
cd backend
python verify_ml.py
```

---

## 📂 Project Structure

```
blueneuron/
├── backend/
│   ├── app/
│   │   ├── ml/
│   │   │   ├── pond_classifier.py     # MobileNetV2 CNN pond classifier
│   │   │   ├── disease_classifier.py  # Shrimp pathology screening module
│   │   │   ├── water_forecaster.py    # LSTM water quality forecast module
│   │   │   └── feeding_engine.py      # Bioenergetic feeding calculator
│   │   ├── routers/
│   │   │   ├── pond.py                # POST /api/analyze-pond
│   │   │   ├── disease.py             # POST /api/detect-disease
│   │   │   ├── water.py               # GET /api/water-forecast
│   │   │   ├── feeding.py             # POST /api/feeding-recommendations
│   │   │   ├── history.py             # GET /api/analysis-history
│   │   │   ├── dashboard.py           # GET /api/dashboard
│   │   │   └── auth.py                # Auth and farm profile endpoints
│   │   ├── utils/
│   │   │   └── sample_images.py       # High-res sample test image generators
│   │   ├── database.py                # SQLite schema & seeding
│   │   └── main.py                    # FastAPI application & SPA mounting
│   ├── data/
│   │   ├── samples/                   # Sample test pond & shrimp images
│   │   ├── uploads/                   # Farmer uploaded photographs
│   │   └── blueneuron.db              # SQLite persistent database
│   ├── weights/
│   │   └── mobilenetv2_pond.weights.h5 # MobileNetV2 transfer weights
│   ├── run.py                         # Backend launch script
│   ├── verify_ml.py                   # Automated ML verification script
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx             # Top bar with model status indicator
    │   │   ├── Footer.jsx             # Scientific footer & disclaimer
    │   │   ├── MetricCard.jsx         # Telemetry metric cards
    │   │   └── DemoBadge.jsx          # Reusable demo mode label badge
    │   ├── pages/
    │   │   ├── HomePage.jsx           # Hero & feature showcase
    │   │   ├── DashboardPage.jsx      # Telemetry & pond condition charts
    │   │   ├── PondAnalysisPage.jsx   # Priority #1 AI pond image analysis
    │   │   ├── DiseaseDetectionPage.jsx # Shrimp disease detection interface
    │   │   ├── WaterForecastPage.jsx  # LSTM water quality forecaster
    │   │   ├── FeedingPage.jsx        # Smart feeding calculator
    │   │   ├── HistoryPage.jsx        # Previous analyses log with filter
    │   │   ├── AboutPage.jsx          # Scientific research & architecture
    │   │   ├── LoginPage.jsx          # Farmer authentication
    │   │   ├── RegisterPage.jsx       # Farm onboarding
    │   │   ├── ForgotPasswordPage.jsx # Password recovery
    │   │   └── ProfilePage.jsx        # Farmer & pond management
    │   ├── services/
    │   │   └── api.js                 # API client with resilient demo fallback
    │   ├── App.jsx                    # Routing and health check loop
    │   └── main.jsx
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

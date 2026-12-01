#  BlueNeuron – Smart Aquaculture Monitoring System

## About the Project

BlueNeuron is a web-based aquaculture monitoring system developed to help shrimp farmers monitor pond water quality and identify possible shrimp diseases.

The main idea behind this project is to use Machine Learning and Deep Learning to make shrimp farming smarter and easier. Instead of depending entirely on manual observation, farmers can enter water quality measurements and upload shrimp images to get AI-assisted analysis.

The project mainly focuses on two important areas: **pond water quality analysis and shrimp disease detection.**

## Features

###  1. Pond Water Quality Analysis
- Allows users to enter pond water quality measurements manually.
- Analyzes important parameters such as pH, dissolved oxygen, temperature, salinity, and water hardness.
- Uses Machine Learning to analyze water conditions.
- Identifies possible water quality risks.
- Provides suggestions based on the analysis results.

###  2. Shrimp Disease Detection
- Allows users to upload images of shrimp.
- Uses a Deep Learning model to analyze the uploaded images.
- Uses MobileNetV2 for image classification.
- Displays the predicted disease category along with its confidence score.
- Helps identify possible disease symptoms at an early stage.

###  3. User Authentication
- User registration and login.
- Secure password storage.
- JWT-based authentication.
- Personalized user access.

### 4. Dashboard
- View water quality analysis results.
- Access shrimp disease detection.
- View previous analysis records.
- Manage monitoring activities in one place.

## Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Tailwind CSS | UI styling |
| Python | Backend and ML development |
| FastAPI | Backend API |
| SQLite | Database |
| Scikit-learn | Machine Learning |
| TensorFlow / Keras | Deep Learning |
| MobileNetV2 | Shrimp image classification |
| JWT | User authentication |

## Project Structure

```text
BlueNeuron/
│
├── backend/
│   ├── app/
│   ├── models/
│   ├── routers/
│   ├── database/
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── locales/
│   └── package.json
│
└── README.md
```

## How to Run the Project

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd BlueNeuron
```

### 2. Run the Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows:**
```bash
venv\Scripts\activate
```

Install the required packages:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn main:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL provided by Vite in your browser.

## Project Goals

- Make shrimp pond monitoring easier.
- Help farmers understand water quality conditions.
- Support early identification of shrimp diseases.
- Use AI and ML to support better farming decisions.
- Make the platform accessible to farmers through regional languages.

## Future Improvements

- Improve the accuracy of the prediction models.
- Add support for more shrimp diseases.
- Integrate IoT sensors for real-time water monitoring.
- Add more regional languages.
- Improve the overall monitoring and reporting features.

## Disclaimer

BlueNeuron is developed as an AI-assisted monitoring platform. The results are intended to support farmers and should not replace professional aquaculture or veterinary advice.

---

**BlueNeuron – Bringing AI into Shrimp Farming.** 🦐💧
```

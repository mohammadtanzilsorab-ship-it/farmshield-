# 🌱 FarmShield AI — Intelligent Crop Health Monitoring & Decision Support System

**Predict. Protect. Preserve.**

FarmShield AI is an AI-powered agricultural assistance platform designed to help farmers identify potential crop diseases, understand crop health risks, and make more informed farming decisions through image-based disease detection, weather intelligence, and evidence-backed recommendations.

Built for **Quantum Quest 2.0**, FarmShield AI aims to make intelligent crop monitoring more accessible, practical, and understandable for farmers.

---

## 🚀 Project Overview

Crop diseases can significantly affect agricultural productivity and farmers' livelihoods. Early identification and timely access to reliable guidance can help reduce crop damage.

FarmShield AI brings together artificial intelligence, weather information, and agricultural knowledge in one platform.

Farmers can upload a crop image, receive an AI-generated analysis for supported disease classes, view relevant weather conditions, and access recommendations based on trusted agricultural sources.

> **Our goal:** Turn crop images and environmental information into understandable, actionable crop-health insights.

---

## ✨ Key Features

### 🔍 1. AI-Based Crop Disease Detection

- Upload or capture crop and leaf images.
- Analyze images using a deep-learning image classification model.
- Display the predicted disease class and model confidence score.
- Handle uncertain or unsupported images instead of forcing a prediction.
- Show supported crop and disease classes clearly.

### 🌦️ 2. Weather Intelligence

- Retrieve weather information using the Open-Meteo API.
- Display relevant environmental conditions.
- Provide weather context that may influence crop-health risks.
- Use weather information as supporting context, not as a disease diagnosis.

### 🧠 3. Smart Agricultural Recommendations

- Provide understandable crop-care guidance.
- Use verified agricultural knowledge and trusted sources.
- Present relevant recommendations based on the detected condition and available context.
- Encourage expert consultation when the analysis is uncertain.

### 🌾 4. Field Management

- Register and manage individual fields.
- Store crop details and planting information.
- Associate crop scans with specific fields.
- Maintain a history of previous crop-health analyses.

### 📊 5. Crop Health Dashboard

- View recent crop scans.
- Track field information and scan history.
- Review previous AI analysis results.
- Access weather context and recommendations.

### 🌐 6. Multilingual Interface

- English interface.
- Kannada language support planned for improved accessibility.

---

## 🏗️ System Architecture

FarmShield AI follows a modular monolithic architecture to keep development, integration, and deployment manageable.

```text
                 FARMER
                   |
                   v
          React + TypeScript UI
                   |
                   v
             FastAPI Backend
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
   AI Engine    Weather     Advisory
   (PyTorch)     Service     Engine
       |           |           |
       v           v           v
  Image Model  Open-Meteo  Trusted Agricultural
                            Knowledge Sources
       |           |           |
       +-----------+-----------+
                   |
                   v
             SQLite Database
                   |
                   v
         Crop Scans & Field History
```

---

## 🛠️ Technology Stack

| Component           | Technology                               |
| ------------------- | ---------------------------------------- |
| Frontend            | React.js, TypeScript, Vite               |
| Styling             | Tailwind CSS, shadcn/ui                  |
| Icons               | Lucide React                             |
| Backend             | Python, FastAPI                          |
| API Validation      | Pydantic                                 |
| Database            | SQLite, SQLAlchemy                       |
| Database Migrations | Alembic                                  |
| Machine Learning    | PyTorch, Torchvision                     |
| Image Processing    | OpenCV, Pillow                           |
| AI Model            | MobileNetV3 (planned model architecture) |
| Weather Data        | Open-Meteo API                           |
| Backend Testing     | Pytest                                   |
| Frontend Testing    | Vitest                                   |

---

## 📂 Project Structure

```text
FarmShield-AI/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── context/
│   │   ├── types/
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── ml/
│   │   ├── database/
│   │   └── main.py
│   ├── tests/
│   ├── requirements.txt
│   └── alembic/
│
├── ml/
│   ├── datasets/
│   ├── models/
│   ├── training/
│   └── evaluation/
│
├── docs/
│   ├── architecture.md
│   └── api-documentation.md
│
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

Follow these instructions to run the project locally.

### Prerequisites

Make sure you have installed:

- Python 3.10+
- Node.js 18+
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/FarmShield-AI.git
```

```bash
cd FarmShield-AI
```

Replace `YOUR-USERNAME` with your GitHub username.

### 2. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it:

**Windows:**

```bash
venv\Scripts\activate
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Set Up the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, typically:

```text
http://localhost:5173
```

> These instructions assume the project has been configured with the listed scripts, dependencies, and application entry points.

---

## 🔗 Planned API Endpoints

| Method | Endpoint                          | Purpose                               |
| ------ | --------------------------------- | ------------------------------------- |
| GET    | `/health`                         | Check backend health                  |
| POST   | `/api/v1/auth/register`           | Register a user                       |
| POST   | `/api/v1/auth/login`              | Authenticate a user                   |
| GET    | `/api/v1/fields`                  | Retrieve user fields                  |
| POST   | `/api/v1/fields`                  | Create a field                        |
| GET    | `/api/v1/fields/{field_id}`       | Retrieve field details                |
| POST   | `/api/v1/scans`                   | Submit a crop image for analysis      |
| GET    | `/api/v1/scans/{scan_id}`         | Retrieve scan results                 |
| GET    | `/api/v1/fields/{field_id}/scans` | View field scan history               |
| GET    | `/api/v1/weather`                 | Retrieve weather information          |
| GET    | `/api/v1/advisories`              | Retrieve agricultural recommendations |
| POST   | `/api/v1/feedback`                | Submit user feedback                  |

---

## 🤖 AI and Machine Learning

The planned disease detection pipeline uses image classification to identify supported crop-health conditions.

**Processing workflow:**

1. Farmer uploads a crop image.
2. Backend validates the image.
3. Image preprocessing prepares it for model inference.
4. The trained model analyzes the image.
5. The system evaluates prediction confidence and uncertainty.
6. Results are returned to the frontend.
7. Weather context and relevant agricultural recommendations are displayed.

**Important:** Model predictions are decision-support information, not a guaranteed diagnosis. Actual supported classes, model performance, and confidence calibration must be established through training and evaluation.

---

## 🔐 Security and Reliability

FarmShield AI is designed with the following safeguards:

- Image type and file-size validation.
- Secure password hashing.
- Environment-based configuration for secrets.
- Input validation on API requests.
- Access control for user-specific field and scan data.
- Safe image storage and file handling.
- Uncertainty handling for unreliable predictions.
- Source-based agricultural recommendations.

---

## 🗺️ Development Roadmap

- [ ] Build responsive frontend dashboard.
- [ ] Implement FastAPI backend.
- [ ] Integrate crop image upload and validation.
- [ ] Train and integrate the crop disease classification model.
- [ ] Implement prediction confidence and uncertainty handling.
- [ ] Integrate Open-Meteo weather information.
- [ ] Develop source-backed agricultural recommendations.
- [ ] Implement field management and scan history.
- [ ] Add Kannada language support.
- [ ] Test and validate the complete application.
- [ ] Prepare deployment and demonstration.

---

## 🌍 Impact

FarmShield AI aims to contribute to more accessible and informed agriculture by:

- Supporting earlier identification of potential crop diseases.
- Making crop-health information easier to understand.
- Helping farmers consider environmental conditions.
- Improving access to trusted agricultural guidance.
- Encouraging more informed crop-management decisions.

---

## 👥 Team

**Project:** FarmShield AI
**Event:** Quantum Quest 2.0
**Domain:** Artificial Intelligence / Agriculture / Machine Learning

**Team Members:**

- Add team member names here.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push the branch.
5. Open a Pull Request.

---

## 📜 License

This project is currently intended as an academic and hackathon project.

Add a suitable open-source license, such as the MIT License, after confirming the team's licensing preference.

---

## ⭐ Support

If you find FarmShield AI interesting, consider giving this repository a ⭐ on GitHub.

**FarmShield AI — Predict. Protect. Preserve.** 🌱

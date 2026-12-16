# RescueConnect – Smart Emergency Resource Finder and Offline Disaster Assistance Platform

RescueConnect is a full-stack emergency response and offline disaster assistance web application designed to help people find emergency resources, report emergencies, locate shelters, and coordinate volunteers during disasters.

## Live Demo

**Live Website:** https://rescue-connect-me4ftiyf2-project-d220.vercel.app/

**Backend API:** https://rescueconnect-feml.onrender.com

**GitHub Repository:** https://github.com/sowjanya-2808/RescueConnect

---

## Technologies Used

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Python, Flask, REST API
- **Database:** PostgreSQL (Supabase)
- **Machine Learning:** Scikit-learn, NumPy
- **Maps:** Leaflet, OpenStreetMap
- **Offline Support:** Service Workers, IndexedDB
- **Deployment:** Vercel, Render, Supabase

---

## Project Structure

```text
RESCUE_CONNECT1/
├── frontend/
│   ├── public/
│   │   ├── manifest.webmanifest
│   │   └── sw.js
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   └── db.py
│   ├── tests/
│   ├── .env.example
│   ├── requirements.txt
│   └── run.py
├── database/
│   └── schema_and_seed.sql
└── README.md
```

---

## Key Features

### 1. Emergency Resource Finder
- Find hospitals, shelters, blood banks, food distribution hubs, and rescue teams.
- Filter resources by category and availability.
- Search for emergency resources.

### 2. Offline Disaster Assistance
- Uses Service Workers to cache application resources.
- Uses IndexedDB to store emergency information locally.
- Provides offline emergency helplines and survival guides.
- Queues emergency reports while offline and synchronizes them when connectivity returns.

### 3. AI-Based Emergency Prioritization
- Uses RandomForestClassifier to classify incident urgency.
- Uses TF-IDF Vectorizer to process emergency descriptions.
- Uses Ridge Regression for resource demand estimation.
- Estimates medical kits, food and water packs, rescue personnel, and shelter beds.

### 4. Consent-First Blood Donor Finder
- Helps users find blood donors.
- Protects donor contact details.
- Shares contact information only when donor consent is enabled.

### 5. Shelter Management
- Displays shelter occupancy.
- Supports shelter capacity management.
- Helps users identify available shelters.

### 6. Volunteer Coordination
- Supports volunteer registration.
- Allows volunteers to view and manage rescue tasks.
- Supports task assignment and completion.

### 7. Interactive Emergency Map
- Uses Leaflet and OpenStreetMap.
- Displays emergency resources on an interactive map.
- Supports category filters and location search.

### 8. Security and Authentication
- PBKDF2 password hashing.
- JWT-based authentication.
- Role-based access control.
- Input validation.
- Prevention of public Admin registration.

---

## Database

RescueConnect uses **Supabase PostgreSQL** as its production database.

The main database tables include:

| Table | Purpose |
|---|---|
| users | User registration and account information |
| resources | Emergency resource details |
| shelters | Shelter information and capacity |
| emergency_reports | Emergency reports |
| blood_donors | Blood donor information |
| volunteers | Volunteer details |
| volunteer_tasks | Volunteer task assignments |

---

## Local Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/sowjanya-2808/RescueConnect.git
cd RescueConnect
```

### 2. Database Setup – Supabase

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Execute the PostgreSQL-compatible database schema.
4. Configure the PostgreSQL connection URL in the backend environment variables.

### 3. Backend Setup

Navigate to the backend directory:

```powershell
cd backend
```

Create a virtual environment:

```powershell
python -m venv .venv
```

Install dependencies:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Configure the environment variables using `.env.example`.

Set the required values, including:

- DATABASE_URL
- SECRET_KEY
- JWT_SECRET_KEY
- CORS_ORIGINS

Run the Flask backend:

```powershell
.\.venv\Scripts\python.exe run.py
```

Backend runs at:

`http://localhost:5000`

### 4. Frontend Setup

Open another terminal and navigate to the frontend directory:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm.cmd install
```

Start the development server:

```powershell
npm.cmd run dev
```

Frontend runs at:

`http://localhost:5173`

---

## Production Deployment

The application is deployed using the following services:

| Service | Purpose |
|---|---|
| Vercel | Frontend hosting |
| Render | Flask backend hosting |
| Supabase | PostgreSQL database hosting |

---

## Security Notes

- Never upload `.env` files or database credentials to GitHub.
- Store production secrets in Render environment variables.
- Keep database passwords and JWT secret keys private.
- Protect user and donor personal information.
- Admin access is restricted.

---

## Future Enhancements

- Real-time emergency notifications.
- Advanced disaster prediction and analytics.
- Integration with additional emergency response services.
- Improved offline emergency assistance.
- Expanded emergency resource coverage.

---

## Conclusion

RescueConnect aims to improve emergency preparedness and disaster response by combining AI-based emergency prioritization, resource discovery, volunteer coordination, interactive maps, and offline disaster assistance in a single platform.

The project focuses on making emergency information more

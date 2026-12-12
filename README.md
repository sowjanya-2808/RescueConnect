# RescueConnect – Smart Emergency Resource Finder and Offline Disaster Assistance Platform

RescueConnect is a full-stack emergency response and offline disaster assistance web application built with **React + Vite**, **Python + Flask**, **MySQL**, **Scikit-learn**, **Leaflet / OpenStreetMap**, **Service Workers**, and **IndexedDB**.

---

## Project Structure

```
RESCUE_CONNECT1/
├── frontend/
│   ├── public/
│   │   ├── manifest.webmanifest
│   │   └── sw.js
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── OfflineBanner.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── ResourceCard.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── pages/
│   │   │   ├── WelcomePage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ResourcesPage.jsx
│   │   │   ├── ReportEmergencyPage.jsx
│   │   │   ├── BloodDonorsPage.jsx
│   │   │   ├── SheltersPage.jsx
│   │   │   ├── VolunteersPage.jsx
│   │   │   ├── EmergencyMapPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   └── AdminDashboardPage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── authService.jsx
│   │   │   ├── offlineData.js
│   │   │   ├── offlineDb.js
│   │   │   ├── syncService.js
│   │   │   └── useOnlineStatus.js
│   │   ├── styles/
│   │   │   ├── global.css
│   │   │   ├── layout.css
│   │   │   ├── components.css
│   │   │   └── pages.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   ├── __init__.py
│   │   │   └── priority_model.py
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   ├── admin_routes.py
│   │   │   ├── ai_routes.py
│   │   │   ├── auth_routes.py
│   │   │   ├── donor_routes.py
│   │   │   ├── report_routes.py
│   │   │   ├── resource_routes.py
│   │   │   ├── shelter_routes.py
│   │   │   └── volunteer_routes.py
│   │   ├── utils/
│   │   │   ├── __init__.py
│   │   │   ├── auth_utils.py
│   │   │   └── validators.py
│   │   ├── __init__.py
│   │   ├── config.py
│   │   └── db.py
│   ├── tests/
│   │   └── test_api.py
│   ├── uploads/
│   ├── .env.example
│   ├── requirements.txt
│   └── run.py
├── database/
│   └── schema_and_seed.sql
└── README.md
```

---

## Key Features

1. **Emergency Resource Finder**: Filter hospitals, shelters, blood banks, food distribution hubs, and rescue teams by category, availability, and search query.
2. **Offline Disaster Assistance (Service Worker + IndexedDB)**:
   - Precaches the app shell and caches GET responses for offline reading.
   - Displays clear online/offline status indicators and cached snapshot timestamps.
   - Stores emergency helplines & survival guides locally in IndexedDB.
   - Queues offline emergency reports (including optional photo data) in IndexedDB and automatically synchronizes them when connectivity returns.
3. **Scikit-learn AI Prioritization & Resource Demand Analysis**:
   - Uses `RandomForestClassifier` + `TfidfVectorizer` + `MultiOutputRegressor(Ridge)` to score incident urgency (`0–100`) and estimate required medical kits, food/water packs, rescue personnel, and shelter beds.
4. **Consent-First Blood Donor Finder**: Masks donor phone numbers and emails unless `consent_to_share` is enabled.
5. **Shelter Management & Volunteer Coordination**: Live shelter occupancy bars, admin capacity updates, volunteer enrollment, and rescue task acceptance/completion.
6. **Interactive Emergency Map**: Powered by Leaflet & OpenStreetMap with color-coded markers, category filters, and location search.
7. **Security & Role-Based Authorization**: PBKDF2 password hashing, JWT authentication, input validation, and strict prevention of public Admin registration.

---

## Setup Instructions

### 1. MySQL Database Setup
1. Install and start **MySQL Server 8.x** (or MariaDB).
2. Import the schema and demonstration data:
   ```sql
   SOURCE C:/Users/baddu/OneDrive/Desktop/RESCUE_CONNECT1/database/schema_and_seed.sql;
   ```
   Or via terminal:
   ```bash
   mysql -u root -p < database/schema_and_seed.sql
   ```
3. Copy `backend/.env.example` to `backend/.env` and update `MYSQL_USER`, `MYSQL_PASSWORD`, and secret keys.

### 2. Backend Setup (Flask + Scikit-learn)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\python.exe run.py
```
The API server runs at `http://localhost:5000`.

### 3. Frontend Setup (React + Vite)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
For production build & preview (recommended for testing Service Worker caching):
```powershell
npm.cmd run build
npm.cmd run preview
```

---

## Demo Credentials (Seeded in `schema_and_seed.sql`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@rescueconnect.org` | `Admin@123` |
| **Citizen** | `user@rescueconnect.org` | `Citizen@123` |
| **Volunteer** | `volunteer@rescueconnect.org` | `Volunteer@123` |

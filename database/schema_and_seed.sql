-- RescueConnect MySQL Schema and Sample Demonstration Data
-- Database: rescueconnect_db

CREATE DATABASE IF NOT EXISTS rescueconnect_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rescueconnect_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS volunteer_tasks;
DROP TABLE IF EXISTS volunteers;
DROP TABLE IF EXISTS blood_donors;
DROP TABLE IF EXISTS emergency_reports;
DROP TABLE IF EXISTS shelters;
DROP TABLE IF EXISTS resources;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NULL,
    city VARCHAR(100) NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NULL,
    role ENUM('user', 'volunteer', 'admin') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Emergency Resources Table
CREATE TABLE resources (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category ENUM('Hospital', 'Shelter', 'Blood Bank', 'Food Distribution', 'Rescue Team') NOT NULL,
    location VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    contact_phone VARCHAR(40) NOT NULL,
    contact_email VARCHAR(150) NULL,
    availability_status ENUM('Available', 'Limited', 'Full', 'Unavailable') NOT NULL DEFAULT 'Available',
    available_units INT NOT NULL DEFAULT 0,
    description TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Emergency Reports Table
CREATE TABLE emergency_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    reporter_name VARCHAR(120) NULL,
    reporter_phone VARCHAR(30) NULL,
    emergency_type ENUM('Flood', 'Fire', 'Earthquake', 'Medical', 'Building Collapse', 'Cyclone', 'Landslide', 'Other') NOT NULL,
    location VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    description TEXT NOT NULL,
    severity ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'Medium',
    affected_people INT NOT NULL DEFAULT 1,
    photo_path LONGTEXT NULL,
    status ENUM('Pending', 'In Progress', 'Resolved', 'Dismissed') NOT NULL DEFAULT 'Pending',
    ai_priority_score DECIMAL(5, 2) NULL,
    ai_priority_label VARCHAR(30) NULL,
    ai_estimated_demand JSON NULL,
    admin_notes TEXT NULL,
    client_offline_id VARCHAR(100) NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. Blood Donors Table
CREATE TABLE blood_donors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    city VARCHAR(100) NOT NULL,
    location VARCHAR(255) NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(150) NULL,
    consent_to_share BOOLEAN NOT NULL DEFAULT FALSE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    last_donation_date DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_donors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. Shelters Table
CREATE TABLE shelters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    total_capacity INT NOT NULL,
    available_spaces INT NOT NULL,
    contact_phone VARCHAR(40) NOT NULL,
    facilities VARCHAR(255) NULL,
    status ENUM('Open', 'Near Full', 'Full', 'Closed') NOT NULL DEFAULT 'Open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. Volunteers Table
CREATE TABLE volunteers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    city VARCHAR(100) NOT NULL,
    skills VARCHAR(255) NOT NULL,
    availability_status ENUM('Available', 'On Mission', 'Unavailable') NOT NULL DEFAULT 'Available',
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_volunteers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Volunteer Tasks Table
CREATE TABLE volunteer_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    urgency ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'Medium',
    required_skills VARCHAR(255) NULL,
    status ENUM('Open', 'Assigned', 'In Progress', 'Completed') NOT NULL DEFAULT 'Open',
    assigned_volunteer_id INT NULL,
    related_report_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_tasks_volunteer FOREIGN KEY (assigned_volunteer_id) REFERENCES volunteers(id) ON DELETE SET NULL,
    CONSTRAINT fk_tasks_report FOREIGN KEY (related_report_id) REFERENCES emergency_reports(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ==========================================
-- Sample Demonstration Records
-- ==========================================
-- Demo Login Credentials:
-- Admin:     admin@rescueconnect.org     / Admin@123
-- Citizen:   user@rescueconnect.org      / Citizen@123
-- Volunteer: volunteer@rescueconnect.org / Volunteer@123
-- Donor:     priya.donor@rescueconnect.org / Donor@123

INSERT INTO users (id, full_name, email, password_hash, phone, city, blood_group, role) VALUES
(1, 'Aarav Sharma (Admin)', 'admin@rescueconnect.org', 'pbkdf2:sha256:1000000$FgxlQSfN9Q0SVgH9$e51652394190025fa408cb30ede911022ee58c861ddcab91fd1ef6ce03deb553', '+91-98000-10001', 'Bengaluru', 'O+', 'admin'),
(2, 'Neha Verma', 'user@rescueconnect.org', 'pbkdf2:sha256:1000000$08VuvoZW1T4vU0ph$c15d73879669cb11ed05d33b3b6019fa20ec878f8b1df33d7899597191a32bc2', '+91-98000-10002', 'Bengaluru', 'A+', 'user'),
(3, 'Rohan Nair', 'volunteer@rescueconnect.org', 'pbkdf2:sha256:1000000$gJw56p7rzjsZd3pA$2fba0b670943f005f860557bfe998cb15f04506c33e526a4cf936dd5f43f90a8', '+91-98000-10003', 'Bengaluru', 'B+', 'volunteer'),
(4, 'Priya Menon', 'priya.donor@rescueconnect.org', 'pbkdf2:sha256:1000000$dO1Gyb1lXgmzzmII$5a840984c21b933feba42e851b10e1ba87b1a1bbfa15333ed254655df8316fde', '+91-98000-10004', 'Mysuru', 'O-', 'user');

INSERT INTO resources (name, category, location, city, latitude, longitude, contact_phone, contact_email, availability_status, available_units, description) VALUES
('Victoria Trauma & General Hospital', 'Hospital', 'KR Market Road, Chamrajpet', 'Bengaluru', 12.9634000, 77.5742000, '+91-80-2670-1150', 'emergency@victoriahosp.org', 'Available', 42, '24/7 Level-1 trauma care, emergency ICU beds, and ambulance dispatch.'),
('St. Martha Relief Medical Center', 'Hospital', 'Nrupathunga Road, Sampangi Rama Nagar', 'Bengaluru', 12.9732000, 77.5871000, '+91-80-2227-5081', 'er@stmarthas.org', 'Limited', 9, 'Emergency triage, burn unit, and oxygen support available.'),
('City Red Cross Central Blood Bank', 'Blood Bank', 'Race Course Road, Madhava Nagar', 'Bengaluru', 12.9821000, 77.5828000, '+91-80-2226-8435', 'blood@redcrossblr.org', 'Available', 180, 'Stocked with O-, O+, A+, B+, and AB- packed red cells and platelets.'),
('Lions Emergency Blood & Plasma Bank', 'Blood Bank', 'Indiranagar 100 Feet Road', 'Bengaluru', 12.9784000, 77.6408000, '+91-80-2528-4411', 'plasma@lionsblood.org', 'Limited', 34, '24-hour cross-matching and emergency blood component dispatch.'),
('Kanteerava Indoor Stadium Relief Shelter', 'Shelter', 'Kasturba Road, Sampangi Rama Nagar', 'Bengaluru', 12.9698000, 77.5936000, '+91-80-2221-4090', 'shelter@bbmprelief.gov.in', 'Available', 145, 'Disaster shelter with cots, clean water, medical desk, and backup power.'),
('Akshaya Community Food Kitchen', 'Food Distribution', 'Jayanagar 4th Block Community Hall', 'Bengaluru', 12.9250000, 77.5938000, '+91-80-2663-9920', 'relief@akshayafood.org', 'Available', 650, 'Hot meals, infant formula, and bottled drinking water packets.'),
('Hebbal Highway Relief Ration Hub', 'Food Distribution', 'Bellary Road, Hebbal Flyover Junction', 'Bengaluru', 13.0358000, 77.5970000, '+91-80-2341-7700', 'hub@hebbalrelief.org', 'Available', 400, 'Dry ration kits, ORS packets, and clean water canisters.'),
('Rapid Water Rescue Unit Alpha', 'Rescue Team', 'Ulsoor Lake Boat House', 'Bengaluru', 12.9817000, 77.6192000, '+91-80-2551-9911', 'alpha@ndrfblr.org', 'Available', 18, 'Inflatable rescue boats, flood divers, and thermal drone search team.'),
('Metro Urban Search & Rescue Squad', 'Rescue Team', 'Yeshwanthpur Fire Station Complex', 'Bengaluru', 13.0225000, 77.5504000, '+91-80-2337-1101', 'usar@firecontrol.org', 'Limited', 6, 'Structural collapse extrication gear, hydraulic cutters, and K9 unit.');

INSERT INTO shelters (name, location, city, latitude, longitude, total_capacity, available_spaces, contact_phone, facilities, status) VALUES
('Kanteerava Indoor Stadium Shelter', 'Kasturba Road, Central Bengaluru', 'Bengaluru', 12.9698000, 77.5936000, 400, 145, '+91-80-2221-4090', 'Drinking Water, Medical First Aid, Backup Generator, Family Zones', 'Open'),
('Koramangala Indoor Complex', '80 Feet Road, Koramangala 3rd Block', 'Bengaluru', 12.9316000, 77.6245000, 250, 32, '+91-80-2553-2240', 'Food Kitchen, Sanitation, Charging Stations, Wheelchair Access', 'Near Full'),
('Whitefield Civic Relief Hall', 'ITPL Main Road, Whitefield', 'Bengaluru', 12.9698000, 77.7499000, 180, 110, '+91-80-2845-3310', 'Clean Water, Blankets, Pediatric Care Desk, Wi-Fi', 'Open'),
('Yelahanka Town School Camp', 'BB Road, Yelahanka Old Town', 'Bengaluru', 13.1007000, 77.5963000, 120, 0, '+91-80-2846-7120', 'Cots, Hot Meals, Security Desk', 'Full'),
('Mysuru Exhibition Grounds Camp', 'Indiranagar Main Road, Mysuru', 'Mysuru', 12.3025000, 76.6634000, 300, 215, '+91-821-244-8899', 'Medical Tent, Drinking Water, Solar Lighting, Pet Friendly Zone', 'Open');

INSERT INTO blood_donors (user_id, full_name, blood_group, city, location, phone, email, consent_to_share, is_available, last_donation_date) VALUES
(2, 'Neha Verma', 'A+', 'Bengaluru', 'Indiranagar', '+91-98000-10002', 'user@rescueconnect.org', TRUE, TRUE, '2026-07-14'),
(3, 'Rohan Nair', 'B+', 'Bengaluru', 'Koramangala', '+91-98000-10003', 'volunteer@rescueconnect.org', TRUE, TRUE, '2026-08-02'),
(4, 'Priya Menon', 'O-', 'Mysuru', 'Vijayanagar', '+91-98000-10004', 'priya.donor@rescueconnect.org', TRUE, TRUE, '2026-06-20'),
(NULL, 'Karthik Rao', 'O+', 'Bengaluru', 'Jayanagar', '+91-98450-33211', 'karthik.r@example.org', TRUE, TRUE, '2026-09-01'),
(NULL, 'Meera Kulkarni', 'AB-', 'Bengaluru', 'Malleshwaram', '+91-98450-88990', 'meera.k@example.org', FALSE, TRUE, '2026-05-18'),
(NULL, 'Sandeep Hegde', 'B-', 'Bengaluru', 'Whitefield', '+91-98450-44512', 'sandeep.h@example.org', TRUE, TRUE, '2026-08-19'),
(NULL, 'Ananya Das', 'A-', 'Bengaluru', 'HSR Layout', '+91-98450-77621', 'ananya.d@example.org', FALSE, TRUE, '2026-07-28');

INSERT INTO emergency_reports (id, user_id, reporter_name, reporter_phone, emergency_type, location, latitude, longitude, description, severity, affected_people, status, ai_priority_score, ai_priority_label, ai_estimated_demand, admin_notes) VALUES
(1, 2, 'Neha Verma', '+91-98000-10002', 'Flood', 'Bellandur Lake Downstream Colony, Bengaluru', 12.9374000, 77.6691000, 'Flash flood water rising rapidly in ground-floor apartments. Elderly residents stranded on rooftops and drinking water contaminated.', 'Critical', 42, 'In Progress', 94.80, 'Critical', '{"medical_kits": 28, "food_water_packs": 75, "rescue_personnel": 22, "shelter_beds": 45}', 'Rapid Water Rescue Unit Alpha dispatched to Bellandur sector.'),
(2, NULL, 'Suresh Kumar', '+91-99001-22334', 'Building Collapse', 'Shivajinagar Old Market Lane, Bengaluru', 12.9857000, 77.6057000, 'Partial collapse of an old three-story commercial structure after heavy rain. Four people suspected trapped under debris.', 'Critical', 14, 'Pending', 92.10, 'Critical', '{"medical_kits": 22, "food_water_packs": 24, "rescue_personnel": 18, "shelter_beds": 14}', NULL),
(3, 2, 'Neha Verma', '+91-98000-10002', 'Medical', 'Silk Board Junction Outer Ring Road', 12.9177000, 77.6238000, 'Multi-vehicle collision with two injured passengers experiencing severe bleeding, urgent ambulance and O- blood needed.', 'High', 5, 'Pending', 82.40, 'Critical', '{"medical_kits": 16, "food_water_packs": 8, "rescue_personnel": 8, "shelter_beds": 0}', NULL),
(4, NULL, 'Lakshmi Narayanan', '+91-97400-55110', 'Fire', 'Peenya Industrial Area Phase 2', 13.0285000, 77.5197000, 'Electrical short-circuit triggered warehouse fire; dense smoke affecting nearby workers.', 'High', 18, 'In Progress', 84.60, 'Critical', '{"medical_kits": 20, "food_water_packs": 25, "rescue_personnel": 16, "shelter_beds": 18}', 'Fire tenders on site; evacuating adjacent units.'),
(5, NULL, 'Deepak Joshi', '+91-96111-88442', 'Other', 'RT Nagar Main Road, Block 2', 13.0247000, 77.5948000, 'Fallen banyan tree snapped power lines and blocked ambulance access lane.', 'Medium', 10, 'Resolved', 49.50, 'Medium', '{"medical_kits": 4, "food_water_packs": 14, "rescue_personnel": 6, "shelter_beds": 4}', 'Power isolated and road cleared by civic crew.');

INSERT INTO volunteers (id, user_id, full_name, phone, city, skills, availability_status, verified) VALUES
(1, 3, 'Rohan Nair', '+91-98000-10003', 'Bengaluru', 'First Aid, Swift Water Rescue, Radio Comms', 'On Mission', TRUE);

INSERT INTO volunteer_tasks (title, description, location, city, urgency, required_skills, status, assigned_volunteer_id, related_report_id) VALUES
('Deliver Drinking Water & ORS to Bellandur Colony', 'Distribute 75 clean water packs and dry ration kits to families evacuated to Bellandur community hall.', 'Bellandur Lake Colony, Bengaluru', 'Bengaluru', 'Critical', 'Logistics, First Aid', 'In Progress', 1, 1),
('Assist Triage Registration at Kanteerava Shelter', 'Support incoming displaced families with bed assignment, medical screening notes, and food tokens.', 'Kasturba Road, Central Bengaluru', 'Bengaluru', 'High', 'Crowd Coordination, First Aid', 'Open', NULL, 1),
('Coordinate Blood Cross-Match Delivery to Victoria Hospital', 'Transport emergency O- and A+ donor leads and verify availability at City Red Cross Blood Bank.', 'KR Market Road, Bengaluru', 'Bengaluru', 'Critical', 'Medical Logistics, Driving', 'Open', NULL, 3),
('Clear Minor Debris & Guide Traffic Near Peenya Phase 2', 'Maintain safe perimeter 200m from warehouse fire zone and direct emergency vehicles.', 'Peenya Industrial Area, Bengaluru', 'Bengaluru', 'High', 'Crowd Management, Safety Gear', 'Open', NULL, 4);

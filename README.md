📚 Project DBMS

<div align="center">

Full-Stack Booking & Resource Management System

Built with React • Node.js • Express • PostgreSQL

A modern database-driven application demonstrating DBMS concepts, authentication, CRUD operations, relational database design, and full-stack development.

</div>

⸻

🚀 Overview

Project DBMS is a full-stack web application designed to manage bookings, resource availability, and user interactions through a centralized platform.

The project showcases practical implementation of:

* Database Design & Normalization
* Relational Database Management
* REST API Development
* Authentication & Authorization
* Full-Stack Application Architecture
* CRUD Operations

⸻

✨ Key Features

👤 User Features

* Secure Login System
* Search Available Resources
* Real-Time Availability Tracking
* Create New Bookings
* View Booking History
* Cancel Existing Bookings
* User-Friendly Dashboard

🛡️ Admin Features

* Administrative Dashboard
* Booking Management
* User Monitoring
* Resource Management
* Database Record Management
* System Oversight

🗄️ Database Features

* PostgreSQL Relational Database
* ER Diagram Design
* Foreign Key Relationships
* Data Integrity Constraints
* SQL-Based Operations
* Database Migrations
* Seed Data Generation

⸻

🏗️ System Architecture

<img width="234" height="215" alt="image" src="https://github.com/user-attachments/assets/b83f8c78-29be-4e89-9bb3-0774b9f084c3" />

⸻

🛠️ Tech Stack

Category	Technology
Frontend	React, Vite
Backend	Node.js, Express.js
Database	PostgreSQL
Authentication	Middleware-Based Auth
API	REST Architecture
Version Control	Git & GitHub
Package Manager	npm

⸻

📂 Project Structure


<img width="469" height="489" alt="image" src="https://github.com/user-attachments/assets/2fedcefe-5523-4874-8ae0-e95c17e1ba37" />


⸻

🗄️ Database Design

The application uses a normalized PostgreSQL schema designed according to DBMS principles.

Concepts Implemented

* Entity Relationship Modeling
* Normalization
* Primary Keys
* Foreign Keys
* Referential Integrity
* Constraints
* Transactions
* CRUD Operations

ER Diagram

database/er_diagram.png

Add the ER diagram screenshot here for better visualization.

⸻

⚙️ Installation & Setup

Clone Repository

git clone https://github.com/armandeep2905-spec/Project_DBMS.git
cd Project_DBMS

Create Database

CREATE DATABASE project_dbms;

Initialize Schema

psql -U postgres -d project_dbms -f database/init.sql

⸻

🔧 Backend Setup

cd backend
npm install

Create .env

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=project_dbms

Run Migrations

node migrate.js

Seed Database

node seed.js

Start Server

npm start

⸻

🎨 Frontend Setup

cd frontend
npm install
npm run dev

Application URL:

http://localhost:5173

⸻

🔌 API Endpoints

Method	Endpoint	Description
POST	/login	Authenticate User
GET	/availability	Fetch Availability
GET	/bookings	Retrieve Bookings
POST	/bookings	Create Booking
DELETE	/bookings/:id	Cancel Booking

⸻

📸 Screenshots

Login Page


<img width="1150" height="887" alt="image" src="https://github.com/user-attachments/assets/07b51879-3953-4fad-a256-8394475e109d" />


Search Page


<img width="759" height="646" alt="image" src="https://github.com/user-attachments/assets/d4c0a60a-7cc9-4925-9d07-aafe3f8f3443" />


Availability Grid


<img width="1143" height="668" alt="image" src="https://github.com/user-attachments/assets/2732d158-0597-463f-b3c9-1713e313152c" />


Booking Dashboard


<img width="1258" height="799" alt="image" src="https://github.com/user-attachments/assets/84c44cf6-fad9-469f-8354-1a5a1c628351" />


Admin Dashboard


<img width="1072" height="573" alt="image" src="https://github.com/user-attachments/assets/86adbb30-28f7-4830-b904-c12cd6a8a823" />


⸻

🔒 Security Features

* Authentication Middleware
* Route Protection
* Input Validation
* Error Handling
* Secure Database Queries

⸻

🎯 Learning Outcomes

This project demonstrates:

* Database Design
* SQL Query Development
* PostgreSQL Integration
* REST API Development
* Authentication & Authorization
* Full-Stack Development
* React Frontend Development
* Client-Server Architecture
* Git & GitHub Workflow

⸻

🔮 Future Enhancements

* JWT Authentication
* Role-Based Access Control
* Email Notifications
* Analytics Dashboard
* Docker Deployment
* Cloud Hosting
* Automated Testing
* Mobile Responsive Design

⸻

👨‍💻 Author

Armandeep Singh

GitHub: https://github.com/armandeep2905-spec

⸻

⭐ Support

If you found this project useful, consider giving it a star.

⸻

📄 License

This project is intended for educational and academic purposes.

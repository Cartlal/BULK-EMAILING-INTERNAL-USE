# KLE Tech Bulk Email Automation System

A professional full-stack web application for bulk email automation targeting KLE Technological University students. Built with Node.js, Express.js, and Nodemailer.

## 🌟 Features

- **SRN Processing**: Upload CSV/TXT/XLSX files or manually enter SRNs
- **Auto Email Generation**: Converts SRN to `srn@kletech.ac.in` format
- **Rich Text Editor**: Compose HTML emails with formatting toolbar
- **Template Variables**: Personalize emails with `{{srn}}`, `{{link}}`, `{{deadline}}`
- **Bulk Email Sending**: Send to all students with real-time progress tracking
- **HackerRank Integration**: Send common or unique test links
- **Email Scheduling**: Schedule emails for future delivery
- **Retry Failed Emails**: Retry mechanism for failed deliveries
- **Email Logs**: Complete sending history with statistics
- **Dark Mode**: Beautiful dark/light theme toggle
- **Responsive Design**: Works on all screen sizes
- **CSV Export**: Download student email lists

## 📋 Prerequisites

- [Node.js](https://nodejs.org/) v16 or higher
- npm (comes with Node.js)
- Gmail account with App Password (for SMTP)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd email
npm install
```

### 2. Configure Environment

Edit the `.env` file with your SMTP credentials:

```env
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
ADMIN_USER=admin
ADMIN_PASS=your-secure-password
```

### 3. Set Up Gmail App Password

1. Go to [Google Account Settings](https://myaccount.google.com/)
2. Navigate to **Security** → **2-Step Verification** (enable if not already)
3. Go to **App Passwords** (https://myaccount.google.com/apppasswords)
4. Select **Mail** and **Windows Computer**
5. Click **Generate**
6. Copy the 16-character password to `SMTP_PASS` in `.env`

### 4. Start the Server

```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

### 5. Open Dashboard

Visit [http://localhost:3000](http://localhost:3000)

- **Username**: `admin` (or as configured in `.env`)
- **Password**: `admin123` (or as configured in `.env`)

## 📁 Project Structure

```
email/
├── config/
│   └── smtp.js              # SMTP transporter configuration
├── controllers/
│   ├── authController.js     # Login/logout logic
│   ├── emailController.js    # Email sending, preview, retry
│   └── uploadController.js   # File upload & SRN processing
├── middleware/
│   └── auth.js               # Session-based auth middleware
├── public/
│   ├── css/
│   │   └── style.css         # Main stylesheet (dark/light theme)
│   └── js/
│       ├── app.js            # Core app logic, navigation, theming
│       ├── dashboard.js      # Logs and scheduled emails
│       ├── editor.js         # Rich text editor & email sending
│       └── upload.js         # File upload & student management
├── routes/
│   ├── authRoutes.js         # /api/auth/*
│   ├── emailRoutes.js        # /api/email/*
│   └── uploadRoutes.js       # /api/upload/*
├── services/
│   ├── emailService.js       # Nodemailer logic, queue, retry
│   ├── fileService.js        # CSV/TXT/XLSX parsing
│   └── srnService.js         # SRN validation & email generation
├── uploads/                  # Temp file uploads (gitignored)
├── logs/                     # Email send logs (gitignored)
├── utils/
│   ├── helpers.js            # Misc utilities
│   └── validators.js         # Input validation
├── views/
│   ├── dashboard.html        # Main dashboard SPA
│   └── login.html            # Admin login page
├── .env                      # Environment configuration
├── .env.example              # Environment template
├── .gitignore
├── package.json
├── sample_srns.csv           # Sample test data
├── server.js                 # Express entry point
└── README.md                 # This file
```

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Admin login |
| POST | `/api/auth/logout` | Admin logout |
| GET | `/api/auth/status` | Check auth status |

### Upload & SRN Processing
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload/file` | Upload CSV/TXT/XLSX file |
| POST | `/api/upload/manual` | Process manually entered SRNs |

### Email Operations
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/email/send` | Send bulk emails (SSE progress) |
| POST | `/api/email/preview` | Preview rendered email |
| POST | `/api/email/retry` | Retry failed emails |
| GET | `/api/email/logs` | Get sending logs |
| POST | `/api/email/schedule` | Schedule future send |
| GET | `/api/email/scheduled` | List scheduled emails |
| DELETE | `/api/email/schedule/:id` | Cancel scheduled email |
| GET | `/api/email/download-list` | Download email list as CSV |

## 🎨 SRN Format

| Component | Format | Example |
|-----------|--------|---------|
| Campus Code | 2 digits | `02` |
| Program | 2 letters | `FE` |
| Year | 2 digits | `25` |
| Branch | 2-4 letters | `BCS` |
| Roll Number | 3-4 digits | `044` |

**Full SRN**: `02FE25BCS044`
**Generated Email**: `02fe25bcs044@kletech.ac.in`

## 📧 Email Template Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `{{srn}}` | Student SRN | `02FE25BCS044` |
| `{{email}}` | Student email | `02fe25bcs044@kletech.ac.in` |
| `{{link}}` | HackerRank test link | `https://hackerrank.com/...` |
| `{{deadline}}` | Test deadline | `June 15, 2026, 11:59 PM` |

## ⚠️ Important Notes

- **Gmail SMTP Limits**: Regular Gmail accounts allow ~500 emails/day
- **Rate Limiting**: The system sends at max 10 emails/second to prevent blocking
- **App Password**: Regular Gmail password won't work; you need an App Password
- **File Size**: Maximum upload file size is 5MB

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| express | Web framework |
| nodemailer | Email sending |
| multer | File upload handling |
| csv-parser | CSV file parsing |
| xlsx | Excel file parsing |
| dotenv | Environment variables |
| cors | Cross-origin requests |
| express-session | Session management |
| node-cron | Email scheduling |
| uuid | Unique ID generation |
| nodemon | Development auto-restart |

## 📄 License

MIT License - Built for KLE Technological University

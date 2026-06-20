
# PharmaCare

A full-stack Pharmacy Management System with role-based dashboards, smart prescription handling, inventory management, billing, and server-side Gemini integration.

## Features

- Role-based interface for Admin, Staff, and Customer workflows
- Medicine inventory tracking with low-stock and expiry alerts
- Prescription upload and verification pipeline
- Dynamic order billing and invoice generation
- Gemini API integration for prescription extraction and analysis
- Express backend with seeded pharmacy data and local persistence

## Quick Start

### Prerequisites

- Node.js installed
- `npm` available in your shell

### Install dependencies

```bash
npm install
```

### Configure environment

Create a `.env` file in the project root 


### Run locally

```bash
npm run dev
```

Open the app in the browser at `http://localhost:3000`.

## Build and run production

```bash
npm run build
npm start
```

## Project structure

- `server.ts` — Express backend, API routes, and Gemini client initialization
- `src/` — React frontend code and role dashboards
- `data/` — Local database file seeded with pharmacy data
- `package.json` — Scripts and dependencies

## Notes

- If the seeded data file is missing, the app initializes a default pharmacy dataset automatically.
- The app is designed for local development and demo purposes.

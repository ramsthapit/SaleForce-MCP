# Salesforce MCP Frontend

A modern React frontend application for interacting with the Salesforce MCP Backend API.

## Features

- 🎨 Modern, responsive UI
- 🔍 SOQL Query execution
- 🧪 Apex test runner
- 📦 Metadata deployment and retrieval
- 👥 Org management
- 📊 Real-time results display

## Prerequisites

- Node.js 18+ installed
- Backend server running on `http://localhost:3000`
- Salesforce CLI authenticated with at least one org

## Installation

1. **Install dependencies:**
```bash
cd frontend
npm install
```

2. **Configure API base URL (optional):**
Create a `.env` file if you need to change the backend URL:
```bash
VITE_API_BASE=http://localhost:3000
```

## Usage

### Development Mode

Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

Build the production bundle:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Features Overview

### 1. Health Check
- Verify backend server is running
- Quick connection test

### 2. List Orgs
- View all authenticated Salesforce orgs
- See org details and status

### 3. SOQL Query
- Execute SOQL queries
- Support for Tooling API
- Custom org selection
- Formatted JSON results

### 4. Apex Tests
- Run Apex test classes
- Multiple test levels:
  - Run Specified Tests
  - Run Local Tests
  - Run All Tests in Org
- Code coverage and verbose output

### 5. Deploy Metadata
- Deploy code to Salesforce orgs
- Support for source directories and manifests
- Real-time deployment status

### 6. Retrieve Metadata
- Retrieve metadata from orgs
- Multiple retrieval methods
- Source directory, manifest, or metadata type

## Project Structure

```
frontend/
├── src/
│   ├── App.jsx          # Main application component
│   ├── App.css          # Application styles
│   ├── main.jsx         # React entry point
│   └── index.css        # Global styles
├── index.html           # HTML template
├── vite.config.js       # Vite configuration
├── package.json         # Dependencies
└── README.md           # This file
```

## Technology Stack

- **React 18** - UI library
- **Vite** - Build tool and dev server
- **Axios** - HTTP client
- **CSS3** - Styling (no framework dependencies)

## API Integration

The frontend communicates with the backend API at `http://localhost:3000` (configurable via `.env`).

### Example API Calls

```javascript
// Health check
GET /health

// List orgs
GET /api/orgs

// Run SOQL query
POST /api/query
Body: {
  query: "SELECT Id, Name FROM Account LIMIT 5",
  usernameOrAlias: "optional",
  useToolingApi: false
}

// Run Apex tests
POST /api/tests/run
Body: {
  testLevel: "RunSpecifiedTests",
  classNames: ["CustomerTest"],
  verbose: true,
  codeCoverage: true
}
```

## Development

### Hot Module Replacement (HMR)
Vite provides instant HMR - changes to your code will reflect immediately in the browser.

### Proxy Configuration
The Vite dev server is configured to proxy `/api` requests to the backend server, so you don't need to worry about CORS issues during development.

## Troubleshooting

### "Network Error" or "Connection Refused"
- Make sure the backend server is running on port 3000
- Check `http://localhost:3000/health` in your browser

### "CORS Error"
- The Vite proxy should handle this automatically
- If issues persist, check `vite.config.js` proxy settings

### "Cannot find module"
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then reinstall

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

ISC


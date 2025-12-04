# Salesforce MCP Backend Server

A simple Node.js backend server that hosts the Salesforce MCP (Model Context Protocol) server, providing REST API endpoints to interact with Salesforce orgs.

## Features

- 🚀 RESTful API for Salesforce operations
- 🤖 **LLM-powered chat interface** using Google Gemini (free tier)
- 🔍 SOQL query execution via Salesforce CLI
- 📦 Metadata deployment and retrieval
- 🧪 Apex test execution
- 👥 Org management
- 📊 Health check endpoint

**Note:** This backend uses Salesforce CLI (`sf` command) directly, not the MCP server. The MCP server is used by AI assistants, while this backend provides a REST API wrapper around Salesforce CLI commands.

## Prerequisites

- Node.js 18+ installed
- **Salesforce CLI installed** (`sf` command must be available)
- An authenticated Salesforce org (`sf org list` should show your orgs)

## Installation

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env and add your Google AI API key
# Get your free API key from: https://aistudio.google.com/app/apikey
```

**Required Environment Variables:**
- `GOOGLE_AI_API_KEY` - Your Google AI (Gemini) API key for LLM features
  - Get it free from: https://aistudio.google.com/app/apikey
  - The chat feature will fall back to pattern matching if not provided

3. **Ensure Salesforce CLI is authenticated:**
```bash
sf org login web
# Or use your existing authenticated org
```

## Usage

### Start the server:

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The server will start on `http://localhost:3000` (or the PORT specified in .env)

## API Endpoints

### Health Check
```
GET /health
```
Returns server status and timestamp.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-11-29T14:00:00.000Z"
}
```

### List All Orgs
```
GET /api/orgs
```
Lists all authenticated Salesforce orgs.

**Response:**
```json
{
  "result": {
    "orgs": [...]
  }
}
```

### Run SOQL Query
```
POST /api/query
Content-Type: application/json

{
  "query": "SELECT Id, Name FROM Account LIMIT 10",
  "usernameOrAlias": "your-org@example.com",
  "useToolingApi": false
}
```

**Response:**
```json
{
  "result": {
    "records": [...],
    "totalSize": 10
  }
}
```

### Deploy Metadata
```
POST /api/deploy
Content-Type: application/json

{
  "sourceDir": "force-app/main/default/classes",
  "manifest": "package.xml",
  "usernameOrAlias": "your-org@example.com"
}
```

**Response:**
```json
{
  "status": "Succeeded",
  "id": "deployment-id",
  "files": [...]
}
```

### Retrieve Metadata
```
POST /api/retrieve
Content-Type: application/json

{
  "sourceDir": "force-app/main/default/classes",
  "manifest": "package.xml",
  "metadata": "ApexClass",
  "usernameOrAlias": "your-org@example.com"
}
```

**Response:**
```json
{
  "status": "Succeeded",
  "files": [...]
}
```

### Run Apex Tests
```
POST /api/tests/run
Content-Type: application/json

{
  "testLevel": "RunSpecifiedTests",
  "classNames": ["CustomerTest", "CustomerServiceTest"],
  "usernameOrAlias": "your-org@example.com",
  "codeCoverage": true
}
```

**Test Levels:**
- `RunLocalTests` - Run all tests in org (except managed packages)
- `RunAllTestsInOrg` - Run all tests including managed packages
- `RunSpecifiedTests` - Run only specified test classes

**Response:**
```json
{
  "status": "Completed",
  "summary": {
    "total": 10,
    "passed": 9,
    "failed": 1
  },
  "results": [...]
}
```

### Chat Endpoint (LLM-Powered) 🤖
```
POST /api/chat
Content-Type: application/json

{
  "message": "Show me all accounts",
  "usernameOrAlias": "your-org@example.com"
}
```

**Features:**
- Uses Google Gemini (free tier) to understand natural language
- Automatically determines intent and extracts parameters
- Routes to appropriate Salesforce APIs
- Generates natural language responses

**Example Messages:**
- "List all my Salesforce orgs"
- "Query accounts and show me the first 10"
- "Run all Apex tests"
- "Deploy the classes folder"
- "Get me all contacts from Account"
- "Show me accounts with more than 100 employees"

**Response:**
```json
{
  "intent": "query",
  "message": "Query executed successfully. Found 10 record(s).",
  "result": {
    "totalSize": 10,
    "records": [...]
  },
  "confidence": "high"
}
```

**Available Intents:**
- `list_orgs` - List authenticated Salesforce orgs
- `query` - Execute SOQL queries
- `deploy` - Deploy metadata
- `retrieve` - Retrieve metadata
- `run_tests` - Run Apex tests
- `unknown` - Intent not recognized (fallback to pattern matching)

## Example Usage

### Using curl:

```bash
# Health check
curl http://localhost:3000/health

# List orgs
curl http://localhost:3000/api/orgs

# Run SOQL query
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "SELECT Id, Name FROM Account LIMIT 5"
  }'

# Chat with LLM
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Show me all accounts"
  }'

# Run Apex tests
curl -X POST http://localhost:3000/api/tests/run \
  -H "Content-Type: application/json" \
  -d '{
    "testLevel": "RunSpecifiedTests",
    "classNames": ["CustomerTest"]
  }'
```

### Using JavaScript/Node.js:

```javascript
// Chat with LLM
const response = await fetch('http://localhost:3000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message: 'Show me all accounts with more than 100 employees'
  })
});

const data = await response.json();
console.log(data.message); // Natural language response
console.log(data.result);   // Query results

// Run SOQL query
const queryResponse = await fetch('http://localhost:3000/api/query', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: 'SELECT Id, Name FROM Account LIMIT 10'
  })
});

const queryData = await queryResponse.json();
console.log(queryData);
```

### Using Python:

```python
import requests

# Chat with LLM
response = requests.post(
    'http://localhost:3000/api/chat',
    json={
        'message': 'List all my Salesforce orgs'
    }
)

data = response.json()
print(data['message'])  # Natural language response
print(data['result'])    # Operation results

# Run SOQL query
query_response = requests.post(
    'http://localhost:3000/api/query',
    json={
        'query': 'SELECT Id, Name FROM Account LIMIT 10'
    }
)

query_data = query_response.json()
print(query_data)
```

## Project Structure

```
backend/
├── server.js          # Main server file with API endpoints
├── llmService.js      # LLM service for intent understanding (Google Gemini)
├── salesforceService.js # Salesforce CLI integration
├── package.json       # Dependencies and scripts
├── .env.example      # Environment variables template
├── .gitignore        # Git ignore file
└── README.md         # This file
```

## Error Handling

All endpoints return appropriate HTTP status codes:
- `200` - Success
- `400` - Bad Request (missing required parameters)
- `500` - Internal Server Error (command failed)

Error responses include a message:
```json
{
  "error": "Error message here"
}
```

For chat endpoint errors:
```json
{
  "intent": "error",
  "message": "Error message here",
  "result": null
}
```

## Development

To run in development mode with auto-reload:

```bash
npm run dev
```

## Troubleshooting

### "No org found"
- Ensure Salesforce CLI is installed: `sf --version`
- Ensure you're authenticated: `sf org list`
- Run: `sf org login web`

### "GOOGLE_AI_API_KEY environment variable is not set"
- The chat feature will fall back to pattern matching
- To use LLM features, get a free API key from: https://aistudio.google.com/app/apikey
- Add it to your `.env` file as `GOOGLE_AI_API_KEY=your_key_here`

### Port already in use
- Change PORT in `.env` file
- Or kill the process using port 3000

### LLM not understanding requests
- Check that your API key is valid
- The system will automatically fall back to pattern matching if LLM fails
- Try rephrasing your request more clearly

## Security Notes

⚠️ **Important:**
- This is a development server, not production-ready
- Add authentication/authorization for production use
- Don't expose sensitive credentials
- Use HTTPS in production
- Implement rate limiting
- Keep your Google AI API key secure

## License

ISC


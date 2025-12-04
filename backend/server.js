import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import sf from './salesforceService.js';
import { chatWithAgent } from './llmService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/orgs', async (req, res) => {
  try {
    const orgs = await sf.listOrgs();
    res.json({ result: { orgs } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/query', async (req, res) => {
  try {
    const { query, usernameOrAlias, useToolingApi } = req.body;
    if (!query) return res.status(400).json({ error: 'Query required' });
    
    const result = await sf.query(query, usernameOrAlias, useToolingApi);
    res.json({ result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/deploy', async (req, res) => {
  try {
    const { sourceDir, manifest, usernameOrAlias, apexTests, testLevel } = req.body;
    const result = await sf.deploy(sourceDir, manifest, usernameOrAlias, {
      apexTests,
      testLevel
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/retrieve', async (req, res) => {
  try {
    const { sourceDir, manifest, metadata, usernameOrAlias } = req.body;
    const result = await sf.retrieve(sourceDir, manifest, metadata, usernameOrAlias);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tests/run', async (req, res) => {
  try {
    const { testLevel, classNames, usernameOrAlias, codeCoverage } = req.body;
    if (!testLevel) return res.status(400).json({ error: 'testLevel required' });
    
    const result = await sf.runTests(testLevel, classNames, usernameOrAlias, { codeCoverage });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message, usernameOrAlias, accountId } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    const agentResponse = await chatWithAgent(message, usernameOrAlias, sf, accountId);

    res.json({
      intent: agentResponse.intent,
      message: agentResponse.message,
      result: agentResponse.result,
      confidence: agentResponse.confidence || 'medium'
    });
  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ 
      intent: 'error', 
      message: error.message || 'An error occurred processing your request', 
      result: null 
    });
  }
});

app.post('/api/orgs/create-scratch', async (req, res) => {
  try {
    const result = await sf.createScratchOrg(req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/orgs/:usernameOrAlias', async (req, res) => {
  try {
    const { usernameOrAlias } = req.params;
    const result = await sf.deleteOrg(usernameOrAlias);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/orgs/open', async (req, res) => {
  try {
    const { usernameOrAlias, filePath } = req.body;
    const result = await sf.openOrg(usernameOrAlias, filePath);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/permission-sets/assign', async (req, res) => {
  try {
    const { permissionSetName, usernameOrAlias, onBehalfOf } = req.body;
    if (!permissionSetName) return res.status(400).json({ error: 'Permission set name required' });
    
    const result = await sf.assignPermissionSet(permissionSetName, usernameOrAlias, onBehalfOf);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/snapshots/create', async (req, res) => {
  try {
    const { name, sourceOrg, devHub, description } = req.body;
    if (!name || !sourceOrg || !devHub) {
      return res.status(400).json({ error: 'Name, sourceOrg, and devHub are required' });
    }
    
    const result = await sf.createOrgSnapshot(name, sourceOrg, devHub, description);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/operations/resume', async (req, res) => {
  try {
    const { jobId, usernameOrAlias, wait } = req.body;
    if (!jobId) return res.status(400).json({ error: 'Job ID required' });
    
    const result = await sf.resumeOperation(jobId, usernameOrAlias, wait);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/username', async (req, res) => {
  try {
    const { defaultTargetOrg, defaultDevHub } = req.query;
    const result = await sf.getUsername(
      defaultTargetOrg === 'true',
      defaultDevHub === 'true'
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});


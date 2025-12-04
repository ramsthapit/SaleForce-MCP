import { useState, useEffect, useCallback, useRef } from 'react'
import axios from 'axios'
import './App.css'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000'

function App() {
  const [activeTab, setActiveTab] = useState('health')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  const apiCall = async (endpoint, options = {}) => {
    setLoading(true)
    setError(null)
    setResults(null)

    try
    {
      const response = await axios({
        url: `${API_BASE}${endpoint}`,
        ...options
      })
      setResults(response.data)
    } catch (err)
    {
      setError(err.response?.data?.error || err.message || 'An error occurred')
    } finally
    {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Salesforce MCP</h1>
        <p>Interact with your Salesforce org through AI assistant</p>
      </header>

      <nav className="tabs">
        <button
          className={activeTab === 'chat' ? 'active' : ''}
          onClick={() => setActiveTab('chat')}
        >
          💬 Chat
        </button>
        <button
          className={activeTab === 'health' ? 'active' : ''}
          onClick={() => setActiveTab('health')}
        >
          Health
        </button>
        <button
          className={activeTab === 'orgs' ? 'active' : ''}
          onClick={() => setActiveTab('orgs')}
        >
          Orgs
        </button>
        <button
          className={activeTab === 'query' ? 'active' : ''}
          onClick={() => setActiveTab('query')}
        >
          SOQL Query
        </button>
        <button
          className={activeTab === 'tests' ? 'active' : ''}
          onClick={() => setActiveTab('tests')}
        >
          Apex Tests
        </button>
        <button
          className={activeTab === 'deploy' ? 'active' : ''}
          onClick={() => setActiveTab('deploy')}
        >
          Deploy
        </button>
        <button
          className={activeTab === 'retrieve' ? 'active' : ''}
          onClick={() => setActiveTab('retrieve')}
        >
          Retrieve
        </button>
        <button
          className={activeTab === 'scratch-org' ? 'active' : ''}
          onClick={() => setActiveTab('scratch-org')}
        >
          Create Scratch Org
        </button>
        <button
          className={activeTab === 'org-management' ? 'active' : ''}
          onClick={() => setActiveTab('org-management')}
        >
          Org Management
        </button>
        <button
          className={activeTab === 'permission-sets' ? 'active' : ''}
          onClick={() => setActiveTab('permission-sets')}
        >
          Permission Sets
        </button>
        <button
          className={activeTab === 'snapshots' ? 'active' : ''}
          onClick={() => setActiveTab('snapshots')}
        >
          Snapshots
        </button>
      </nav>

      <main className="content">
        {activeTab === 'chat' && (
          <ChatInterface apiCall={apiCall} />
        )}
        {activeTab === 'health' && (
          <HealthCheck apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'orgs' && (
          <OrgsList apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'query' && (
          <SOQLQuery apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'tests' && (
          <ApexTests apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'deploy' && (
          <DeployMetadata apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'retrieve' && (
          <RetrieveMetadata apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'scratch-org' && (
          <CreateScratchOrg apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'org-management' && (
          <OrgManagement apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'permission-sets' && (
          <PermissionSets apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
        {activeTab === 'snapshots' && (
          <Snapshots apiCall={apiCall} loading={loading} results={results} error={error} />
        )}
      </main>
    </div>
  )
}

function HealthCheck({ apiCall, loading, results, error }) {
  return (
    <div className="section">
      <h2>Health Check</h2>
      <p>Check if the backend server is running</p>
      <button onClick={() => apiCall('/health')} disabled={loading}>
        {loading ? 'Checking...' : 'Check Health'}
      </button>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function OrgsList({ apiCall, loading, results, error }) {
  return (
    <div className="section">
      <h2>List All Orgs</h2>
      <p>Get all authenticated Salesforce orgs</p>
      <button onClick={() => apiCall('/api/orgs')} disabled={loading}>
        {loading ? 'Loading...' : 'List Orgs'}
      </button>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function SOQLQuery({ apiCall, loading, results, error }) {
  const [query, setQuery] = useState('SELECT Id, Name FROM Account LIMIT 5')
  const [username, setUsername] = useState('')
  const [useToolingApi, setUseToolingApi] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    apiCall('/api/query', {
      method: 'POST',
      data: {
        query,
        usernameOrAlias: username || undefined,
        useToolingApi
      }
    })
  }

  return (
    <div className="section">
      <h2>SOQL Query</h2>
      <p>Execute a SOQL query against your Salesforce org</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>SOQL Query:</label>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rows="4"
            required
          />
        </div>
        <div className="form-group">
          <label>Username/Alias (optional):</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Leave empty for default org"
          />
        </div>
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={useToolingApi}
              onChange={(e) => setUseToolingApi(e.target.checked)}
            />
            Use Tooling API
          </label>
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Running Query...' : 'Run Query'}
        </button>
      </form>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function ApexTests({ apiCall, loading, results, error }) {
  const [testLevel, setTestLevel] = useState('RunSpecifiedTests')
  const [classNames, setClassNames] = useState('CustomerTest')
  const [username, setUsername] = useState('')
  const [codeCoverage, setCodeCoverage] = useState(true)

  const handleSubmit = (e) => {
    e.preventDefault()
    apiCall('/api/tests/run', {
      method: 'POST',
      data: {
        testLevel,
        classNames: classNames ? classNames.split(',').map(c => c.trim()) : undefined,
        usernameOrAlias: username || undefined,
        codeCoverage
      }
    })
  }

  return (
    <div className="section">
      <h2>Run Apex Tests</h2>
      <p>Execute Apex test classes</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Test Level:</label>
          <select value={testLevel} onChange={(e) => setTestLevel(e.target.value)}>
            <option value="RunSpecifiedTests">Run Specified Tests</option>
            <option value="RunLocalTests">Run Local Tests</option>
            <option value="RunAllTestsInOrg">Run All Tests in Org</option>
          </select>
        </div>
        <div className="form-group">
          <label>Test Class Names (comma-separated):</label>
          <input
            type="text"
            value={classNames}
            onChange={(e) => setClassNames(e.target.value)}
            placeholder="CustomerTest, CustomerServiceTest"
            required={testLevel === 'RunSpecifiedTests'}
          />
        </div>
        <div className="form-group">
          <label>Username/Alias (optional):</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Leave empty for default org"
          />
        </div>
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={codeCoverage}
              onChange={(e) => setCodeCoverage(e.target.checked)}
            />
            Code Coverage
          </label>
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Running Tests...' : 'Run Tests'}
        </button>
      </form>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function DeployMetadata({ apiCall, loading, results, error }) {
  const [sourceDir, setSourceDir] = useState('force-app/main/default/classes')
  const [manifest, setManifest] = useState('')
  const [username, setUsername] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!sourceDir && !manifest)
    {
      alert('Please provide either source directory or manifest')
      return
    }
    apiCall('/api/deploy', {
      method: 'POST',
      data: {
        sourceDir: sourceDir || undefined,
        manifest: manifest || undefined,
        usernameOrAlias: username || undefined
      }
    })
  }

  return (
    <div className="section">
      <h2>Deploy Metadata</h2>
      <p>Deploy metadata to your Salesforce org</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Source Directory:</label>
          <input
            type="text"
            value={sourceDir}
            onChange={(e) => setSourceDir(e.target.value)}
            placeholder="force-app/main/default/classes"
          />
        </div>
        <div className="form-group">
          <label>Manifest (package.xml):</label>
          <input
            type="text"
            value={manifest}
            onChange={(e) => setManifest(e.target.value)}
            placeholder="manifest/package.xml"
          />
        </div>
        <div className="form-group">
          <label>Username/Alias (optional):</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Leave empty for default org"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Deploying...' : 'Deploy'}
        </button>
      </form>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function RetrieveMetadata({ apiCall, loading, results, error }) {
  const [sourceDir, setSourceDir] = useState('force-app/main/default/classes')
  const [manifest, setManifest] = useState('')
  const [metadata, setMetadata] = useState('')
  const [username, setUsername] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!sourceDir && !manifest && !metadata)
    {
      alert('Please provide source directory, manifest, or metadata')
      return
    }
    apiCall('/api/retrieve', {
      method: 'POST',
      data: {
        sourceDir: sourceDir || undefined,
        manifest: manifest || undefined,
        metadata: metadata || undefined,
        usernameOrAlias: username || undefined
      }
    })
  }

  return (
    <div className="section">
      <h2>Retrieve Metadata</h2>
      <p>Retrieve metadata from your Salesforce org</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Source Directory:</label>
          <input
            type="text"
            value={sourceDir}
            onChange={(e) => setSourceDir(e.target.value)}
            placeholder="force-app/main/default/classes"
          />
        </div>
        <div className="form-group">
          <label>Manifest (package.xml):</label>
          <input
            type="text"
            value={manifest}
            onChange={(e) => setManifest(e.target.value)}
            placeholder="manifest/package.xml"
          />
        </div>
        <div className="form-group">
          <label>Metadata (comma-separated):</label>
          <input
            type="text"
            value={metadata}
            onChange={(e) => setMetadata(e.target.value)}
            placeholder="ApexClass:Customer,ApexClass:CustomerService"
          />
        </div>
        <div className="form-group">
          <label>Username/Alias (optional):</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Leave empty for default org"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Retrieving...' : 'Retrieve'}
        </button>
      </form>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function ResultDisplay({ data }) {
  return (
    <div className="result">
      <h3>Result:</h3>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  )
}

function ErrorDisplay({ error }) {
  return (
    <div className="error">
      <h3>Error:</h3>
      <p>{error}</p>
    </div>
  )
}

function ChatInterface({ apiCall }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I\'m your Salesforce assistant. I can help you with:\n\n• Query data: "Show me accounts", "List leads", "Get opportunities"\n• Account insights: Select an account from sidebar for detailed analysis\n• Lead follow-up: "Show me leads" (detects quiet leads) or "Generate email for [Name]"\n• Deploy & test: "Deploy my classes", "Run tests", "Retrieve metadata"\n• Org management: "List orgs", "Create scratch org", "Open org"\n\nWhat would you like to do?',
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [orgs, setOrgs] = useState([])
  const [selectedOrg, setSelectedOrg] = useState('')
  const [loadingOrgs, setLoadingOrgs] = useState(false)
  const [accounts, setAccounts] = useState([])
  const [selectedAccount, setSelectedAccount] = useState(null)
  const [loadingAccounts, setLoadingAccounts] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const lastAccountMessageRef = useRef(null)

  const fetchOrgs = async () => {
    setLoadingOrgs(true)
    try
    {
      const response = await axios.get(`${API_BASE}/api/orgs`)
      const orgsList = response.data?.result?.orgs || []
      setOrgs(orgsList)

      // Auto-select default org if available
      const defaultOrg = orgsList.find(org => org.isDefaultUsername)
      if (defaultOrg)
      {
        setSelectedOrg(defaultOrg.username || defaultOrg.alias || '')
      } else if (orgsList.length > 0)
      {
        setSelectedOrg(orgsList[0].username || orgsList[0].alias || '')
      }
    } catch (error)
    {
      console.error('Error fetching orgs:', error)
    } finally
    {
      setLoadingOrgs(false)
    }
  }

  const fetchAccounts = useCallback(async () => {
    if (!selectedOrg)
    {
      // Try to use default org or first org
      const defaultOrg = orgs.find(org => org.isDefaultUsername)
      const orgToUse = defaultOrg || orgs[0]
      if (!orgToUse)
      {
        console.warn('No org available to fetch accounts')
        return
      }
    }

    setLoadingAccounts(true)
    try
    {
      const response = await axios.post(`${API_BASE}/api/query`, {
        query: 'SELECT Id, Name, Industry FROM Account ORDER BY Name LIMIT 100',
        usernameOrAlias: selectedOrg || undefined
      })

      const accountsList = response.data?.result?.records || []
      setAccounts(accountsList)
    } catch (error)
    {
      console.error('Error fetching accounts:', error)
      setAccounts([])
    } finally
    {
      setLoadingAccounts(false)
    }
  }, [selectedOrg, orgs])

  // Fetch orgs on component mount
  useEffect(() => {
    fetchOrgs()
  }, [])

  // Fetch accounts when org is selected
  useEffect(() => {
    if (selectedOrg && orgs.length > 0)
    {
      fetchAccounts()
    }
  }, [selectedOrg, orgs.length, fetchAccounts])

  // Auto-send chat message when account is selected
  useEffect(() => {
    if (!selectedAccount?.Id)
    {
      lastAccountMessageRef.current = null;
      return;
    }

    if (selectedAccount?.Id && selectedOrg && lastAccountMessageRef.current !== selectedAccount.Id)
    {
      lastAccountMessageRef.current = selectedAccount.Id;
      const accountMessage = `Show me account details, opportunities, opportunity history, and contacts for account ${selectedAccount.Name || selectedAccount.Id}`;

      // Add user message to chat
      const newUserMessage = {
        role: 'user',
        content: accountMessage,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, newUserMessage]);
      setLoading(true);

      // Send to chat agent
      axios.post(`${API_BASE}/api/chat`, {
        message: accountMessage,
        usernameOrAlias: selectedOrg || undefined,
        accountId: selectedAccount.Id
      })
        .then(response => {
          const assistantMessage = {
            role: 'assistant',
            content: response.data.message || 'Command executed successfully',
            intent: response.data.intent,
            action: response.data.action,
            result: response.data.result,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        })
        .catch(error => {
          const errorMessage = {
            role: 'assistant',
            content: `Error: ${error.response?.data?.error || error.message}`,
            isError: true,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, errorMessage]);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [selectedAccount?.Id, selectedOrg])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')

    // Add user message to chat
    const newUserMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, newUserMessage])
    setLoading(true)

    try
    {
      const response = await axios.post(`${API_BASE}/api/chat`, {
        message: userMessage,
        usernameOrAlias: selectedOrg || undefined,
        accountId: selectedAccount?.Id || undefined
      })

      const assistantMessage = {
        role: 'assistant',
        content: response.data.message || 'Command executed successfully',
        intent: response.data.intent,
        action: response.data.action,
        result: response.data.result,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])
    } catch (error)
    {
      const errorMessage = {
        role: 'assistant',
        content: `Error: ${error.response?.data?.error || error.message}`,
        isError: true,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally
    {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey)
    {
      e.preventDefault()
      handleSend(e)
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-org-selector">
        <label htmlFor="org-select">
          <strong>Select Organization:</strong>
        </label>
        <select
          id="org-select"
          value={selectedOrg}
          onChange={(e) => setSelectedOrg(e.target.value)}
          disabled={loadingOrgs || loading}
          className="org-select"
        >
          <option value="">Default Org (Auto-detect)</option>
          {orgs.map((org, index) => (
            <option key={index} value={org.username || org.alias || ''}>
              {org.alias || org.username || `Org ${index + 1}`}
              {org.isDefaultUsername ? ' (Default)' : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={fetchOrgs}
          disabled={loadingOrgs || loading}
          className="refresh-orgs-btn"
          title="Refresh orgs list"
        >
          🔄
        </button>
        {selectedOrg && (
          <span className="selected-org-indicator">
            Using: <strong>{orgs.find(o => (o.username || o.alias) === selectedOrg)?.alias || selectedOrg}</strong>
          </span>
        )}
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="toggle-sidebar-btn"
          title="Toggle accounts sidebar"
        >
          {sidebarOpen ? '◀' : '▶'} Accounts
        </button>
      </div>
      <div className="chat-layout">
        {sidebarOpen && (
          <div className="chat-sidebar">
            <div className="sidebar-header">
              <h3>Accounts</h3>
              <button
                type="button"
                onClick={fetchAccounts}
                disabled={loadingAccounts || !selectedOrg}
                className="refresh-accounts-btn"
                title="Refresh accounts"
              >
                🔄
              </button>
            </div>
            {loadingAccounts ? (
              <div className="sidebar-loading">Loading accounts...</div>
            ) : accounts.length === 0 ? (
              <div className="sidebar-empty">
                <p>No accounts found</p>
                <button onClick={fetchAccounts} disabled={!selectedOrg}>
                  Load Accounts
                </button>
              </div>
            ) : (
              <div className="accounts-list">
                {accounts.map((account) => (
                  <div
                    key={account.Id}
                    className={`account-item ${selectedAccount?.Id === account.Id ? 'selected' : ''}`}
                    onClick={() => setSelectedAccount(account)}
                  >
                    <div className="account-name">{account.Name || 'Unnamed Account'}</div>
                    {account.Industry && (
                      <div className="account-industry">{account.Industry}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {selectedAccount && (
              <div className="selected-account-info">
                <strong>Selected Account:</strong>
                <div className="selected-account-name">{selectedAccount.Name}</div>
                {selectedAccount.Industry && <div className="account-industry">{selectedAccount.Industry}</div>}
              </div>
            )}
          </div>
        )}
        <div className="chat-main">
          <div className="chat-messages">
            {messages.map((msg, index) => (
              <div key={index} className={`chat-message ${msg.role}`}>
                <div className="message-header">
                  <strong>{msg.role === 'user' ? 'You' : 'Assistant'}</strong>
                  <span className="message-time">
                    {msg.timestamp.toLocaleTimeString()}
                  </span>
                </div>
                <div className={`message-content ${msg.isError ? 'error' : ''}`}>
                  {msg.content}
                </div>
                {msg.intent && (
                  <div className="message-meta">
                    <span className="intent-badge">{msg.intent}</span>
                    {msg.action && <span className="action-text">{msg.action}</span>}
                  </div>
                )}
                {msg.result && (
                  <details className="message-result">
                    <summary>View Details</summary>
                    <pre>{JSON.stringify(msg.result, null, 2)}</pre>
                  </details>
                )}
              </div>
            ))}
            {loading && (
              <div className="chat-message assistant">
                <div className="message-content">
                  <span className="typing-indicator">Thinking...</span>
                </div>
              </div>
            )}
          </div>
          <form className="chat-input-form" onSubmit={handleSend}>
            <textarea
              className="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message... (e.g., 'List all orgs', 'Query accounts', 'How many contacts?')"
              rows="2"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()}>
              {loading ? '⏳' : '📤'}
            </button>
          </form>
          <div className="chat-suggestions">
            <p>Try asking:</p>
            <div className="suggestion-chips">
              {[
                'List all orgs',
                'Query accounts',
                'How many contacts?',
                'Run CustomerTest',
                'Find system administrators'
              ].map((suggestion, idx) => (
                <button
                  key={idx}
                  className="suggestion-chip"
                  onClick={() => setInput(suggestion)}
                  disabled={loading}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function CreateScratchOrg({ apiCall, loading, results, error }) {
  const [alias, setAlias] = useState('')
  const [definitionFile, setDefinitionFile] = useState('config/project-scratch-def.json')
  const [duration, setDuration] = useState(7)
  const [setDefault, setSetDefault] = useState(true)
  const [orgName, setOrgName] = useState('')
  const [description, setDescription] = useState('')
  const [devHub, setDevHub] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    apiCall('/api/orgs/create-scratch', {
      method: 'POST',
      data: {
        alias: alias || undefined,
        definitionFile: definitionFile || undefined,
        duration: duration || undefined,
        setDefault,
        orgName: orgName || undefined,
        description: description || undefined,
        devHub: devHub || undefined
      }
    })
  }

  return (
    <div className="section">
      <h2>Create Scratch Org</h2>
      <p>Create a new scratch org</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Alias (optional):</label>
          <input type="text" value={alias} onChange={(e) => setAlias(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Definition File:</label>
          <input type="text" value={definitionFile} onChange={(e) => setDefinitionFile(e.target.value)} placeholder="config/project-scratch-def.json" />
        </div>
        <div className="form-group">
          <label>Duration (days):</label>
          <input type="number" value={duration} onChange={(e) => setDuration(parseInt(e.target.value))} min="1" max="30" />
        </div>
        <div className="form-group">
          <label>Org Name (optional):</label>
          <input type="text" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Description (optional):</label>
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="form-group">
          <label>DevHub (optional):</label>
          <input type="text" value={devHub} onChange={(e) => setDevHub(e.target.value)} placeholder="DevHub username or alias" />
        </div>
        <div className="form-group">
          <label>
            <input type="checkbox" checked={setDefault} onChange={(e) => setSetDefault(e.target.checked)} />
            Set as default org
          </label>
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create Scratch Org'}
        </button>
      </form>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function OrgManagement({ apiCall, loading, results, error }) {
  const [deleteUsername, setDeleteUsername] = useState('')
  const [openUsername, setOpenUsername] = useState('')
  const [openFilePath, setOpenFilePath] = useState('')
  const [getUsernameType, setGetUsernameType] = useState('target')

  const handleDelete = (e) => {
    e.preventDefault()
    if (!deleteUsername)
    {
      alert('Please enter username or alias')
      return
    }
    if (!confirm(`Are you sure you want to delete org: ${deleteUsername}?`)) return

    apiCall(`/api/orgs/${deleteUsername}`, {
      method: 'DELETE'
    })
  }

  const handleOpen = (e) => {
    e.preventDefault()
    apiCall('/api/orgs/open', {
      method: 'POST',
      data: {
        usernameOrAlias: openUsername || undefined,
        filePath: openFilePath || undefined
      }
    })
  }

  const handleGetUsername = () => {
    const params = new URLSearchParams()
    if (getUsernameType === 'target') params.append('defaultTargetOrg', 'true')
    if (getUsernameType === 'devhub') params.append('defaultDevHub', 'true')

    apiCall(`/api/username?${params.toString()}`)
  }

  return (
    <div className="section">
      <h2>Org Management</h2>

      <div style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #ddd', borderRadius: '4px' }}>
        <h3>Delete Org</h3>
        <form onSubmit={handleDelete}>
          <div className="form-group">
            <label>Username or Alias:</label>
            <input
              type="text"
              value={deleteUsername}
              onChange={(e) => setDeleteUsername(e.target.value)}
              placeholder="org@example.com or alias"
              required
            />
          </div>
          <button type="submit" disabled={loading} style={{ backgroundColor: '#dc3545' }}>
            {loading ? 'Deleting...' : 'Delete Org'}
          </button>
        </form>
      </div>

      <div style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #ddd', borderRadius: '4px' }}>
        <h3>Open Org</h3>
        <form onSubmit={handleOpen}>
          <div className="form-group">
            <label>Username or Alias (optional):</label>
            <input
              type="text"
              value={openUsername}
              onChange={(e) => setOpenUsername(e.target.value)}
              placeholder="Leave empty for default org"
            />
          </div>
          <div className="form-group">
            <label>File Path (optional):</label>
            <input
              type="text"
              value={openFilePath}
              onChange={(e) => setOpenFilePath(e.target.value)}
              placeholder="e.g., /lightning/setup/Setup/home"
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? 'Opening...' : 'Open Org'}
          </button>
        </form>
      </div>

      <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '4px' }}>
        <h3>Get Username</h3>
        <div className="form-group">
          <label>Type:</label>
          <select value={getUsernameType} onChange={(e) => setGetUsernameType(e.target.value)}>
            <option value="target">Default Target Org</option>
            <option value="devhub">Default DevHub</option>
          </select>
        </div>
        <button onClick={handleGetUsername} disabled={loading}>
          {loading ? 'Getting...' : 'Get Username'}
        </button>
      </div>

      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function PermissionSets({ apiCall, loading, results, error }) {
  const [permissionSetName, setPermissionSetName] = useState('')
  const [usernameOrAlias, setUsernameOrAlias] = useState('')
  const [onBehalfOf, setOnBehalfOf] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!permissionSetName)
    {
      alert('Permission set name is required')
      return
    }
    apiCall('/api/permission-sets/assign', {
      method: 'POST',
      data: {
        permissionSetName,
        usernameOrAlias: usernameOrAlias || undefined,
        onBehalfOf: onBehalfOf || undefined
      }
    })
  }

  return (
    <div className="section">
      <h2>Assign Permission Set</h2>
      <p>Assign a permission set to a user</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Permission Set Name:</label>
          <input
            type="text"
            value={permissionSetName}
            onChange={(e) => setPermissionSetName(e.target.value)}
            placeholder="PermissionSetName"
            required
          />
        </div>
        <div className="form-group">
          <label>Org Username/Alias (optional):</label>
          <input
            type="text"
            value={usernameOrAlias}
            onChange={(e) => setUsernameOrAlias(e.target.value)}
            placeholder="Leave empty for default org"
          />
        </div>
        <div className="form-group">
          <label>On Behalf Of (optional):</label>
          <input
            type="text"
            value={onBehalfOf}
            onChange={(e) => setOnBehalfOf(e.target.value)}
            placeholder="Username to assign permission set to"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Assigning...' : 'Assign Permission Set'}
        </button>
      </form>
      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

function Snapshots({ apiCall, loading, results, error }) {
  const [name, setName] = useState('')
  const [sourceOrg, setSourceOrg] = useState('')
  const [devHub, setDevHub] = useState('')
  const [description, setDescription] = useState('')
  const [resumeJobId, setResumeJobId] = useState('')
  const [resumeWait, setResumeWait] = useState(30)
  const [resumeUsername, setResumeUsername] = useState('')

  const handleCreateSnapshot = (e) => {
    e.preventDefault()
    if (!name || !sourceOrg || !devHub)
    {
      alert('Name, sourceOrg, and devHub are required')
      return
    }
    apiCall('/api/snapshots/create', {
      method: 'POST',
      data: {
        name,
        sourceOrg,
        devHub,
        description: description || undefined
      }
    })
  }

  const handleResume = (e) => {
    e.preventDefault()
    if (!resumeJobId)
    {
      alert('Job ID is required')
      return
    }
    apiCall('/api/operations/resume', {
      method: 'POST',
      data: {
        jobId: resumeJobId,
        usernameOrAlias: resumeUsername || undefined,
        wait: resumeWait || undefined
      }
    })
  }

  return (
    <div className="section">
      <h2>Org Snapshots</h2>

      <div style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #ddd', borderRadius: '4px' }}>
        <h3>Create Snapshot</h3>
        <form onSubmit={handleCreateSnapshot}>
          <div className="form-group">
            <label>Snapshot Name:</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="snapshot-name"
              required
            />
          </div>
          <div className="form-group">
            <label>Source Org:</label>
            <input
              type="text"
              value={sourceOrg}
              onChange={(e) => setSourceOrg(e.target.value)}
              placeholder="source-org@example.com"
              required
            />
          </div>
          <div className="form-group">
            <label>DevHub:</label>
            <input
              type="text"
              value={devHub}
              onChange={(e) => setDevHub(e.target.value)}
              placeholder="devhub@example.com"
              required
            />
          </div>
          <div className="form-group">
            <label>Description (optional):</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? 'Creating...' : 'Create Snapshot'}
          </button>
        </form>
      </div>

      <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '4px' }}>
        <h3>Resume Operation</h3>
        <form onSubmit={handleResume}>
          <div className="form-group">
            <label>Job ID:</label>
            <input
              type="text"
              value={resumeJobId}
              onChange={(e) => setResumeJobId(e.target.value)}
              placeholder="0AfXXXXXXXXXXXX"
              required
            />
          </div>
          <div className="form-group">
            <label>Username/Alias (optional):</label>
            <input
              type="text"
              value={resumeUsername}
              onChange={(e) => setResumeUsername(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Wait (minutes, optional):</label>
            <input
              type="number"
              value={resumeWait}
              onChange={(e) => setResumeWait(parseInt(e.target.value))}
              min="1"
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? 'Resuming...' : 'Resume Operation'}
          </button>
        </form>
      </div>

      {results && <ResultDisplay data={results} />}
      {error && <ErrorDisplay error={error} />}
    </div>
  )
}

export default App


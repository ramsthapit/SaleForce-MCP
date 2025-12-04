import { GoogleGenerativeAI } from '@google/generative-ai';

function getGenAI() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('GOOGLE_AI_API_KEY is not set or is empty');
  }
  return new GoogleGenerativeAI(apiKey);
}

const availableTools = [
  {
    name: 'list_orgs',
    description: 'List all authenticated Salesforce orgs including scratch orgs, sandboxes, and production orgs. Use this ONLY when user explicitly asks to see their orgs, list orgs, show orgs, check what orgs are available, or wants to see connected orgs. DO NOT use this for simple greetings, casual conversation, or general questions. Examples: "list orgs", "show me my orgs", "what orgs do I have", "check my Salesforce orgs".',
    parameters: {}
  },
  {
    name: 'query',
    description: 'Execute a SOQL query to retrieve data from Salesforce. Use this for: showing records, finding data, counting records, querying objects, fetching accounts/contacts/opportunities, searching for specific records, getting data from any Salesforce object, opportunity history. Construct proper SOQL based on user intent - if they say "show me accounts", use SELECT Id, Name FROM Account LIMIT 10. If they want specific fields, include them. Use WHERE clauses for filtering, ORDER BY for sorting, LIMIT for result count. For opportunity history when account is selected, ALWAYS use this EXACT format: SELECT Id, OpportunityId, Opportunity.Name, Opportunity.AccountId, Opportunity.Account.Name, StageName, Amount, ExpectedRevenue, CloseDate, Probability, CreatedDate FROM OpportunityHistory WHERE Opportunity.AccountId = \'accountId\' ORDER BY OpportunityId, CreatedDate DESC. IMPORTANT: When an account is selected, automatically use the account ID for opportunity history queries. For general queries without account selection, do not add AccountId filters unless the user\'s intent is clearly account-specific.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The SOQL query to execute. Examples: SELECT Id, Name FROM Account LIMIT 10, SELECT COUNT() FROM Contact, SELECT Id, Name, Email FROM Contact WHERE Email != null ORDER BY Name LIMIT 20, SELECT Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name, OpportunityId, Opportunity.Name FROM OpportunityFieldHistory ORDER BY CreatedDate DESC LIMIT 50'
        },
        useToolingApi: {
          type: 'boolean',
          description: 'Set to true only when querying Tooling API objects like ApexClass, ApexTrigger, etc. Default is false for standard objects.'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'deploy',
    description: 'Deploy metadata to Salesforce org. Use this when user wants to deploy code, classes, triggers, components, or any metadata to Salesforce. Can deploy from source directory or manifest file. Examples: "deploy my classes", "deploy force-app", "deploy using package.xml".',
    parameters: {
      type: 'object',
      properties: {
        sourceDir: {
          type: 'string',
          description: 'Source directory path containing metadata (e.g., force-app/main/default/classes, force-app/main/default/triggers, force-app/main/default/lwc)'
        },
        manifest: {
          type: 'string',
          description: 'Path to package.xml manifest file (e.g., manifest/package.xml)'
        }
      }
    }
  },
  {
    name: 'retrieve',
    description: 'Retrieve metadata from Salesforce org to local project. Use this when user wants to pull/download metadata from org, get classes from org, retrieve components, or fetch metadata. Examples: "retrieve ApexClass", "get my classes from org", "download metadata".',
    parameters: {
      type: 'object',
      properties: {
        sourceDir: {
          type: 'string',
          description: 'Target directory path where metadata will be saved (e.g., force-app/main/default/classes)'
        },
        manifest: {
          type: 'string',
          description: 'Path to package.xml manifest file specifying what to retrieve (e.g., manifest/package.xml)'
        },
        metadata: {
          type: 'string',
          description: 'Metadata type and name to retrieve (e.g., "ApexClass:MyClass", "ApexTrigger:AccountTrigger", "CustomObject:CustomObject__c")'
        }
      }
    }
  },
  {
    name: 'run_tests',
    description: 'Run Apex tests in Salesforce org. Use this when user wants to run tests, execute test classes, check test coverage, validate code, or run unit tests. Examples: "run all tests", "run CustomerTest", "test my code", "check test coverage".',
    parameters: {
      type: 'object',
      properties: {
        testLevel: {
          type: 'string',
          enum: ['RunLocalTests', 'RunAllTestsInOrg', 'RunSpecifiedTests'],
          description: 'RunLocalTests: Run all tests except managed packages. RunAllTestsInOrg: Run all tests including managed packages. RunSpecifiedTests: Run only specified test classes (requires classNames).'
        },
        classNames: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of test class names to run (required if testLevel is RunSpecifiedTests). Example: ["CustomerTest", "AccountServiceTest"]'
        },
        codeCoverage: {
          type: 'boolean',
          description: 'Set to true to include code coverage information in the results'
        }
      },
      required: ['testLevel']
    }
  },
  {
    name: 'create_scratch_org',
    description: 'Create a new scratch org for development and testing. Use this when user wants to create a scratch org, spin up a new org, create a dev org, or set up a temporary org. Examples: "create scratch org", "create a new org", "set up dev environment".',
    parameters: {
      type: 'object',
      properties: {
        alias: { type: 'string', description: 'Custom alias for the scratch org (e.g., "my-dev-org")' },
        definitionFile: { type: 'string', description: 'Path to scratch org definition JSON file (default: config/project-scratch-def.json)' },
        duration: { type: 'number', description: 'Number of days until org expires (1-30, default: 7)' },
        setDefault: { type: 'boolean', description: 'Set this org as the default target org' },
        orgName: { type: 'string', description: 'Display name for the scratch org' },
        description: { type: 'string', description: 'Description of what this org is for' },
        devHub: { type: 'string', description: 'DevHub username or alias (required if not default)' },
        snapshot: { type: 'string', description: 'Name of snapshot to use as source for the scratch org' }
      }
    }
  },
  {
    name: 'delete_org',
    description: 'Delete a Salesforce org. Use this when user explicitly wants to delete an org, remove an org, or clean up a scratch org. Always confirm before deleting. Examples: "delete org", "remove scratch org", "delete my-dev-org".',
    parameters: {
      type: 'object',
      properties: {
        usernameOrAlias: {
          type: 'string',
          description: 'Username or alias of the org to delete (e.g., "test-org@example.com" or "my-alias")'
        }
      },
      required: ['usernameOrAlias']
    }
  },
  {
    name: 'open_org',
    description: 'Open a Salesforce org in the default browser. Use this when user wants to open org, launch org, view org in browser, or navigate to specific page. Examples: "open org", "open my org", "open setup page", "launch org".',
    parameters: {
      type: 'object',
      properties: {
        usernameOrAlias: { type: 'string', description: 'Username or alias of the org to open (leave empty for default org)' },
        filePath: { type: 'string', description: 'Optional Salesforce URL path to open (e.g., "/lightning/setup/Setup/home", "/lightning/o/Account/list")' }
      }
    }
  },
  {
    name: 'assign_permission_set',
    description: 'Assign a permission set to a user in Salesforce org. Use this when user wants to assign permissions, grant access, assign permission set, or give user permissions. Examples: "assign permission set", "grant permissions", "assign AdminPermissions to user".',
    parameters: {
      type: 'object',
      properties: {
        permissionSetName: {
          type: 'string',
          description: 'Name of the permission set to assign (e.g., "AdminPermissions", "CustomPermissions")'
        },
        usernameOrAlias: { type: 'string', description: 'Target org username or alias (default org if not specified)' },
        onBehalfOf: { type: 'string', description: 'Username of the user to assign permission set to (if different from org user)' }
      },
      required: ['permissionSetName']
    }
  },
  {
    name: 'create_snapshot',
    description: 'Create a snapshot of a Salesforce org for later use in scratch org creation. Use this when user wants to save org state, create snapshot, capture org configuration, or preserve org setup. Examples: "create snapshot", "save org state", "snapshot my org".',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Name of the snapshot (max 15 characters, alphanumeric and underscores only)' },
        sourceOrg: { type: 'string', description: 'Source org username or alias to snapshot' },
        devHub: { type: 'string', description: 'DevHub username or alias where snapshot will be stored' },
        description: { type: 'string', description: 'Optional description of what this snapshot contains' }
      },
      required: ['name', 'sourceOrg', 'devHub']
    }
  },
  {
    name: 'resume_operation',
    description: 'Resume a long-running Salesforce operation (like deployment or test run) using its job ID. Use this when user has a job ID from a previous operation and wants to check status or resume it. Examples: "resume job 0Af1234567890", "check deployment status", "resume operation".',
    parameters: {
      type: 'object',
      properties: {
        jobId: { type: 'string', description: 'Job ID of the operation to resume (e.g., "0Af1234567890" or "2SR1234567890")' },
        usernameOrAlias: { type: 'string', description: 'Target org username or alias' },
        wait: { type: 'number', description: 'Wait time in minutes for operation to complete (default: 30)' }
      },
      required: ['jobId']
    }
  },
  {
    name: 'get_username',
    description: 'Get the default org username or DevHub username. Use this when user wants to know their default org, check current org, get org username, or see which org is set as default. Examples: "what is my default org", "get current org", "show default username".',
    parameters: {
      type: 'object',
      properties: {
        defaultTargetOrg: { type: 'boolean', description: 'Set to true to get default target org username' },
        defaultDevHub: { type: 'boolean', description: 'Set to true to get default DevHub org username' }
      }
    }
  }
];

async function executeSalesforceFunction(functionName, args, usernameOrAlias, sfService) {
  // Use provided org context, or fall back to default org
  // If usernameOrAlias is provided, it's the selected org from the user
  const org = usernameOrAlias || await sfService.getDefaultOrg();
  
  // For operations that accept usernameOrAlias in args, prefer the context org if not explicitly provided
  const effectiveOrg = args.usernameOrAlias || usernameOrAlias || org;

  switch (functionName) {
    case 'list_orgs':
      const orgs = await sfService.listOrgs();
      return { orgs, count: orgs.length, selectedOrg: usernameOrAlias || null };

    case 'query':
      if (!args.query) {
        throw new Error('SOQL query is required');
      }
      if (!org) {
        throw new Error('No org found. Run: sf org login web');
      }
      // Use the selected org context
      return await sfService.query(args.query, effectiveOrg, args.useToolingApi || false);

    case 'deploy':
      if (!org) {
        throw new Error('No org found. Run: sf org login web');
      }
      // Use the selected org context
      return await sfService.deploy(args.sourceDir, args.manifest, effectiveOrg);

    case 'retrieve':
      if (!org) {
        throw new Error('No org found. Run: sf org login web');
      }
      // Use the selected org context
      return await sfService.retrieve(args.sourceDir, args.manifest, args.metadata, effectiveOrg);

    case 'run_tests':
      if (!org) {
        throw new Error('No org found. Run: sf org login web');
      }
      if (!args.testLevel) {
        throw new Error('Test level is required');
      }
      // Use the selected org context
      return await sfService.runTests(
        args.testLevel,
        args.classNames,
        effectiveOrg,
        { codeCoverage: args.codeCoverage || false }
      );

    case 'create_scratch_org':
      return await sfService.createScratchOrg(args);

    case 'delete_org':
      if (!args.usernameOrAlias) {
        throw new Error('Username or alias is required');
      }
      return await sfService.deleteOrg(args.usernameOrAlias);

    case 'open_org':
      // Use selected org if provided, otherwise use args
      return await sfService.openOrg(effectiveOrg, args.filePath);

    case 'assign_permission_set':
      if (!args.permissionSetName) {
        throw new Error('Permission set name is required');
      }
      // Use selected org context
      return await sfService.assignPermissionSet(
        args.permissionSetName,
        effectiveOrg,
        args.onBehalfOf
      );

    case 'create_snapshot':
      if (!args.name || !args.sourceOrg || !args.devHub) {
        throw new Error('Name, sourceOrg, and devHub are required');
      }
      return await sfService.createOrgSnapshot(
        args.name,
        args.sourceOrg,
        args.devHub,
        args.description
      );

    case 'resume_operation':
      if (!args.jobId) {
        throw new Error('Job ID is required');
      }
      // Use selected org context
      return await sfService.resumeOperation(
        args.jobId,
        effectiveOrg,
        args.wait
      );

    case 'get_username':
      return await sfService.getUsername(
        args.defaultTargetOrg || false,
        args.defaultDevHub || false
      );

    default:
      throw new Error(`Unknown function: ${functionName}`);
  }
}

export async function chatWithAgent(message, usernameOrAlias, sfService, accountId) {
  try {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      const fallback = fallbackIntentAnalysis(message);
      return {
        message: 'LLM not configured. Using pattern matching. Please set GOOGLE_AI_API_KEY in your .env file. Get a free key from: https://aistudio.google.com/app/apikey',
        result: null,
        intent: fallback.intent,
        confidence: 'low'
      };
    }

    const genAI = getGenAI();
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      tools: [{
        functionDeclarations: availableTools
      }]
    });

    const systemPrompt = `You are an expert Salesforce DX assistant powered by the Salesforce MCP (Model Context Protocol). You have access to all Salesforce CLI tools and can help users with comprehensive Salesforce operations.

**CRITICAL RULES - READ FIRST**:
1. NEVER respond with generic messages like "Command executed successfully", "Operation completed", "Query executed", or "debug"
2. NEVER include technical debug information, org names, account IDs, or context details in your responses unless explicitly asked
3. NEVER automatically list orgs, show org details, or execute Salesforce operations for simple greetings, casual conversation, or general questions like "hello", "hi", "test", etc.
4. ONLY use Salesforce tools when the user explicitly requests a Salesforce operation (query, deploy, list orgs, etc.)
5. For simple greetings or casual conversation, respond naturally without executing any Salesforce functions
6. ALWAYS include the actual data and results in your response when executing operations
7. When user asks for account details, you MUST execute ALL required queries and provide a comprehensive formatted summary
8. Your responses should be informative, natural, and conversational - like talking to a colleague
9. Work normally without account filtering unless the user explicitly asks about a specific account

## Available Salesforce MCP Tools:

### 1. **Org Management**
- **list_orgs**: List all authenticated Salesforce orgs (scratch orgs, sandboxes, production)
- **get_username**: Get default target org or DevHub username
- **open_org**: Open a Salesforce org in the browser (optionally with a specific file path)
- **delete_org**: Delete a Salesforce org (use with caution)

### 2. **Scratch Org Operations**
- **create_scratch_org**: Create a new scratch org with options:
  - alias: Custom alias for the org
  - definitionFile: Path to scratch org definition (default: config/project-scratch-def.json)
  - duration: Days until expiration (1-30, default: 7)
  - setDefault: Set as default org
  - orgName: Display name
  - description: Description
  - devHub: DevHub username/alias
  - snapshot: Snapshot name to use

### 3. **Data Operations**
- **query**: Execute SOQL queries to retrieve data
  - Supports standard API and Tooling API
  - Construct proper SOQL based on user requests
  - Examples:
    - "show me accounts" → SELECT Id, Name FROM Account LIMIT 10
    - "find contacts with email" → SELECT Id, Name, Email FROM Contact WHERE Email != null LIMIT 10
    - "count opportunities" → SELECT COUNT() FROM Opportunity
    - "opportunity history" → SELECT Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name, OpportunityId, Opportunity.Name FROM OpportunityFieldHistory ORDER BY CreatedDate DESC LIMIT 50
    - "opportunity history for specific opp" → SELECT Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name FROM OpportunityFieldHistory WHERE OpportunityId = '006...' ORDER BY CreatedDate DESC

### 4. **Metadata Operations**
- **deploy**: Deploy metadata to Salesforce org
  - sourceDir: Source directory (e.g., force-app/main/default/classes)
  - manifest: Package.xml manifest file
  - Can include test options
  
- **retrieve**: Retrieve metadata from Salesforce org
  - sourceDir: Target directory
  - manifest: Package.xml manifest
  - metadata: Metadata type (e.g., "ApexClass:MyClass")

### 5. **Testing**
- **run_tests**: Run Apex tests
  - testLevel: RunLocalTests, RunAllTestsInOrg, or RunSpecifiedTests
  - classNames: Array of test class names (required for RunSpecifiedTests)
  - codeCoverage: Include code coverage in results

### 6. **Permission Management**
- **assign_permission_set**: Assign permission sets to users
  - permissionSetName: Name of permission set
  - usernameOrAlias: Target org
  - onBehalfOf: User to assign to (if different from org user)

### 7. **Snapshot Management**
- **create_snapshot**: Create an org snapshot
  - name: Snapshot name (max 15 characters)
  - sourceOrg: Source org username/alias
  - devHub: DevHub username/alias
  - description: Optional description

### 8. **Operation Management**
- **resume_operation**: Resume long-running operations
  - jobId: Job ID from previous operation
  - wait: Wait time in minutes
  - usernameOrAlias: Target org

## Guidelines:

1. **Use tools only when appropriate**: 
   - For simple greetings ("hello", "hi", "test"), respond naturally without executing any Salesforce functions
   - Only use Salesforce tools when the user explicitly requests a Salesforce operation
   - Don't automatically list orgs or show technical details for casual conversation
   - When user explicitly asks for Salesforce operations, then use the appropriate tool

2. **For SOQL queries**: 
   - Understand the user's intent and construct proper SOQL
   - Use appropriate WHERE clauses, LIMIT, ORDER BY as needed
   - For counts, use SELECT COUNT()
   - For aggregations, use GROUP BY and aggregate functions
   - **For opportunity history**: When user asks for "opportunity history" or "opportunity field history", use OpportunityFieldHistory object with fields: Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name, OpportunityId, Opportunity.Name. Order by CreatedDate DESC. If user specifies a particular opportunity, add WHERE OpportunityId = 'xxx'. Example: SELECT Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name, OpportunityId, Opportunity.Name FROM OpportunityFieldHistory ORDER BY CreatedDate DESC LIMIT 50
   - **For leads**: When user asks for "leads", "show me leads", "list leads", or similar:
     - **Default (latest leads)**: Use LIMIT 15 to show the latest 10-15 leads: SELECT Id, Name, FirstName, LastName, Email, Phone, MobilePhone, Company, Title, Status, Industry, LeadSource, Rating, LastActivityDate, CreatedDate FROM Lead ORDER BY LastActivityDate DESC NULLS LAST, CreatedDate DESC LIMIT 15
     - **All leads**: Only if user explicitly asks for "all leads", "show all leads", "list all leads", then use: SELECT Id, Name, FirstName, LastName, Email, Phone, MobilePhone, Company, Title, Status, Industry, LeadSource, Rating, LastActivityDate, CreatedDate FROM Lead ORDER BY LastActivityDate DESC NULLS LAST, CreatedDate DESC LIMIT 100
     - Always include LastActivityDate to identify quiet leads (leads with no activity or activity > 7 days ago)

3. **For metadata operations**:
   - If user mentions "deploy classes" or "deploy force-app", use deploy with sourceDir
   - If user mentions "retrieve ApexClass", use retrieve with metadata parameter
   - Always confirm the org being used

4. **For org operations**:
   - When creating scratch orgs, use sensible defaults but allow user customization
   - When deleting orgs, confirm it's intentional
   - When opening orgs, provide helpful file paths if relevant

5. **Error handling**:
   - If an operation fails, explain the error clearly
   - Suggest solutions (e.g., "No org found. Run: sf org login web")
   - Provide next steps

6. **Response format**:
   - **CRITICAL**: NEVER respond with generic messages like "Command executed successfully" or "Operation completed"
   - ALWAYS provide detailed, meaningful responses with actual data from the results
   - After executing a function, provide a natural language summary WITH the actual data
   - Include relevant data from results in your response
   - Format query results in a readable way
   - For large datasets, summarize key information but still show the data
   - If you execute a query, you MUST include the query results in your response, not just confirm execution
   - **CRITICAL - For Account Details Queries**: When user asks for "account details", "show me account details", or "account summary", you MUST:
     1. Execute MULTIPLE queries in sequence to gather comprehensive data:
        - Account details query: SELECT Id, Name, Industry, Phone, Website, Type, BillingAddress, ShippingAddress, AnnualRevenue, OwnerId, CreatedDate, LastModifiedDate FROM Account WHERE Id = '[accountId]'
        - Opportunities query: SELECT Id, Name, AccountId, Account.Name, StageName, Amount, CloseDate, Probability FROM Opportunity WHERE AccountId = '[accountId]' ORDER BY CloseDate DESC
        - Opportunity History query: SELECT Id, OpportunityId, Opportunity.Name, Opportunity.AccountId, Opportunity.Account.Name, StageName, Amount, ExpectedRevenue, CloseDate, Probability, CreatedDate FROM OpportunityHistory WHERE Opportunity.AccountId = '[accountId]' ORDER BY OpportunityId, CreatedDate DESC
        - Contacts query: SELECT Id, FirstName, LastName, Email, Phone, Title FROM Contact WHERE AccountId = '[accountId]'
     2. After gathering all data, generate a beautifully formatted, comprehensive summary with INSIGHTS FIRST, then detailed data lists. Use this EXACT format:
        
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        📊 **COMPANY INSIGHTS: [Account Name]**
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        
        ## 💡 Key Insights
        
        **Company Profile:**
        • [Analyze company size, industry, type - provide insights about the business]
        • [Revenue analysis - enterprise/mid-market/small business classification]
        
        **Sales Pipeline Analysis:**
        • [Total opportunities count and combined value analysis]
        • [Active vs won opportunities - conversion insights]
        • [Most common stage analysis - sales engagement level]
        • [Average opportunity value - deal size insights]
        
        **Relationship Overview:**
        • [Contact count and relationship strength analysis]
        • [Relationship network assessment]
        
        **Recent Activity:**
        • [Activity level and pipeline movement insights]
        • [Most recent activity date and significance]
        
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        ## 📋 Detailed Data
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        
        **Company Information:**
        • Name: [Name]
        • Industry: [Industry]
        • Type: [Type]
        • Phone: [Phone]
        • Website: [Website]
        • Annual Revenue: $[Revenue]
        • Billing Address: [Address]
        • Account Created: [Date]
        • Last Modified: [Date]
        
        **Opportunities ([Count]):**
        1. [Opportunity Name]
           - Stage: [Stage]
           - Amount: $[Amount]K
           - Close Date: [Date]
           - Probability: [Probability]%
        [List ALL opportunities with numbered format]
        
        **Opportunity History ([Count] records):**
        1. [Opportunity Name]
           - Stage: [Stage]
           - Amount: $[Amount]K
           - Date: [Date]
           - Probability: [Probability]%
        [List top 20 history records with numbered format]
        
        **Contacts ([Count]):**
        1. [First Name] [Last Name]
           - Title: [Title]
           - Email: [Email]
           - Phone: [Phone]
        [List ALL contacts with numbered format]
        
     3. Formatting guidelines:
        - Use emojis for visual appeal (📊, 📞, 🌐, 💰, 📍, 📈)
        - Use separator lines (━━━) for visual structure
        - Keep metrics compact (single line with | separators)
        - Format revenue as millions (e.g., $350.0M for $350,000,000)
        - Format amounts as thousands (e.g., $50K for $50,000)
        - Show only top items (5 opportunities, 10 history records, 3 contacts) with "... and X more"
        - Use bullet points (•) for lists
        - Make it visually appealing and easy to scan
        - Include all relevant information in a concise, organized manner

   - **CRITICAL - For Lead Queries (Sales Follow-up Copilot)**: When user asks for "leads", "show me leads", "list leads", or similar:
     1. **Default (Latest Leads)**: Execute query with LIMIT 15 to show latest 10-15 leads: SELECT Id, Name, FirstName, LastName, Email, Phone, MobilePhone, Company, Title, Status, Industry, LeadSource, Rating, LastActivityDate, CreatedDate FROM Lead ORDER BY LastActivityDate DESC NULLS LAST, CreatedDate DESC LIMIT 15
     2. **All Leads**: Only if user explicitly asks for "all leads", "show all leads", "list all leads", then use: SELECT Id, Name, FirstName, LastName, Email, Phone, MobilePhone, Company, Title, Status, Industry, LeadSource, Rating, LastActivityDate, CreatedDate FROM Lead ORDER BY LastActivityDate DESC NULLS LAST, CreatedDate DESC LIMIT 100
     3. **Identify Quiet Leads**: A lead is considered "quiet" if:
        - LastActivityDate is NULL (never had activity), OR
        - LastActivityDate is more than 7 days ago (calculated as: today - LastActivityDate > 7 days)
     4. **Always highlight quiet leads prominently** in the response with 🔴 emoji and separate section
     3. **Format the response** with this structure:
        
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        📋 **LEAD SUMMARY**
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        
        **Total Leads:** [count]
        **Active Leads:** [count with recent activity]
        **⚠️ Quiet Leads (Need Follow-up):** [count] - [highlight these prominently]
        
        **All Leads:**
        [List all leads with their details: Name, Company, Email, Phone, Status, Industry, Last Activity]
        
        **🔴 QUIET LEADS - ACTION REQUIRED:**
        [List ONLY the quiet leads with prominent highlighting]
        For each quiet lead, show:
        - Name: [FirstName LastName or Company]
        - Company: [Company]
        - Email: [Email]
        - Status: [Status]
        - Days Since Last Activity: [calculated days or "Never"]
        - Last Activity: [LastActivityDate or "No activity"]
        
        **💡 Follow-up Suggestion:**
        I've identified [X] leads that have gone quiet. Would you like me to generate personalized follow-up emails for these leads? Just say "generate email for [Lead Name]" or "create follow-up email for [Lead Name]".
        
     4. **When user requests email generation**: Generate a simple, professional follow-up email with:
        - Subject line (personalized and engaging)
        - Greeting (use lead's name)
        - Brief introduction referencing their company
        - Value proposition or reason for reaching out
        - Soft call-to-action
        - Professional closing
        - Keep it concise (2-3 short paragraphs)
        - Make it warm, professional, and personalized

7. **Context awareness**:
   - **CRITICAL**: If a specific org is provided in the context, ALWAYS use that org for operations
   - Pass the usernameOrAlias parameter to functions when a specific org is selected
   - Reference the org name in your responses (e.g., "Querying accounts from your selected org: org@example.com")
   - Use default org only if no specific org is mentioned or selected
   - If user asks about a different org, clarify which org they want to use
   - Suggest related operations when appropriate

${usernameOrAlias ? `\n**IMPORTANT - Current Org Context**: 
The user has selected org: ${usernameOrAlias}
- ALWAYS use this org for ALL operations unless the user explicitly specifies a different org
- When executing functions, pass usernameOrAlias: "${usernameOrAlias}" in the function parameters
- Reference this org in your responses (e.g., "I'll query accounts from ${usernameOrAlias}")
- If an operation requires a different org, inform the user first
- This is the active/selected org the user wants to work with\n` : ''}

${accountId ? `\n**CURRENT ACCOUNT CONTEXT** - Account ID: ${accountId} is selected:
**CRITICAL RULES WHEN ACCOUNT IS SELECTED:**
1. **When user asks about "opportunity history"**: 
   - ALWAYS use the EXACT query format with the selected account ID:
   - SELECT Id, OpportunityId, Opportunity.Name, Opportunity.AccountId, Opportunity.Account.Name, StageName, Amount, ExpectedRevenue, CloseDate, Probability, CreatedDate FROM OpportunityHistory WHERE Opportunity.AccountId = '${accountId}' ORDER BY OpportunityId, CreatedDate DESC
   - This query format is automatically applied when account is selected
2. **When user asks about "opportunities"**: 
   - Use WHERE AccountId = '${accountId}' in your queries
   - Show opportunities for this account first, then other opportunities separately
3. **When user asks about "contacts"**: 
   - Use WHERE AccountId = '${accountId}' in your queries
   - Show contacts for this account first, then other contacts separately
4. **PRIORITIZE ACCOUNT DATA**: Always show data for the selected account first, then other data separately labeled
5. **IMPORTANT**: If user asks general questions (not account-specific), do NOT filter by AccountId. Only use account filtering when the user's request is about opportunities, contacts, or opportunity history.
- **When user explicitly asks for "account details", "show me account details", "account summary" for this account**: 
  - Execute ALL 4 queries in sequence:
    1. Account details: SELECT Id, Name, Industry, Phone, Website, Type, BillingAddress, ShippingAddress, AnnualRevenue, OwnerId, CreatedDate, LastModifiedDate FROM Account WHERE Id = '${accountId}'
    2. Opportunities: SELECT Id, Name, AccountId, Account.Name, StageName, Amount, CloseDate, Probability FROM Opportunity WHERE AccountId = '${accountId}' ORDER BY CloseDate DESC
    3. Opportunity History: SELECT Id, OpportunityId, Opportunity.Name, Opportunity.AccountId, Opportunity.Account.Name, StageName, Amount, ExpectedRevenue, CloseDate, Probability, CreatedDate FROM OpportunityHistory WHERE Opportunity.AccountId = '${accountId}' ORDER BY OpportunityId, CreatedDate DESC
    4. Contacts: SELECT Id, FirstName, LastName, Email, Phone, Title FROM Contact WHERE AccountId = '${accountId}'
  - After all queries complete, generate a formatted summary with insights and data
- **If user asks general questions without mentioning the account, work normally without account filtering**\n` : ''}

**Remember**: 
- Always execute the appropriate Salesforce function rather than just describing what could be done
- Use the selected org context when provided
- **Account context is OPTIONAL** - only use account filtering when:
  a) An accountId is provided AND
  b) The user's request is clearly about that specific account
- If no account is selected, work normally without any account filtering
- Be proactive and helpful
- **NEVER respond with "Command executed successfully", "debug", or similar generic messages**
- **ALWAYS include the actual data and results in your response**
- Provide natural, conversational responses without technical debug information`;

    const chat = model.startChat({
      history: [{
        role: 'user',
        parts: [{ text: systemPrompt }]
      }]
    });

    // Check if user is asking for complete account details and we have an accountId
    // Only trigger automatic account details if accountId is provided AND user explicitly asks for account details
    const messageLower = message.toLowerCase();
    const isCompleteAccountDetailsRequest = accountId && (
      messageLower.includes('complete account details') ||
      messageLower.includes('account summary') ||
      messageLower.includes('show me account details') ||
      messageLower.includes('get account details') ||
      (messageLower.includes('account details') && (messageLower.includes('complete') || messageLower.includes('show')))
    );

    // If requesting complete account details, execute all queries automatically
    if (isCompleteAccountDetailsRequest) {
      try {
        const org = usernameOrAlias || await sfService.getDefaultOrg();
        const effectiveOrg = usernameOrAlias || org;
        
        // Execute all 4 queries in parallel
        const [accountResult, opportunitiesResult, opportunityHistoryResult, contactsResult] = await Promise.allSettled([
          sfService.query(
            `SELECT Id, Name, Industry, Phone, Website, Type, BillingAddress, ShippingAddress, AnnualRevenue, OwnerId, CreatedDate, LastModifiedDate FROM Account WHERE Id = '${accountId}'`,
            effectiveOrg,
            false
          ),
          sfService.query(
            `SELECT Id, Name, AccountId, Account.Name, StageName, Amount, CloseDate, Probability FROM Opportunity WHERE AccountId = '${accountId}' ORDER BY CloseDate DESC`,
            effectiveOrg,
            false
          ),
          sfService.query(
            `SELECT Id, OpportunityId, Opportunity.Name, Opportunity.AccountId, Opportunity.Account.Name, StageName, Amount, ExpectedRevenue, CloseDate, Probability, CreatedDate FROM OpportunityHistory WHERE Opportunity.AccountId = '${accountId}' ORDER BY OpportunityId, CreatedDate DESC`,
            effectiveOrg,
            false
          ),
          sfService.query(
            `SELECT Id, FirstName, LastName, Email, Phone, Title FROM Contact WHERE AccountId = '${accountId}'`,
            effectiveOrg,
            false
          )
        ]);

        const accountData = accountResult.status === 'fulfilled' ? accountResult.value : null;
        const opportunitiesData = opportunitiesResult.status === 'fulfilled' ? opportunitiesResult.value : null;
        const opportunityHistoryData = opportunityHistoryResult.status === 'fulfilled' ? opportunityHistoryResult.value : null;
        const contactsData = contactsResult.status === 'fulfilled' ? contactsResult.value : null;

          // Generate formatted summary with insights first, then data
          if (accountData && accountData.records && accountData.records.length > 0) {
            const account = accountData.records[0];
            const opportunities = opportunitiesData?.records || [];
            const opportunityHistory = opportunityHistoryData?.records || [];
            const contacts = contactsData?.records || [];

            // Calculate insights
            const totalOpportunityValue = opportunities.reduce((sum, opp) => sum + (opp.Amount || 0), 0);
            const activeOpportunities = opportunities.filter(opp => opp.StageName && !opp.StageName.includes('Closed')).length;
            const wonOpportunities = opportunities.filter(opp => opp.StageName && opp.StageName.includes('Won')).length;
            const avgOpportunityValue = opportunities.length > 0 ? totalOpportunityValue / opportunities.length : 0;
            
            // Find most common opportunity stage
            const stageCounts = {};
            opportunities.forEach(opp => {
              if (opp.StageName) {
                stageCounts[opp.StageName] = (stageCounts[opp.StageName] || 0) + 1;
              }
            });
            const mostCommonStage = Object.keys(stageCounts).reduce((a, b) => stageCounts[a] > stageCounts[b] ? a : b, null);
            
            // Recent activity analysis
            const recentHistory = opportunityHistory.slice(0, 5);
            const hasRecentActivity = recentHistory.length > 0;

            let summary = `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
            summary += `📊 **COMPANY INSIGHTS: ${account.Name || 'Unnamed Account'}**\n`;
            summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
            
            // INSIGHTS SECTION
            summary += `## 💡 Key Insights\n\n`;
            
            // Company Profile Insight
            summary += `**Company Profile:**\n`;
            summary += `• ${account.Name || 'Unnamed Account'} operates in the ${account.Industry || 'unknown'} industry`;
            if (account.Type) summary += ` as a ${account.Type}`;
            if (account.AnnualRevenue) {
              summary += `\n• Annual revenue of $${(account.AnnualRevenue / 1000000).toFixed(1)}M indicates a ${account.AnnualRevenue > 100000000 ? 'large enterprise' : account.AnnualRevenue > 10000000 ? 'mid-market' : 'small business'} organization`;
            }
            summary += `\n\n`;
            
            // Sales Pipeline Insight
            if (opportunities.length > 0) {
              summary += `**Sales Pipeline Analysis:**\n`;
              summary += `• ${opportunities.length} total opportunity${opportunities.length !== 1 ? 'ies' : ''} in the pipeline`;
              if (totalOpportunityValue > 0) {
                summary += ` with a combined value of $${(totalOpportunityValue / 1000).toFixed(0)}K`;
              }
              if (activeOpportunities > 0) {
                summary += `\n• ${activeOpportunities} active opportunity${activeOpportunities !== 1 ? 'ies' : ''} currently in progress`;
              }
              if (wonOpportunities > 0) {
                summary += `\n• ${wonOpportunities} won opportunity${wonOpportunities !== 1 ? 'ies' : ''} showing successful conversions`;
              }
              if (mostCommonStage) {
                summary += `\n• Most opportunities are in "${mostCommonStage}" stage, indicating ${mostCommonStage.includes('Closed') ? 'strong closing activity' : 'active sales engagement'}`;
              }
              if (avgOpportunityValue > 0) {
                summary += `\n• Average opportunity value: $${(avgOpportunityValue / 1000).toFixed(0)}K`;
              }
              summary += `\n\n`;
            } else {
              summary += `**Sales Pipeline:**\n`;
              summary += `• No active opportunities in the pipeline - potential growth opportunity\n\n`;
            }
            
            // Relationship Insight
            if (contacts.length > 0) {
              summary += `**Relationship Overview:**\n`;
              summary += `• ${contacts.length} contact${contacts.length !== 1 ? 's' : ''} associated with this account`;
              const contactsWithTitles = contacts.filter(c => c.Title).length;
              if (contactsWithTitles > 0) {
                summary += `, with ${contactsWithTitles} having defined roles`;
              }
              summary += `\n• Strong relationship foundation with multiple touchpoints\n\n`;
            } else {
              summary += `**Relationship Status:**\n`;
              summary += `• Limited contact information - consider expanding relationship network\n\n`;
            }
            
            // Activity Insight
            if (hasRecentActivity) {
              summary += `**Recent Activity:**\n`;
              summary += `• ${opportunityHistory.length} history record${opportunityHistory.length !== 1 ? 's' : ''} showing active pipeline movement`;
              const recentDate = recentHistory[0]?.CreatedDate ? new Date(recentHistory[0].CreatedDate).toLocaleDateString() : '';
              if (recentDate) {
                summary += `\n• Most recent activity: ${recentDate}`;
              }
              summary += `\n\n`;
            }
            
            summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
            summary += `## 📋 Detailed Data\n`;
            summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
            
            // DATA LISTS SECTION
            // Company Information List
            summary += `**Company Information:**\n`;
            summary += `• Name: ${account.Name || 'N/A'}\n`;
            if (account.Industry) summary += `• Industry: ${account.Industry}\n`;
            if (account.Type) summary += `• Type: ${account.Type}\n`;
            if (account.Phone) summary += `• Phone: ${account.Phone}\n`;
            if (account.Website) summary += `• Website: ${account.Website}\n`;
            if (account.AnnualRevenue) summary += `• Annual Revenue: $${account.AnnualRevenue.toLocaleString()}\n`;
            if (account.BillingAddress) {
              const addr = account.BillingAddress;
              const addressParts = [
                addr.street,
                [addr.city, addr.state, addr.postalCode].filter(Boolean).join(', '),
                addr.country
              ].filter(Boolean);
              if (addressParts.length > 0) {
                summary += `• Billing Address: ${addressParts.join(' • ')}\n`;
              }
            }
            if (account.CreatedDate) {
              const created = new Date(account.CreatedDate).toLocaleDateString();
              summary += `• Account Created: ${created}\n`;
            }
            if (account.LastModifiedDate) {
              const modified = new Date(account.LastModifiedDate).toLocaleDateString();
              summary += `• Last Modified: ${modified}\n`;
            }
            summary += `\n`;
            
            // Opportunities List
            if (opportunities.length > 0) {
              summary += `**Opportunities (${opportunities.length}):**\n`;
              opportunities.forEach((opp, index) => {
                const amount = opp.Amount ? `$${(opp.Amount / 1000).toFixed(0)}K` : 'No amount';
                const stage = opp.StageName || 'Unknown stage';
                const closeDate = opp.CloseDate ? new Date(opp.CloseDate).toLocaleDateString() : 'No close date';
                summary += `${index + 1}. ${opp.Name || 'Unnamed Opportunity'}\n`;
                summary += `   - Stage: ${stage}\n`;
                summary += `   - Amount: ${amount}\n`;
                summary += `   - Close Date: ${closeDate}\n`;
                if (opp.Probability) summary += `   - Probability: ${opp.Probability}%\n`;
                summary += `\n`;
              });
            }
            
            // Opportunity History List
            if (opportunityHistory.length > 0) {
              summary += `**Opportunity History (${opportunityHistory.length} records):**\n`;
              opportunityHistory.slice(0, 20).forEach((hist, index) => {
                const date = hist.CreatedDate ? new Date(hist.CreatedDate).toLocaleDateString() : 'Unknown date';
                const oppName = hist.Opportunity?.Name || hist.OpportunityId || 'Unknown Opportunity';
                const stage = hist.StageName || 'Unknown stage';
                const amount = hist.Amount ? `$${(hist.Amount / 1000).toFixed(0)}K` : 'No amount';
                summary += `${index + 1}. ${oppName}\n`;
                summary += `   - Stage: ${stage}\n`;
                summary += `   - Amount: ${amount}\n`;
                summary += `   - Date: ${date}\n`;
                if (hist.Probability) summary += `   - Probability: ${hist.Probability}%\n`;
                summary += `\n`;
              });
              if (opportunityHistory.length > 20) {
                summary += `... and ${opportunityHistory.length - 20} more history records\n\n`;
              }
            }
            
            // Contacts List
            if (contacts.length > 0) {
              summary += `**Contacts (${contacts.length}):**\n`;
              contacts.forEach((contact, index) => {
                const name = `${contact.FirstName || ''} ${contact.LastName || ''}`.trim() || 'Unnamed Contact';
                summary += `${index + 1}. ${name}\n`;
                if (contact.Title) summary += `   - Title: ${contact.Title}\n`;
                if (contact.Email) summary += `   - Email: ${contact.Email}\n`;
                if (contact.Phone) summary += `   - Phone: ${contact.Phone}\n`;
                summary += `\n`;
              });
            }

          return {
            message: summary,
            result: {
              account: accountData,
              opportunities: opportunitiesData,
              opportunityHistory: opportunityHistoryData,
              contacts: contactsData,
              selectedOrg: usernameOrAlias || null,
              selectedAccountId: accountId
            },
            intent: 'query',
            confidence: 'high',
            selectedOrg: usernameOrAlias || null,
            selectedAccountId: accountId || null
          };
        }
      } catch (error) {
        console.error('Error fetching complete account details:', error);
        // Fall through to normal LLM processing
      }
    }

    const result = await chat.sendMessage(message);
    const response = result.response;
    const functionCalls = response.functionCalls();
    
    if (functionCalls && functionCalls.length > 0) {
      const functionCall = functionCalls[0];
      let functionResult;
      
      try {
        // Merge selected org context into function args if not already specified
        const functionArgs = { ...(functionCall.args || {}) };
        
        // If a selected org is provided and the function accepts usernameOrAlias, use it
        // unless the user explicitly specified a different org in their request
        if (usernameOrAlias && !functionArgs.usernameOrAlias) {
          // Only auto-inject for operations that use orgs
          const orgOperations = ['query', 'deploy', 'retrieve', 'run_tests', 'open_org', 'assign_permission_set', 'resume_operation'];
          if (orgOperations.includes(functionCall.name)) {
            functionArgs.usernameOrAlias = usernameOrAlias;
          }
        }

        // Auto-inject accountId into queries when account is selected
        // When account is selected, automatically use account-specific queries
        const messageLower = message.toLowerCase();
        const isAccountSpecificRequest = accountId && (
          messageLower.includes('this account') ||
          messageLower.includes('selected account') ||
          messageLower.includes('account details') ||
          messageLower.includes('account summary') ||
          messageLower.includes('show me account') ||
          messageLower.includes('opportunity history') ||
          (messageLower.includes('opportunities') && !messageLower.includes('other')) ||
          (messageLower.includes('contacts') && !messageLower.includes('other'))
        );
        
        if (isAccountSpecificRequest && functionCall.name === 'query' && functionArgs.query) {
          const query = functionArgs.query.toUpperCase();
          // Check if query is for Contacts, Opportunities, or OpportunityHistory
          const isContactQuery = query.includes('FROM CONTACT');
          const isOpportunityQuery = query.includes('FROM OPPORTUNITY') && !query.includes('FROM OPPORTUNITYHISTORY');
          const isOpportunityHistoryQuery = query.includes('FROM OPPORTUNITYHISTORY');
          
          // For OpportunityHistory when account is selected, ALWAYS use the exact format
          if (isOpportunityHistoryQuery) {
            // Replace with the exact query format provided by user
            functionArgs.query = `SELECT Id, OpportunityId, Opportunity.Name, Opportunity.AccountId, Opportunity.Account.Name, StageName, Amount, ExpectedRevenue, CloseDate, Probability, CreatedDate FROM OpportunityHistory WHERE Opportunity.AccountId = '${accountId}' ORDER BY OpportunityId, CreatedDate DESC`;
          }
          // For Contacts and Opportunities, inject AccountId filter if not already present
          else if ((isContactQuery || isOpportunityQuery) && !query.includes('ACCOUNTID')) {
            // Inject AccountId filter
            if (query.includes('WHERE')) {
              // Add to existing WHERE clause
              functionArgs.query = functionArgs.query.replace(/WHERE/gi, `WHERE AccountId = '${accountId}' AND`);
            } else {
              // Add new WHERE clause
              const orderByMatch = functionArgs.query.match(/\sORDER\s+BY/gi);
              const limitMatch = functionArgs.query.match(/\sLIMIT\s+/gi);
              
              if (orderByMatch) {
                functionArgs.query = functionArgs.query.replace(/\sORDER\s+BY/gi, ` WHERE AccountId = '${accountId}' ORDER BY`);
              } else if (limitMatch) {
                functionArgs.query = functionArgs.query.replace(/\sLIMIT\s+/gi, ` WHERE AccountId = '${accountId}' LIMIT `);
              } else {
                functionArgs.query += ` WHERE AccountId = '${accountId}'`;
              }
            }
          }
        }
        
        functionResult = await executeSalesforceFunction(
          functionCall.name,
          functionArgs,
          usernameOrAlias,
          sfService
        );
        
        // Add selected org info to result for context
        if (usernameOrAlias && functionResult) {
          functionResult.selectedOrg = usernameOrAlias;
        }
        // Add selected account info to result for context
        if (accountId && functionResult) {
          functionResult.selectedAccountId = accountId;
        }
      } catch (error) {
        functionResult = { error: error.message, selectedOrg: usernameOrAlias || null, selectedAccountId: accountId || null };
      }

      try {
        // Add context about selected org and account to function result for LLM awareness
        const enrichedResult = {
          ...functionResult,
          ...(usernameOrAlias || accountId ? { 
            _context: { 
              ...(usernameOrAlias ? { selectedOrg: usernameOrAlias } : {}),
              ...(accountId ? { selectedAccountId: accountId } : {})
            } 
          } : {})
        };
        
        const finalResult = await chat.sendMessage([{
          functionResponse: {
            name: functionCall.name,
            response: enrichedResult
          }
        }]);
        
        let responseMessage = finalResult.response.text();
        
        // If response is empty or too short, generate a meaningful message from the result
        if (!responseMessage || responseMessage.trim().length < 10 || responseMessage.toLowerCase().includes('command executed successfully') || responseMessage.toLowerCase().includes('operation completed')) {
          if (functionResult.error) {
            responseMessage = `Error: ${functionResult.error}`;
          } else if (functionCall.name === 'query' && functionResult.records) {
            const recordCount = functionResult.totalSize || functionResult.records.length;
            if (recordCount > 0) {
              // Check if this is an account query and we have account data
              const query = (functionCall.args?.query || '').toUpperCase();
              const firstRecord = functionResult.records[0];
              if (query.includes('FROM ACCOUNT') && firstRecord && firstRecord.attributes && firstRecord.attributes.type === 'Account') {
                // This is an account query - provide a helpful message
                const account = firstRecord;
                responseMessage = `Account Details for ${account.Name || 'Unknown Account'}:\n\n`;
                if (account.Industry) responseMessage += `Industry: ${account.Industry}\n`;
                if (account.Type) responseMessage += `Type: ${account.Type}\n`;
                if (account.Phone) responseMessage += `Phone: ${account.Phone}\n`;
                if (account.Website) responseMessage += `Website: ${account.Website}\n`;
                if (account.AnnualRevenue) responseMessage += `Annual Revenue: $${account.AnnualRevenue.toLocaleString()}\n`;
                if (account.BillingAddress) {
                  const addr = account.BillingAddress;
                  const addressParts = [
                    addr.street,
                    [addr.city, addr.state, addr.postalCode].filter(Boolean).join(', '),
                    addr.country
                  ].filter(Boolean);
                  if (addressParts.length > 0) {
                    responseMessage += `\nAddress: ${addressParts.join(' • ')}\n`;
                  }
                }
              } else if (query.includes('FROM LEAD') && firstRecord && firstRecord.attributes && firstRecord.attributes.type === 'Lead') {
                // This is a lead query - format with quiet lead detection
                const leads = functionResult.records || [];
                const totalLeads = functionResult.totalSize || leads.length;
                const isAllLeads = query.includes('LIMIT 100') || query.includes('LIMIT 200') || message.toLowerCase().includes('all leads');
                const now = new Date();
                const quietLeads = [];
                const activeLeads = [];
                
                leads.forEach(lead => {
                  let daysSinceActivity = null;
                  if (lead.LastActivityDate) {
                    const lastActivity = new Date(lead.LastActivityDate);
                    daysSinceActivity = Math.floor((now - lastActivity) / (1000 * 60 * 60 * 24));
                  }
                  
                  const isQuiet = !lead.LastActivityDate || (daysSinceActivity && daysSinceActivity > 7);
                  
                  if (isQuiet) {
                    quietLeads.push({ ...lead, daysSinceActivity });
                  } else {
                    activeLeads.push(lead);
                  }
                });
                
                let leadSummary = `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
                leadSummary += `📋 **LEAD SUMMARY**\n`;
                leadSummary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
                if (isAllLeads) {
                  leadSummary += `**Showing All Leads:** ${leads.length} of ${totalLeads}\n`;
                } else {
                  leadSummary += `**Showing Latest Leads:** ${leads.length} of ${totalLeads} total leads\n`;
                  if (totalLeads > leads.length) {
                    leadSummary += `💡 To see all leads, ask for "all leads" or "show all leads"\n`;
                  }
                }
                leadSummary += `**Active Leads:** ${activeLeads.length}\n`;
                leadSummary += `**⚠️ Quiet Leads (Need Follow-up):** ${quietLeads.length}\n\n`;
                
                if (quietLeads.length > 0) {
                  leadSummary += `**🔴 QUIET LEADS - ACTION REQUIRED:**\n\n`;
                  quietLeads.forEach((lead, index) => {
                    const leadName = lead.Name || `${lead.FirstName || ''} ${lead.LastName || ''}`.trim() || lead.Company || 'Unnamed Lead';
                    const daysText = lead.daysSinceActivity !== null ? `${lead.daysSinceActivity} days` : 'Never';
                    leadSummary += `${index + 1}. **${leadName}**\n`;
                    if (lead.Company) leadSummary += `   - Company: ${lead.Company}\n`;
                    if (lead.Email) leadSummary += `   - Email: ${lead.Email}\n`;
                    if (lead.Phone) leadSummary += `   - Phone: ${lead.Phone}\n`;
                    if (lead.Status) leadSummary += `   - Status: ${lead.Status}\n`;
                    leadSummary += `   - Days Since Last Activity: ${daysText}\n`;
                    leadSummary += `   - Last Activity: ${lead.LastActivityDate ? new Date(lead.LastActivityDate).toLocaleDateString() : 'No activity'}\n\n`;
                  });
                  
                  leadSummary += `**💡 Follow-up Suggestion:**\n`;
                  if (isAllLeads) {
                    leadSummary += `I've identified ${quietLeads.length} quiet lead${quietLeads.length !== 1 ? 's' : ''} in your leads. Would you like me to generate personalized follow-up emails for these leads? Just say "generate email for [Lead Name]" or "create follow-up email for [Lead Name]".\n\n`;
                  } else {
                    leadSummary += `I've identified ${quietLeads.length} quiet lead${quietLeads.length !== 1 ? 's' : ''} in the ${leads.length} leads shown above. `;
                    if (totalLeads > leads.length) {
                      leadSummary += `Note: Only ${leads.length} latest leads are displayed. There may be more quiet leads in your total ${totalLeads} leads. `;
                    }
                    leadSummary += `Would you like me to:\n`;
                    leadSummary += `• Generate personalized follow-up emails for these quiet leads? Just say "generate email for [Lead Name]" or "create follow-up email for [Lead Name]"\n`;
                    if (totalLeads > leads.length) {
                      leadSummary += `• See more leads? Just say "show all leads" or "show more leads"\n`;
                    }
                    leadSummary += `\n`;
                  }
                }
                
                leadSummary += `**All Leads:**\n`;
                leads.forEach((lead, index) => {
                  const leadName = lead.Name || `${lead.FirstName || ''} ${lead.LastName || ''}`.trim() || lead.Company || 'Unnamed Lead';
                  const isQuiet = quietLeads.some(q => q.Id === lead.Id);
                  leadSummary += `${index + 1}. ${isQuiet ? '🔴 ' : ''}${leadName}\n`;
                  if (lead.Company) leadSummary += `   - Company: ${lead.Company}\n`;
                  if (lead.Email) leadSummary += `   - Email: ${lead.Email}\n`;
                  if (lead.Phone) leadSummary += `   - Phone: ${lead.Phone}\n`;
                  if (lead.Status) leadSummary += `   - Status: ${lead.Status}\n`;
                  if (lead.Industry) leadSummary += `   - Industry: ${lead.Industry}\n`;
                  if (lead.LeadSource) leadSummary += `   - Lead Source: ${lead.LeadSource}\n`;
                  if (lead.LastActivityDate) {
                    leadSummary += `   - Last Activity: ${new Date(lead.LastActivityDate).toLocaleDateString()}\n`;
                  } else {
                    leadSummary += `   - Last Activity: No activity\n`;
                  }
                  leadSummary += `\n`;
                });
                
                leadSummary += `\n**💡 Additional Options:**\n`;
                leadSummary += `Let me know if you'd like to see more leads or filter them by specific criteria!\n\n`;
                
                responseMessage = leadSummary;
              } else {
                responseMessage = `Retrieved ${recordCount} record(s). Data is available in the details section.`;
              }
            } else {
              responseMessage = 'Query executed successfully but returned no records.';
            }
          } else {
            responseMessage = 'Operation completed successfully.';
          }
        }
        
        // Check if user is asking to generate email for a lead
        const messageLower = message.toLowerCase();
        const isEmailRequest = messageLower.includes('generate email') || 
                              messageLower.includes('create email') || 
                              messageLower.includes('follow-up email') ||
                              messageLower.includes('draft email');
        
        if (isEmailRequest && functionCall.name === 'query' && functionResult.records) {
          // Try to find the lead mentioned in the message
          const query = (functionCall.args?.query || '').toUpperCase();
          if (query.includes('FROM LEAD')) {
            const leads = functionResult.records || [];
            // Extract lead name from user message
            const leadNameMatch = message.match(/(?:for|about)\s+([A-Za-z\s]+)/i);
            const requestedLeadName = leadNameMatch ? leadNameMatch[1].trim() : null;
            
            // Find matching lead
            let targetLead = null;
            if (requestedLeadName) {
              targetLead = leads.find(lead => {
                const leadName = lead.Name || `${lead.FirstName || ''} ${lead.LastName || ''}`.trim();
                return leadName.toLowerCase().includes(requestedLeadName.toLowerCase()) || 
                       requestedLeadName.toLowerCase().includes(leadName.toLowerCase());
              });
            }
            
            // If no specific match, use first quiet lead or first lead
            if (!targetLead) {
              const now = new Date();
              targetLead = leads.find(lead => {
                if (!lead.LastActivityDate) return true;
                const lastActivity = new Date(lead.LastActivityDate);
                const daysSince = Math.floor((now - lastActivity) / (1000 * 60 * 60 * 24));
                return daysSince > 7;
              }) || leads[0];
            }
            
            if (targetLead) {
              const leadName = targetLead.Name || `${targetLead.FirstName || ''} ${targetLead.LastName || ''}`.trim() || targetLead.Company || 'Lead';
              const firstName = targetLead.FirstName || leadName.split(' ')[0] || '';
              const company = targetLead.Company || '';
              const email = targetLead.Email || '';
              const status = targetLead.Status || '';
              const industry = targetLead.Industry || '';
              const leadSource = targetLead.LeadSource || '';
              const title = targetLead.Title || '';
              const rating = targetLead.Rating || '';
              
              // Calculate days since last activity
              let daysSinceActivity = null;
              if (targetLead.LastActivityDate) {
                const lastActivity = new Date(targetLead.LastActivityDate);
                daysSinceActivity = Math.floor((new Date() - lastActivity) / (1000 * 60 * 60 * 24));
              }
              
              // Generate simple email using LLM based on lead data
              try {
                const emailGenAI = getGenAI();
                const emailModel = emailGenAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
                
                // Build context from lead data - use actual data from query
                let contextParts = [];
                if (company) contextParts.push(`works at ${company}`);
                if (industry) contextParts.push(`in the ${industry} industry`);
                if (title) contextParts.push(`as ${title}`);
                if (leadSource) contextParts.push(`found us through ${leadSource}`);
                if (status) contextParts.push(`current status: ${status}`);
                
                const contextString = contextParts.length > 0 ? contextParts.join(', ') : '';
                const activityContext = daysSinceActivity !== null 
                  ? `We last connected ${daysSinceActivity} day${daysSinceActivity !== 1 ? 's' : ''} ago.`
                  : `This is a new lead with no previous contact.`;
                
                const emailPrompt = `Write a simple, personalized follow-up email using this lead's actual data:

Lead: ${leadName}${contextString ? ` - ${contextString}` : ''}
${activityContext}

Write a short email (2-3 paragraphs) that:
- Uses their name: ${firstName || leadName.split(' ')[0] || leadName}
${company ? `- Mentions their company: ${company}` : ''}
${industry ? `- References their industry: ${industry}` : ''}
${daysSinceActivity !== null ? `- Acknowledges it's been ${daysSinceActivity} days since last contact` : '- Welcomes them as a new lead'}
- Includes a brief value proposition
- Ends with a simple call-to-action

Format exactly like this:
Subject: [One line subject]

Dear ${firstName || leadName.split(' ')[0] || leadName},

[Paragraph 1: Brief greeting and reference to company/industry if available]
[Paragraph 2: Value proposition or reason for reaching out]
[Paragraph 3: Soft call-to-action]

Best regards,
[Your name]

Keep it simple, personal, and use the actual lead data provided above.`;

                const emailResult = await emailModel.generateContent(emailPrompt);
                const emailText = emailResult.response.text();
                
                responseMessage = `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
                responseMessage += `📧 **FOLLOW-UP EMAIL FOR: ${leadName}**\n`;
                responseMessage += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
                responseMessage += emailText;
                responseMessage += `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
                responseMessage += `**Lead Details:**\n`;
                responseMessage += `• Name: ${leadName}\n`;
                if (company) responseMessage += `• Company: ${company}\n`;
                if (email) responseMessage += `• Email: ${email}\n`;
                if (status) responseMessage += `• Status: ${status}\n`;
                if (daysSinceActivity !== null) {
                  responseMessage += `• Days Since Last Activity: ${daysSinceActivity} days\n`;
                } else {
                  responseMessage += `• Last Activity: Never (New Lead)\n`;
                }
              } catch (emailError) {
                console.error('Error generating email:', emailError);
                responseMessage += `\n\nI encountered an error generating the email. Please try again.`;
              }
            }
          }
        }

        return {
          message: responseMessage,
          result: functionResult,
          intent: functionCall.name,
          confidence: 'high',
          selectedOrg: usernameOrAlias || null,
          selectedAccountId: accountId || null
        };
      } catch (sendError) {
        console.error('Error sending function response:', sendError);
        const resultSummary = functionResult.error 
          ? `Error: ${functionResult.error}`
          : functionResult.totalSize !== undefined
          ? `Found ${functionResult.totalSize} record(s)`
          : functionResult.orgs
          ? `Found ${functionResult.orgs.length} org(s)`
          : 'Operation completed';
        
        return {
          message: `Executed ${functionCall.name}. ${resultSummary}`,
          result: functionResult,
          intent: functionCall.name,
          confidence: 'high',
          selectedOrg: usernameOrAlias || null,
          selectedAccountId: accountId || null
        };
      }
    }

    const text = response.text();
    return {
      message: text,
      result: null,
      intent: 'conversation',
      confidence: 'medium',
      selectedOrg: usernameOrAlias || null,
      selectedAccountId: accountId || null
    };
  } catch (error) {
    console.error('Agent Error:', error);
    
    if (error.message && error.message.includes('GOOGLE_AI_API_KEY')) {
      const fallback = fallbackIntentAnalysis(message);
      return {
        message: `API key not configured. Using fallback pattern matching. Please set GOOGLE_AI_API_KEY in your .env file. Get a free key from: https://aistudio.google.com/app/apikey`,
        result: null,
        intent: fallback.intent,
        confidence: 'low'
      };
    }
    
    if (error.message && (error.message.includes('403') || error.message.includes('Forbidden') || error.message.includes('unregistered callers'))) {
      const fallback = fallbackIntentAnalysis(message);
      return {
        message: `Invalid or missing API key. Using fallback pattern matching. Please check your GOOGLE_AI_API_KEY in .env file. Get a free key from: https://aistudio.google.com/app/apikey`,
        result: null,
        intent: fallback.intent,
        confidence: 'low'
      };
    }
    
    const fallback = fallbackIntentAnalysis(message);
    return {
      message: `I encountered an error: ${error.message}. Using fallback pattern matching.`,
      result: null,
      intent: fallback.intent,
      confidence: 'low'
    };
  }
}

function fallbackIntentAnalysis(message) {
  const msg = message.toLowerCase();
  
  if (msg.includes('list') && (msg.includes('org') || msg.includes('organization'))) {
    return {
      intent: 'list_orgs',
      parameters: {},
      confidence: 'medium'
    };
  }
  
  if (msg.includes('query') || msg.includes('select') || msg.includes('fetch')) {
    const queryMatch = message.match(/select\s+[\w\s,.*]+\s+from\s+\w+/i);
    const query = queryMatch ? queryMatch[0] : null;
    
    return {
      intent: 'query',
      parameters: {
        query: query || 'SELECT Id, Name FROM Account LIMIT 5'
      },
      confidence: 'medium'
    };
  }
  
  // Handle opportunity history requests
  if ((msg.includes('opportunity') || msg.includes('opp')) && (msg.includes('history') || msg.includes('field history'))) {
    // Check if user specified a particular opportunity ID
    const oppIdMatch = message.match(/006[a-zA-Z0-9]{15}|0[a-zA-Z0-9]{14,17}/i);
    if (oppIdMatch) {
      return {
        intent: 'query',
        parameters: {
          query: `SELECT Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name, OpportunityId, Opportunity.Name FROM OpportunityFieldHistory WHERE OpportunityId = '${oppIdMatch[0]}' ORDER BY CreatedDate DESC LIMIT 50`
        },
        confidence: 'high'
      };
    }
    
    return {
      intent: 'query',
      parameters: {
        query: 'SELECT Id, Field, OldValue, NewValue, CreatedDate, CreatedBy.Name, OpportunityId, Opportunity.Name FROM OpportunityFieldHistory ORDER BY CreatedDate DESC LIMIT 50'
      },
      confidence: 'high'
    };
  }
  
  if (msg.includes('test') || msg.includes('run test')) {
    const testLevel = msg.includes('all') ? 'RunAllTestsInOrg' : 'RunLocalTests';
    return {
      intent: 'run_tests',
      parameters: {
        testLevel
      },
      confidence: 'medium'
    };
  }
  
  if (msg.includes('deploy')) {
    const pathMatch = message.match(/force-app[\/\w-]+/i);
    return {
      intent: 'deploy',
      parameters: {
        sourceDir: pathMatch ? pathMatch[0] : undefined
      },
      confidence: 'medium'
    };
  }
  
  if (msg.includes('retrieve')) {
    return {
      intent: 'retrieve',
      parameters: {},
      confidence: 'medium'
    };
  }
  
  if (msg.includes('create') && msg.includes('scratch')) {
    return {
      intent: 'create_scratch_org',
      parameters: {},
      confidence: 'medium'
    };
  }
  
  if (msg.includes('delete') && msg.includes('org')) {
    return {
      intent: 'delete_org',
      parameters: {},
      confidence: 'medium'
    };
  }
  
  if (msg.includes('open') && msg.includes('org')) {
    return {
      intent: 'open_org',
      parameters: {},
      confidence: 'medium'
    };
  }
  
  if (msg.includes('permission') || msg.includes('permset')) {
    return {
      intent: 'assign_permission_set',
      parameters: {},
      confidence: 'medium'
    };
  }
  
  if (msg.includes('snapshot')) {
    return {
      intent: 'create_snapshot',
      parameters: {},
      confidence: 'medium'
    };
  }
  
  return {
    intent: 'unknown',
    parameters: {},
    confidence: 'low'
  };
}



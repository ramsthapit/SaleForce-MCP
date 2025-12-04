import { Org, ConfigAggregator } from '@salesforce/core';
import { spawn } from 'child_process';

async function runCLI(args) {
  return new Promise((resolve, reject) => {
    const process = spawn('sf', args);
    let stdout = '';
    let stderr = '';

    process.stdout.on('data', (data) => stdout += data.toString());
    process.stderr.on('data', (data) => stderr += data.toString());

    process.on('close', () => {
      try {
        const result = JSON.parse(stdout.trim());
        if (result.status === 1) {
          reject(new Error(result.message || 'Command failed'));
        } else {
          resolve(result);
        }
      } catch {
        reject(new Error(stderr || 'Command failed'));
      }
    });

    process.on('error', (err) => reject(new Error(`CLI error: ${err.message}`)));
  });
}

async function getDefaultOrg() {
  try {
    const aggregator = await ConfigAggregator.create();
    const targetOrg = aggregator.getInfo('target-org')?.value;
    if (targetOrg) return targetOrg;
    
    const orgs = await listOrgs();
    if (orgs.length > 0) {
      const defaultOrg = orgs.find(org => org.isDefaultUsername);
      return defaultOrg?.username || orgs[0].username;
    }
    return null;
  } catch {
    return null;
  }
}

async function listOrgs() {
  const result = await runCLI(['org', 'list', '--json']);
  return [
    ...(result.result?.nonScratchOrgs || []),
    ...(result.result?.scratchOrgs || []),
    ...(result.result?.sandboxes || []),
    ...(result.result?.other || [])
  ];
}

async function getConnection(usernameOrAlias) {
  const org = usernameOrAlias || await getDefaultOrg();
  if (!org) throw new Error('No org found. Run: sf org login web');
  
  const orgInstance = await Org.create({ aliasOrUsername: org });
  return orgInstance.getConnection();
}

export default {
  listOrgs,

  async query(soql, usernameOrAlias, useToolingApi = false) {
    const conn = await getConnection(usernameOrAlias);
    return useToolingApi ? conn.tooling.query(soql) : conn.query(soql);
  },

  async deploy(sourceDir, manifest, usernameOrAlias, options = {}) {
    const org = usernameOrAlias || await getDefaultOrg();
    if (!org) throw new Error('No org found');
    
    const args = ['project', 'deploy', 'start', '--target-org', org, '--json'];
    if (sourceDir) args.push('--source-dir', sourceDir);
    if (manifest) args.push('--manifest', manifest);
    if (options.apexTests?.length) args.push('--tests', options.apexTests.join(','));
    if (options.testLevel) args.push('--test-level', options.testLevel);
    
    return runCLI(args);
  },

  async retrieve(sourceDir, manifest, metadata, usernameOrAlias) {
    const org = usernameOrAlias || await getDefaultOrg();
    if (!org) throw new Error('No org found');
    
    const args = ['project', 'retrieve', 'start', '--target-org', org, '--json'];
    if (sourceDir) args.push('--source-dir', sourceDir);
    if (manifest) args.push('--manifest', manifest);
    if (metadata) args.push('--metadata', metadata);
    
    return runCLI(args);
  },

  async runTests(testLevel, classNames, usernameOrAlias, options = {}) {
    const org = usernameOrAlias || await getDefaultOrg();
    if (!org) throw new Error('No org found');
    
    const args = ['apex', 'run', 'test', '--target-org', org, '--test-level', testLevel, '--json'];
    if (classNames?.length) args.push('--class-names', classNames.join(','));
    if (options.codeCoverage) args.push('--code-coverage');
    if (options.async) args.push('--async');
    if (options.suiteName) args.push('--suite-names', options.suiteName);
    
    return runCLI(args);
  },

  async createScratchOrg(options = {}) {
    const args = ['org', 'create', 'scratch', '--json'];
    if (options.alias) args.push('--alias', options.alias);
    if (options.definitionFile) args.push('--definition-file', options.definitionFile);
    if (options.duration) args.push('--duration-days', options.duration.toString());
    if (options.setDefault) args.push('--set-default');
    if (options.orgName) args.push('--name', options.orgName);
    if (options.description) args.push('--description', options.description);
    if (options.devHub) args.push('--target-dev-hub', options.devHub);
    if (options.snapshot) args.push('--snapshot', options.snapshot);
    if (options.sourceOrg) args.push('--source-org', options.sourceOrg);
    if (options.async) args.push('--async');
    if (options.wait) args.push('--wait', options.wait.toString());
    
    return runCLI(args);
  },

  async deleteOrg(usernameOrAlias) {
    if (!usernameOrAlias) throw new Error('Username or alias required');
    const args = ['org', 'delete', '--target-org', usernameOrAlias, '--no-prompt', '--json'];
    return runCLI(args);
  },

  async openOrg(usernameOrAlias, filePath) {
    const org = usernameOrAlias || await getDefaultOrg();
    if (!org) throw new Error('No org found');
    
    const args = ['org', 'open', '--target-org', org, '--json'];
    if (filePath) args.push('--path', filePath);
    
    return runCLI(args);
  },

  async assignPermissionSet(permissionSetName, usernameOrAlias, onBehalfOf) {
    const org = usernameOrAlias || await getDefaultOrg();
    if (!org) throw new Error('No org found');
    if (!permissionSetName) throw new Error('Permission set name required');
    
    const args = ['org', 'assign', 'permset', '--name', permissionSetName, '--target-org', org, '--json'];
    if (onBehalfOf) args.push('--on-behalf-of', onBehalfOf);
    
    return runCLI(args);
  },

  async createOrgSnapshot(name, sourceOrg, devHub, description) {
    if (!name) throw new Error('Snapshot name required');
    if (!sourceOrg) throw new Error('Source org required');
    if (!devHub) throw new Error('DevHub required');
    
    const args = ['org', 'create', 'snapshot', '--snapshot', name, '--source-org', sourceOrg, '--target-dev-hub', devHub, '--json'];
    if (description) args.push('--description', description);
    
    return runCLI(args);
  },

  async resumeOperation(jobId, usernameOrAlias, wait) {
    if (!jobId) throw new Error('Job ID required');
    
    const args = ['project', 'resume', '--job-id', jobId, '--json'];
    if (usernameOrAlias) args.push('--target-org', usernameOrAlias);
    if (wait) args.push('--wait', wait.toString());
    
    return runCLI(args);
  },

  async getUsername(defaultTargetOrg = false, defaultDevHub = false) {
    const args = ['org', 'display', '--json'];
    if (defaultTargetOrg) args.push('--target-org', 'default');
    if (defaultDevHub) args.push('--target-dev-hub', 'default');
    
    return runCLI(args);
  },

  getDefaultOrg
};

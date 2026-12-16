import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { verifySkills } from './plugin-skills.mjs';

const dist = path.resolve('dist');
fs.mkdirSync(dist, { recursive: true });
const stage = fs.mkdtempSync(path.join(dist, 'package-'));
const runtime = path.join(stage, 'runtime');
const version = JSON.parse(fs.readFileSync('apps/desktop/package.json', 'utf8')).version;

function includeRuntime(file) {
  const relative = path.relative(runtime, file).split(path.sep).join('/');
  if (relative === '') return true;
  if (relative === 'node_modules') return true;
  if (!relative.startsWith('node_modules/')) return false;
  if (/(^|\/)node_modules\/@hygiene\/(ci|verifier|skills)(\/|$)/.test(relative)) {
    throw new Error('Unexpected automation dependency in desktop runtime: ' + relative);
  }
  if (relative.split('/').some((part) => part.startsWith('.'))) return false;
  if (/^node_modules\/@hygiene\/[^/]+\/(src|tests|tsconfig\.json|README\.md)$/.test(relative)) return false;
  if (/^node_modules\/@ast-grep\/cli-[^/]+\/sg(\.exe)?$/.test(relative)) return false;
  if (file.endsWith('.map') || file.endsWith('.d.ts')) return false;
  if (fs.lstatSync(file).isSymbolicLink()) throw new Error(`Unexpected runtime link: ${file}`);
  return true;
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function assemble(name, catalog, manifest) {
  const root = path.join(stage, name);
  const folder = path.join(root, 'plugins', name);
  const native = name === 'antigravity-plugin';
  const source = path.join('plugins', native ? 'agent-plugin' : name);
  const metadata = JSON.parse(fs.readFileSync(path.join(source, manifest), 'utf8'));
  if (metadata.version !== version) throw new Error(`Version mismatch for ${name}`);
  if (native) {
    // agy 1.5.31 validates portable MCP definitions but can ignore them at install time.
    const { mcpServers } = JSON.parse(fs.readFileSync(path.join(source, 'mcp.json'), 'utf8'));
    const { command, args } = mcpServers.hygiene;
    fs.mkdirSync(folder, { recursive: true });
    writeJson(path.join(folder, 'plugin.json'), {
      $schema: 'https://antigravity.google/schemas/v1/plugin.json',
      name: metadata.name, version, description: metadata.description,
    });
    writeJson(path.join(folder, 'mcp_config.json'), { mcpServers: { hygiene: { command, args } } });
  } else {
    fs.cpSync(path.join('plugins/marketplace', catalog), path.join(root, catalog), { recursive: true });
    for (const item of [manifest, name === 'agent-plugin' ? 'mcp.json' : '.mcp.json']) {
      fs.cpSync(path.join(source, item), path.join(folder, item), { recursive: true });
    }
  }
  const skills = path.join(folder, 'skills');
  fs.cpSync(path.join(source, 'skills'), skills, { recursive: true });
  verifySkills(skills);
  fs.cpSync(runtime, path.join(folder, 'runtime'), { recursive: true, filter: includeRuntime });
  fs.copyFileSync('LICENSE', path.join(folder, 'LICENSE'));
  fs.copyFileSync('docs/desktop-install.md', path.join(root, 'README.md'));
  const windows = process.platform === 'win32';
  const suffix = windows ? 'zip' : 'tar.gz';
  const archive = `hygiene-${name}-${version}-${process.platform}-${process.arch}.${suffix}`;
  const output = path.join(dist, archive);
  execFileSync('tar', [windows ? '-acf' : '-czf', output, '-C', root, '.']);
  const hash = createHash('sha256').update(fs.readFileSync(output)).digest('hex');
  console.log(`${archive}  sha256 ${hash}`);
  return `${hash}  ${archive}\n`;
}

try {
  // Use pnpm's production lock graph and build for the current native ast-grep platform.
  execFileSync(process.execPath, [
    process.env.npm_execpath, '--filter', '@hygiene/desktop', '--prod',
    '--config.inject-workspace-packages=true', '--config.node-linker=hoisted',
    'deploy', '--offline', path.relative(process.cwd(), runtime),
  ], { stdio: 'inherit' });
  const sums = [
    assemble('agent-plugin', '.agents', 'plugin.json'),
    assemble('claude-code-plugin', '.claude-plugin', '.claude-plugin/plugin.json'),
    assemble('antigravity-plugin', null, 'plugin.json'),
  ];
  fs.writeFileSync(path.join(dist, 'SHA256SUMS'), sums.join(''));
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}

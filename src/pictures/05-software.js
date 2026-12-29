/* Pictures for chapter 5. */
Object.assign(window.VIS = window.VIS || {}, {
'software/os': { type: 'flow', cap: 'Why sudo echo hi > /etc/motd fails', nodes: [['Your shell', 'runs as student'], ['sudo', 'becomes root'], ['echo hi', 'runs as root'], ['/etc/motd', 'only root may write']], steps: [
  { at: [0], say: 'Your shell reads the whole line before anything runs, and it sees the <code>&gt;</code>.' },
  { go: [0, 3], msg: 'open the file', bad: true, say: 'The redirection is the shell\'s own job. The shell is still you, so the answer is <b>Permission denied</b>. <code>sudo</code> was never started.' },
  { go: [0, 1], msg: 'sudo tee', say: 'The cure: let a program open the file, and run that program with sudo. <code>tee</code> does exactly this.' },
  { go: [1, 3], msg: 'hi', say: '<code>echo hi | sudo tee /etc/motd</code>: now it is root who opens the file, and it works.' }] },
'software/apt': { type: 'flow', cap: 'What update and install really do', nodes: [['Repository', 'on the internet'], ['Catalogue', 'on your disk'], ['apt', 'decides'], ['Your system', 'programs']], steps: [
  { go: [0, 1], msg: 'apt update', say: '<code>apt update</code> copies the newest catalogue to your disk. No program has changed.' },
  { go: [2, 1], msg: 'tree?', say: '<code>apt install tree</code> looks in the catalogue on your disk: which version, and what does it need?' },
  { go: [0, 2], msg: 'tree.deb', say: 'Then it downloads the package and all missing dependencies, and checks the signatures.' },
  { go: [2, 3], msg: 'dpkg', say: 'Finally it calls <code>dpkg</code> to unpack them in the right order.' },
  { at: [1], bad: true, say: 'With an old catalogue, apt asks for a version that the server has already replaced: "404 Not Found". That is why update comes first.' }] },
'software/dpkg': { type: 'stack', cap: 'Two directions, two letters', cols: [
  { t: 'Packages', items: ['coreutils', 'bash', 'tree'] },
  { t: 'Files on the disk', items: ['/usr/bin/ls', '/usr/bin/cp', '/usr/bin/bash', '/usr/bin/tree'] }], steps: [
  { hi: ['coreutils', '/usr/bin/ls', '/usr/bin/cp'], say: '<code>dpkg -L coreutils</code> starts at the package and lists its files.' },
  { hi: ['/usr/bin/bash', 'bash'], say: '<code>dpkg -S /usr/bin/bash</code> starts at the file and finds the package.' },
  { hi: ['tree'], off: ['/usr/bin/tree'], say: 'After <code>apt remove tree</code> the files are gone, but dpkg still remembers the package if settings are left (<code>rc</code> in the list).' }] }
});

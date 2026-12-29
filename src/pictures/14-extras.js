/* Pictures for chapter 14. */
Object.assign(window.VIS = window.VIS || {}, {
'extras/git': { type: 'flow', cap: 'Where is my change?', nodes: [['Working folder', 'you edit here'], ['Staging area', 'chosen'], ['Repository', 'saved'], ['Remote', 'GitHub, GitLab']], steps: [
  { at: [0], say: 'You edit <code>app.py</code>. The change is only in your folder.' },
  { go: [0, 1], msg: 'git add', say: '<code>git add app.py</code> chooses it for the next save point.' },
  { go: [1, 2], msg: 'git commit', say: '<code>git commit</code> saves everything that was chosen, with a message and a number.' },
  { go: [2, 3], msg: 'git push', say: '<code>git push</code> sends your new commits to the server. Now others can see them.' },
  { go: [3, 2], msg: 'git pull', say: 'And <code>git pull</code> brings you what they have done.' },
  { go: [2, 0], msg: 'git restore', say: '<code>git restore app.py</code> goes back to the saved version. What you had typed since then is lost.' }] },
'extras/hw': { type: 'stack', cap: 'Who answers when you ask?', cols: [
  { t: 'You type', items: ['lscpu', 'free -h', 'lsblk', 'dmidecode'] }, { t: 'It reads', items: ['/proc/cpuinfo', '/proc/meminfo', '/sys/block', 'BIOS tables'] }, { t: 'About', items: ['Processor', 'Memory', 'Disks', 'Mainboard'] }], steps: [
  { hi: ['lscpu', '/proc/cpuinfo', 'Processor'], say: '<code>lscpu</code> makes a neat table out of what the kernel shows in <code>/proc</code>.' },
  { hi: ['free -h', '/proc/meminfo', 'Memory'], say: 'The same for the memory. <code>cat /proc/meminfo</code> gives you the raw numbers.' },
  { hi: ['lsblk', '/sys/block', 'Disks'], say: 'Disks and their parts are listed in <code>/sys</code>.' },
  { hi: ['dmidecode', 'BIOS tables', 'Mainboard'], say: 'The maker and the serial number come from the BIOS. Only root may read that.' }] },
'extras/ps1': { type: 'cmd', cap: "PS1='[\\A] \\u@\\h:\\w\\$ '", parts: [
  ['[\\A]', 'the time, here <code>[10:30]</code>. The brackets are ordinary text.', 'time'], ['\\u', 'your user name: <code>student</code>.', 'user'], ['@', 'ordinary text.', 'text'],
  ['\\h', 'the name of the machine: <code>linuxlab</code>. Useful when you work on several.', 'host'], [':', 'ordinary text.', 'text'], ['\\w', 'the folder: <code>~/docs</code>. It is worked out again for every prompt.', 'folder'],
  ['\\$', '<code>$</code> for you and <code>#</code> for root: a warning that every command has full power.', 'who']] },
'extras/storage': { type: 'stack', cap: 'How RAID 5 survives a broken disk', cols: [
  { t: 'Disk 1', items: ['A1', 'B1', 'Parity C'] }, { t: 'Disk 2', items: ['A2', 'Parity B', 'C1'] }, { t: 'Disk 3', items: ['Parity A', 'B2', 'C2'] }], steps: [
  { hi: ['A1', 'A2'], say: 'A file is cut into pieces that go to different disks. Reading from two disks at once is faster.' },
  { hi: ['Parity A', 'Parity B', 'Parity C'], say: 'For each row there is a check value. It lies on a different disk each time.' },
  { off: ['A2', 'Parity B', 'C1'], say: 'Disk 2 breaks. Three pieces are missing.' },
  { off: ['A2', 'Parity B', 'C1'], hi: ['A1', 'Parity A'], say: '<code>A2</code> can be calculated from <code>A1</code> and the parity, as in 3 + ? = 8. The system keeps running.' },
  { hi: ['A2', 'Parity B', 'C1'], say: 'You put in a new disk, and everything is calculated again. If a second disk had failed before that, all would be lost.' }] }
});

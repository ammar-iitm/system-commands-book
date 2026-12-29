/* Pictures for chapter 1. The shapes are explained in src/lib/visuals.js. */
Object.assign(window.VIS = window.VIS || {}, {
'essentials/what': { type: 'flow', cap: 'What happens when you type a command', nodes: ['You', ['Terminal', 'the window'], ['Shell', 'bash'], ['Kernel', 'Linux'], ['Disk', 'hardware']], steps: [
  { at: [0], say: 'You want to know what is in your folder, so you type <code>ls</code> and press Enter.' },
  { go: [1, 2], msg: 'ls', say: 'The terminal does not understand <code>ls</code>. It only passes your keys on to the shell.' },
  { at: [2], say: 'The shell reads the line, finds a program called <code>ls</code> on the disk, and starts it.' },
  { go: [2, 4], msg: 'read folder', say: 'A program may not touch the disk by itself. It asks the kernel, and the kernel reads the disk.' },
  { go: [4, 1], msg: 'names', say: 'The names travel back the same way, and the terminal draws them as text.' },
  { at: [0, 1, 2], say: 'The shell prints a new prompt. It is ready for your next order.' }] },
'essentials/anatomy': { type: 'cmd', cap: 'Press each part to see its job', parts: [
  ['ls', 'is the <b>command</b>: the program to run. It always comes first.', 'command'],
  ['-l', 'is a <b>short option</b>: one hyphen, one letter. It changes how <code>ls</code> shows its answer.', 'option'],
  ['--all', 'is a <b>long option</b>: two hyphens and a whole word. <code>-a</code> is the short way to say it.', 'option'],
  ['docs', 'is an <b>argument</b>: the thing to work on. Leave it out and <code>ls</code> uses the folder you are in.', 'argument']] },
'essentials/fs': { type: 'tree', cap: 'Watch where you are standing', root: '/home', open: ['/home', '/home/student', '/home/student/docs', '/home/student/projects'], only: ['/home/student/docs', '/home/student/projects'], steps: [
  { cmd: 'pwd', say: 'You start in your home folder. <code>pwd</code> prints the full path to it, starting from the root <code>/</code>.' },
  { cmd: 'cd docs', say: 'A relative path: from here, go into <code>docs</code>. This works only because <code>docs</code> is right below you.' },
  { cmd: 'cd ../projects', say: '<code>..</code> means one folder up. So: go up to <code>student</code>, then down into <code>projects</code>.' },
  { cmd: 'cd /home', say: 'This path starts with <code>/</code>, so it is absolute. Where you were standing does not matter.' },
  { cmd: 'cd ~', say: '<code>~</code> is short for your home folder. It brings you back from anywhere.' }] },
'essentials/files': { type: 'tree', cap: 'Every command changes the tree', only: ['/home/student/fruits.txt', '/home/student/trip'], open: ['/home/student/trip', '/home/student/trip/photos'], steps: [
  { cmd: 'mkdir -p trip/photos', say: '<code>mkdir</code> makes a folder. With <code>-p</code> it also makes any missing folder on the way.' },
  { cmd: 'touch trip/plan.txt', say: '<code>touch</code> creates an empty file.' },
  { cmd: 'cp fruits.txt trip/', say: '<code>cp</code> copies. The original <code>fruits.txt</code> is still in its place.' },
  { cmd: 'mv trip/plan.txt trip/ideas.txt', say: '<code>mv</code> moves. Within the same folder, moving a file is how you rename it.' },
  { cmd: 'rm trip/fruits.txt', say: '<code>rm</code> removes a file at once. There is no recycle bin.' },
  { cmd: 'rm -r trip', say: 'A folder needs <code>-r</code>, which means: this folder and everything inside it.' }] },
'essentials/view': { type: 'match', cap: 'Which lines of fruits.txt does each command show?', glob: true, label: 'Command', lines: ['1 apple', '2 banana', '3 cherry', '4 apple', '5 date', '6 banana', '7 apple', '8 elderberry', '9 fig'], steps: [
  { p: '*', show: 'cat fruits.txt', say: '<code>cat</code> prints the whole file. Fine for nine lines, painful for nine thousand.' },
  { p: '[1-3] *', show: 'head -n 3 fruits.txt', say: '<code>head</code> shows the first lines. Good for a quick look at what kind of file it is.' },
  { p: '[89] *', show: 'tail -n 2 fruits.txt', say: '<code>tail</code> shows the last lines. That is where new entries of a log file appear.' },
  { p: '[3-5] *', show: 'head -n 5 fruits.txt | tail -n 3', say: 'Joined, they cut out the middle: take the first five, then the last three of those.' }] },
'essentials/help': { type: 'flow', cap: 'Where to look, from quick to thorough', nodes: [['type', 'what is it?'], ['--help', 'a short list'], ['man', 'the full manual'], ['apropos', 'I forgot the name']], steps: [
  { at: [0], say: 'First find out what kind of command it is. Built-in commands such as <code>cd</code> have their help in <code>help cd</code>.' },
  { at: [1], say: '<code>cp --help</code> prints a list of options and returns you to the prompt. Usually this is enough.' },
  { at: [2], say: '<code>man cp</code> opens the manual page. Press <kbd>/</kbd> to search in it and <kbd>q</kbd> to leave.' },
  { at: [3], say: 'You know what you want but not what it is called? <code>apropos copy</code> searches all the short descriptions.' }] },
'essentials/alias': { type: 'flow', cap: 'You type ll. Where does the shell look?', nodes: [['Alias?', 'your short names'], ['Function?', 'your own'], ['Built-in?', 'inside bash'], ['PATH', 'folders on disk'], 'Run it'], steps: [
  { at: [0], say: 'The shell first checks your aliases. An alias is replaced by its text, then the search starts again with the real name.' },
  { go: [0, 1], say: 'Not an alias? Next come functions that you have defined.' },
  { go: [1, 2], say: 'Then the commands built into Bash, such as <code>cd</code> and <code>echo</code>.' },
  { go: [2, 3], say: 'Then every folder listed in <code>PATH</code>, from left to right. The first match wins.' },
  { go: [3, 4], say: 'Found: the program starts.' },
  { at: [3], bad: true, say: 'Nothing in any folder? Only now do you see <b>command not found</b>. The file may exist, but not in a folder on the list.' }] },
'essentials/perms': [{ type: 'cmd', cap: 'Reading the first column of ls -l', parts: [
  ['-', 'is the <b>type</b>: a hyphen for a file, <code>d</code> for a folder, <code>l</code> for a link.', 'type'],
  ['rwx', 'is what <b>you, the owner</b>, may do: read, write and execute.', 'user'],
  ['r-x', 'is what members of the file\'s <b>group</b> may do: read and execute. The hyphen says they may not write.', 'group'],
  ['---', 'is what <b>everyone else</b> may do: nothing at all.', 'others']] },
  { type: 'perm', cap: 'Turn the switches and watch the digits', start: '750' }],
'essentials/inode': { type: 'stack', cap: 'A name is only a label on an inode', cols: [
  { t: 'Names in folders', items: [['notes.txt', 'the first name'], ['same.txt', 'hard link'], ['shortcut', 'soft link']] },
  { t: 'Inodes', items: [['inode 101', 'owner, permissions, size'], ['inode 207', 'holds only a path']] },
  { t: 'Data on disk', items: [['the text itself', 'one copy'], ['"notes.txt"', 'the path to follow']] }], steps: [
  { hi: ['notes.txt', 'inode 101', 'the text itself'], off: ['same.txt', 'shortcut', 'inode 207', '"notes.txt"'], say: 'A file is really three things: a name, an <b>inode</b> with the facts about it, and the data.' },
  { hi: ['notes.txt', 'same.txt', 'inode 101', 'the text itself'], off: ['shortcut', 'inode 207', '"notes.txt"'], say: '<code>ln notes.txt same.txt</code> adds a second name for the <b>same inode</b>. Neither name is more real than the other.' },
  { hi: ['shortcut', 'inode 207', '"notes.txt"'], say: '<code>ln -s notes.txt shortcut</code> makes a new small file with its own inode. All it holds is the path to follow.' },
  { hi: ['same.txt', 'inode 101', 'the text itself'], off: ['notes.txt'], say: 'Now <code>rm notes.txt</code>. The data survives, because <code>same.txt</code> still points to the inode.' },
  { hi: ['shortcut', 'inode 207', '"notes.txt"'], off: ['notes.txt'], say: 'But the soft link points to a name that is gone. It is broken: "No such file or directory".' }] },
'essentials/sys': { type: 'stack', cap: 'Which question goes to which command?', cols: [
  { t: 'Question', items: ['Who am I?', 'What machine is this?', 'Is the disk full?', 'Is memory short?', 'How long has it been on?'] },
  { t: 'Command', items: [['whoami', 'and id for your groups'], ['uname -a', 'and hostname'], ['df -h', 'du -sh for one folder'], ['free -h', 'look at "available"'], ['uptime', 'also shows the load']] }], steps: [
  { hi: ['Who am I?', 'whoami'], say: 'Useful on a server where you switch between accounts. <code>id</code> adds your groups.' },
  { hi: ['What machine is this?', 'uname -a'], say: 'Ask this first when you log in somewhere new.' },
  { hi: ['Is the disk full?', 'df -h'], say: '<b>df</b> is about whole disks, <b>du</b> about one folder. <code>-h</code> gives sizes in K, M and G.' },
  { hi: ['Is memory short?', 'free -h'], say: 'Linux fills spare memory with cached files, so a small "free" number is normal. "available" is what counts.' },
  { hi: ['How long has it been on?', 'uptime'], say: 'The three numbers at the end say how busy the processor was over the last 1, 5 and 15 minutes.' }] }
});

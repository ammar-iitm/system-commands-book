/* Pictures for chapter 4. */
Object.assign(window.VIS = window.VIS || {}, {
'process/proc': { type: 'stack', cap: 'One program file, many processes', cols: [
  { t: 'Files on the disk', items: ['/usr/bin/bash', '/usr/bin/vim', '/usr/bin/ps'] },
  { t: 'Processes in memory', items: [['bash 4242', 'parent 4240'], ['bash 5001', 'parent 4990'], ['vim 5033', 'parent 5001'], ['ps 5060', 'parent 4242']] }], steps: [
  { hi: ['/usr/bin/bash', 'bash 4242'], off: ['bash 5001', 'vim 5033', 'ps 5060'], say: 'You log in. The file <code>bash</code> is loaded and becomes process 4242.' },
  { hi: ['/usr/bin/bash', 'bash 4242', 'bash 5001'], off: ['vim 5033', 'ps 5060'], say: 'You open a second terminal. The same file starts again, with a new number. The two know nothing about each other.' },
  { hi: ['/usr/bin/vim', 'vim 5033', 'bash 5001'], off: ['ps 5060'], say: 'In the second terminal you start vim. Its parent is the shell you typed in: 5001.' },
  { hi: ['/usr/bin/ps', 'ps 5060', 'bash 4242'], say: 'In the first terminal you run <code>ps</code>. It lives for a moment, prints its list, and is gone.' }] },
'process/jobs': { type: 'lanes', cap: 'Who is using the terminal?', lanes: ['Your prompt', 'tar'], span: 12, steps: [
  { at: 4, bars: [[0, 0, 1, '', 'run'], [0, 1, 4, 'blocked', 'wait'], [1, 1, 4, 'foreground', 'run']], say: 'You start <code>tar</code>. The shell waits for it, so there is no prompt.' },
  { at: 5, bars: [[0, 0, 1, '', 'run'], [0, 1, 4, 'blocked', 'wait'], [1, 1, 4, 'foreground', 'run'], [1, 4, 5, '', 'stop'], [0, 4, 5, '', 'run']], say: '<kbd>Ctrl</kbd> <kbd>Z</kbd> pauses it. The prompt is back, but nothing is being packed.' },
  { at: 9, bars: [[0, 0, 1, '', 'run'], [0, 1, 4, 'blocked', 'wait'], [1, 1, 4, 'foreground', 'run'], [1, 4, 5, '', 'stop'], [0, 4, 9, 'you can type', 'run'], [1, 5, 9, 'background', 'run']], say: '<code>bg</code> lets it go on in the background. Now both work at the same time.' },
  { at: 12, bars: [[0, 0, 1, '', 'run'], [0, 1, 4, 'blocked', 'wait'], [1, 1, 4, 'foreground', 'run'], [1, 4, 5, '', 'stop'], [0, 4, 9, 'you can type', 'run'], [1, 5, 9, 'background', 'run'], [0, 9, 12, 'blocked', 'wait'], [1, 9, 12, 'foreground', 'run']], say: '<code>fg</code> brings it to the front again. The shell waits once more until it is done.' }] },
'process/kill': { type: 'flow', cap: 'Two ways a signal can travel', nodes: [['You', 'kill'], ['Kernel', 'delivers signals'], ['Program', 'has a handler']], steps: [
  { go: [0, 1], msg: 'TERM', say: '<code>kill 5120</code> hands the kernel a message for process 5120.' },
  { go: [1, 2], msg: 'TERM', say: 'The kernel passes it on. The program may react: save the file, close the connection, then end.' },
  { at: [2], bad: true, say: 'It may also ignore the message, or be too stuck to notice it.' },
  { go: [0, 1], msg: 'KILL', say: '<code>kill -9 5120</code> is a different kind of request...' },
  { at: [1, 2], bad: true, say: '...because the kernel does not deliver it. It removes the process itself. The program saves nothing, since it never hears about it.' }] },
'process/hist': { type: 'cmd', cap: 'mkdir term/week{01..04}/{notes,labs}', parts: [
  ['term/week', 'is plain text. It is repeated in front of everything that follows.', 'fixed'],
  ['{01..04}', 'is a range: 01, 02, 03, 04. The leading zero is kept. So far that makes four words.', '× 4'],
  ['/', 'is plain text again.', 'fixed'],
  ['{notes,labs}', 'is a list with two items. Each of the four words is written once per item: eight words in all.', '× 2']] },
'process/chain': { type: 'flow', cap: 'mkdir lab && cd lab || echo "stopped"', nodes: [['mkdir lab', 'A'], ['&&', 'worked?'], ['cd lab', 'B'], ['||', 'failed?'], ['echo', 'C']], steps: [
  { at: [0], say: 'The shell runs the first command and looks at the number it leaves behind.' },
  { go: [0, 2], msg: '0', say: 'The number is 0, so <code>&amp;&amp;</code> lets the next command run. You are now in <code>lab</code>.' },
  { at: [3], say: '<code>cd</code> worked as well, so <code>||</code> has nothing to do. The line ends here.' },
  { at: [0], bad: true, say: 'Now run the same line again. <code>lab</code> exists already, so <code>mkdir</code> leaves a 1.' },
  { go: [0, 4], msg: '1', bad: true, say: '<code>&amp;&amp;</code> skips <code>cd</code>. The failure is still standing, so <code>||</code> runs the plan B.' }] },
'process/exit': { type: 'trace', cap: 'The box called $? is overwritten every time', vars: 'Kept by the shell', code: 'ls notes.txt\ngrep zzz notes.txt\necho "checking"\nnosuchcmd', steps: [
  { at: 1, v: { '$?': '0' }, out: 'notes.txt', say: 'The file is there. The command prints its name and leaves <b>0</b>.' },
  { at: 2, v: { '$?': '1' }, say: 'grep finds nothing. It prints nothing and leaves <b>1</b>.' },
  { at: 3, v: { '$?': '0' }, out: 'checking', say: '<code>echo</code> works, as always. The 1 from grep is now gone for good.' },
  { at: 4, v: { '$?': '127' }, out: 'bash: nosuchcmd: command not found', say: 'There is no such program. The shell itself sets <b>127</b>.' }] }
});

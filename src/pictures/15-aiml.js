/* Pictures for the bonus chapter. */
Object.assign(window.VIS = window.VIS || {}, {
'aiml/board': { type: 'flow', cap: 'cat /dev/ttyUSB0 | tee temp.log', nodes: [['Sensor', '24.5 °C'], ['Board', 'sends text'], ['/dev/ttyUSB0', 'a file'], ['tee', 'copies'], ['temp.log', 'kept']], steps: [
  { at: [0], say: 'The sensor turns heat into a voltage. The board turns the voltage into a number.' },
  { at: [1], say: 'Once a second the board sends one line of text through the cable: <code>24.5</code>.' },
  { at: [2], say: 'The kernel shows the cable as a file. Every program can read it with the usual means.' },
  { at: [3], say: '<code>tee</code> passes each line on to your screen and writes a copy.' },
  { at: [4], say: 'The log is an ordinary file. <code>awk</code>, <code>sort</code> and <code>grep</code> do the rest.' }] },
'aiml/why': { type: 'pipe', cap: 'Look at the classes of a data set', run: "tail -n +2 scores.csv | cut -d, -f2 | sort | uniq -c | sort -rn", say: ['Leave out the heading: start at line 2.', 'Keep only the second column.', 'Bring equal names together.', 'Count each group.', 'The largest group first. Maths and Physics are not equally common here, and a model would notice that.'] },
'aiml/env': { type: 'stack', cap: 'What does activate change?', cols: [
  { t: 'PATH', items: ['~/app/.venv/bin', '/usr/local/bin', '/usr/bin'] }, { t: 'python found there', items: ['python 3.12 + numpy', '(nothing)', 'python 3.12, system'] }], steps: [
  { off: ['~/app/.venv/bin', 'python 3.12 + numpy'], hi: ['/usr/bin', 'python 3.12, system'], say: 'Before: the shell looks through PATH and finds the system\'s Python.' },
  { hi: ['~/app/.venv/bin'], say: '<code>source .venv/bin/activate</code> puts one folder at the front. That is nearly all it does.' },
  { hi: ['~/app/.venv/bin', 'python 3.12 + numpy'], say: 'Now this Python is found first, with its own packages.' },
  { off: ['~/app/.venv/bin', 'python 3.12 + numpy'], hi: ['/usr/bin', 'python 3.12, system'], say: '<code>deactivate</code> takes the folder out again.' }] },
'aiml/ssh': { type: 'flow', cap: 'ssh -L 9000:localhost:8888 gpu', nodes: [['Your browser', 'localhost:9000'], ['ssh here', 'your laptop'], ['ssh there', 'the server'], ['Jupyter', 'port 8888']], steps: [
  { at: [3], say: 'Jupyter listens on the server, only for the server itself. From outside you cannot reach it.' },
  { go: [0, 1], msg: 'port 9000', say: 'You open <code>localhost:9000</code>. ssh is listening there, on your own machine.' },
  { go: [1, 2], msg: 'encrypted', say: 'It sends everything through the SSH connection that you already have.' },
  { go: [2, 3], msg: 'port 8888', say: 'Over there it comes out, and goes to port 8888. For Jupyter it looks like a visitor from the same machine.' },
  { go: [3, 0], msg: 'the notebook', say: 'The answer takes the same way back.' }] },
'aiml/tmux': { type: 'lanes', cap: 'The connection breaks at hour 3', lanes: ['SSH only', 'SSH', 'tmux'], span: 10, steps: [
  { at: 3, bars: [[0, 0, 3, 'training', 'run']], say: 'Without tmux: the training is a child of your login shell.' },
  { at: 3, bars: [[0, 0, 3, 'training', 'run'], [0, 3, 4, 'ended', 'bad']], say: 'The Wi-Fi fails. The shell ends, and the training with it.' },
  { at: 3, bars: [[0, 0, 3, 'training', 'run'], [0, 3, 4, 'ended', 'bad'], [1, 0, 3, 'connected', 'alt'], [2, 0, 3, 'training', 'run']], say: 'With tmux: the training belongs to the tmux server. Your connection only looks at it.' },
  { at: 7, bars: [[0, 0, 3, 'training', 'run'], [0, 3, 4, 'ended', 'bad'], [1, 0, 3, 'connected', 'alt'], [1, 3, 7, 'away', 'wait'], [2, 0, 7, 'training', 'run']], say: 'The Wi-Fi fails, and the training does not notice.' },
  { at: 10, bars: [[0, 0, 3, 'training', 'run'], [0, 3, 4, 'ended', 'bad'], [1, 0, 3, 'connected', 'alt'], [1, 3, 7, 'away', 'wait'], [1, 7, 10, 'attach', 'alt'], [2, 0, 10, 'training', 'run']], say: '<code>tmux attach</code>: you are back, and it has gone on all the time.' }] },
'aiml/gpu': { type: 'lanes', cap: 'Why is the GPU only half busy?', lanes: ['CPU loads', 'GPU calculates'], span: 12, steps: [
  { at: 4, bars: [[0, 0, 4, 'batch 1', 'run'], [1, 0, 4, 'waits', 'wait']], say: 'The processor prepares the first batch. The GPU has nothing to do.' },
  { at: 6, bars: [[0, 0, 4, 'batch 1', 'run'], [1, 0, 4, 'waits', 'wait'], [1, 4, 6, 'batch 1', 'alt'], [0, 4, 8, 'batch 2', 'run']], say: 'The GPU needs only half the time...' },
  { at: 12, bars: [[0, 0, 4, 'batch 1', 'run'], [1, 0, 4, 'waits', 'wait'], [1, 4, 6, 'batch 1', 'alt'], [0, 4, 8, 'batch 2', 'run'], [1, 6, 8, 'waits', 'wait'], [1, 8, 10, 'batch 2', 'alt'], [0, 8, 12, 'batch 3', 'run'], [1, 10, 12, 'waits', 'wait']], say: '...and waits again. <code>nvidia-smi</code> shows about 50%. A bigger GPU would not help; more workers that load data would.' }] },
'aiml/logs': { type: 'fields', cap: 'A log that awk can read', lines: ['epoch 1 loss 2.31', 'epoch 2 loss 1.64', 'epoch 3 loss 1.20', 'epoch 4 loss 0.97', 'epoch 5 loss 1.05'], pre: '$', steps: [
  { hi: [2, 4], say: 'Every line has the same shape: field 2 is the epoch, field 4 the loss.' },
  { row: 4, hi: [2, 4], out: '0.97 4', say: "<code>awk '{print $4, $2}' | sort -n | head -n 1</code>: the best epoch." },
  { row: 5, hi: [4], out: 'worse at epoch 5', say: 'Comparing with the line before shows where it stops getting better.' }] },
'aiml/docker': { type: 'stack', cap: 'What is in the box?', cols: [
  { t: 'Container A', items: ['your code', 'numpy 1', 'python 3.10', 'Debian files'] }, { t: 'Container B', items: ['other code', 'numpy 2', 'python 3.12', 'Ubuntu files'] }, { t: 'The host', items: ['Docker', 'Linux kernel', 'hardware'] }], steps: [
  { hi: ['Linux kernel', 'hardware'], say: 'At the bottom there is one machine with one kernel.' },
  { hi: ['Debian files', 'Ubuntu files'], say: 'Each container brings its own files. They can even be from different distributions.' },
  { hi: ['numpy 1', 'numpy 2', 'python 3.10', 'python 3.12'], say: 'Different versions do not meet, so they cannot quarrel.' },
  { hi: ['your code', 'other code'], say: 'To the program it looks as if it had a machine of its own. But both share the kernel, and that is why they start so fast.' }] }
});

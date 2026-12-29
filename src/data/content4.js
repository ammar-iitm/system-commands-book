/* Bonus chapter: Linux for AI/ML and remote work */
window.CH.push({
  id: 'aiml', n: 15, weeks: 'Bonus', title: 'Linux for AI/ML and Remote Work', icon: 'cpu',
  intro: 'How machine-learning work actually runs: remote GPU servers, environments, tmux, logs, data and containers.',
  sections: [
    { id: 'board', h: 'Linux on the workbench', html: '<p></p>', cmds: [['ls /dev/tty*', 'List the serial ports'], ['stty -F PORT 9600', 'Set the speed of a serial port'], ['sudo usermod -aG dialout $USER', 'Allow yourself to use serial ports'], ['dmesg | tail', 'See what the kernel says about a new device']] },
    { id: 'why',
      ex: [{ c: 'uname -m; df -h | head -n 2', n: 'Machine type and disk' }, { c: 'free -h', n: 'Memory overview' }],
      cmds: [['uname -m', 'CPU architecture (x86_64 or aarch64)'], ['nproc', 'Number of CPU cores available'], ['free -h', 'RAM and swap in human-readable units'], ['df -h', 'Free space on each disk']] },
    { id: 'env',
      ex: [{ c: 'mkdir -p proj/{data,src,models,logs}; ls proj', n: 'Whole layout in one line' }, { c: 'mkdir -p proj/logs; echo run1 > proj/logs/run1.log; ls proj/logs', n: 'One log per run' }],
      cmds: [['python3 -m venv .venv', 'Create a virtual environment'], ['source .venv/bin/activate', 'Activate the environment'], ['pip install -r requirements.txt', 'Install pinned packages'], ['pip freeze > requirements.txt', 'Save the current package versions'], ['which python', 'Check which Python you are using (should be inside .venv)']] },
    { id: 'ssh',
      cmds: [['ssh-keygen -t ed25519', 'Create a modern key pair'], ['ssh-copy-id user@server', 'Install your public key on the server'], ['ssh -L 8888:localhost:8888 user@server', 'Forward the server\'s port 8888 to your laptop'], ['scp -r data/ user@server:~/proj/', 'Copy a folder to the server'], ['rsync -avz --progress data/ user@server:~/proj/data/', 'Sync a folder, skipping files already there']] },
    { id: 'tmux',
      ex: [{ c: 'echo "epoch 1 loss 0.90" > train.log; echo "epoch 2 loss 0.55" >> train.log; tail -n 1 train.log', n: 'The latest line of a log' }, { c: 'grep -c epoch scores.csv; wc -l < access.log', n: 'Counting lines is a daily habit' }],
      cmds: [['tmux new -s train', 'Start a named tmux session'], ['tmux attach -t train', 'Re-attach to a running session'], ['tmux ls', 'List tmux sessions'], ['nohup python src/train.py > logs/run1.log 2>&1 &', 'Background job that survives logout'], ['tail -f logs/run1.log', 'Follow a log as it grows'], ['jobs', 'List this shell\'s background jobs']] },
    { id: 'gpu',
      ex: [{ c: 'df -h', n: 'Disk space (always check before saving checkpoints)' }, { c: 'free -h', n: 'RAM' }],
      cmds: [['nvidia-smi', 'GPU status and memory'], ['watch -n 1 nvidia-smi', 'Live GPU monitor'], ['CUDA_VISIBLE_DEVICES=0 python train.py', 'Pin a job to GPU 0'], ['du -sh models/*', 'Size of each model file'], ['htop', 'Interactive process viewer']] },
    { id: 'logs',
      ex: [{ c: "printf 'epoch 1 loss 0.90\\nepoch 2 loss 0.55\\nepoch 3 loss 0.61\\n' > train.log; sort -k4 -n train.log | head -n 1", n: 'Best epoch' }, { c: "printf 'epoch 1 loss 0.90\\nepoch 2 loss 0.55\\nepoch 3 loss 0.61\\n' > train.log; awk '{s+=$4} END {print s/NR}' train.log", n: 'Average loss' }, { c: 'tail -n +2 scores.csv | cut -d, -f2 | sort | uniq -c', n: 'Class balance of a column' }],
      cmds: [['grep -i error logs/run1.log | tail -n 5', 'The last five error lines'], ['wc -l data/train.csv', 'How many rows?'], ['head -n 3 data/train.csv', 'Peek at the first rows'], ['cut -d, -f1,3 data/train.csv', 'Keep columns 1 and 3']] },
    { id: 'docker',
      cmds: [['docker ps', 'List running containers'], ['docker images', 'List images on this machine'], ['docker run --rm -it ubuntu bash', 'Throw-away Ubuntu shell'], ['docker run --rm -it --gpus all pytorch/pytorch bash', 'GPU-enabled PyTorch shell']] }
  ],
  quiz: [
    { q: 'Your training job dies whenever your laptop sleeps and the SSH connection drops. What is the standard fix?', o: ['Run it inside tmux (or with nohup)', 'Increase the batch size', 'Use cd before running it', 'Run it as root'], a: 0, e: 'tmux or nohup keeps the process running after the SSH session ends.' },
    { q: 'Which key sequence detaches from a tmux session without stopping it?', o: ['Ctrl+c', 'Ctrl+b then d', 'Ctrl+d twice', 'Ctrl+z'], a: 1, e: 'Ctrl+b is the tmux prefix; d means detach. The job keeps running.' },
    { q: 'What does ssh -L 8888:localhost:8888 user@server do?', o: ['Copies port 8888 files to the server', 'Forwards your laptop\'s port 8888 to port 8888 on the server', 'Blocks port 8888', 'Logs in as root'], a: 1, e: 'It tunnels your local port to the server, so Jupyter opens at http://localhost:8888 on your laptop.' },
    { q: 'Why use a virtual environment for each project?', o: ['It makes Python faster', 'It keeps each project\'s library versions separate', 'It is required to run any script', 'It encrypts your code'], a: 1, e: 'Different projects need different package versions; venvs stop them clashing.' },
    { q: 'In nvidia-smi, which value tells you how much GPU memory (VRAM) is in use?', o: ['GPU-Util', 'Memory-Usage', 'Pwr:Usage', 'Fan'], a: 1, e: 'Memory-Usage shows used / total VRAM. GPU-Util shows how busy the GPU cores are.' },
    { q: 'What does this do?  nohup python train.py > run.log 2>&1 &', o: ['Runs in the foreground and prints to the screen', 'Runs in the background, immune to logout, with output and errors saved to run.log', 'Deletes run.log', 'Runs train.py twice'], a: 1, e: 'nohup ignores the hangup signal, > redirects stdout, 2>&1 sends errors to the same file, & backgrounds the job.' },
    { q: 'rsync -avz data/ server:~/proj/data/ versus rsync -avz data server:~/proj/data/ . What is the difference?', o: ['None', 'With the trailing slash it copies the contents; without it, it copies the folder itself into the target', 'Only the first one works', 'The second one deletes files'], a: 1, e: 'A trailing slash on the source means "the contents of". Without it you get data/data on the server.' },
    { q: 'Which command finds the epoch with the lowest loss when loss is in column 4 of train.log?', o: ['sort -k4 -n train.log | head -n 1', 'grep loss train.log', 'cut -f4 train.log', 'uniq -c train.log'], a: 0, e: 'Sort numerically by field 4 (smallest first) and take the first line.' }
  ]
});

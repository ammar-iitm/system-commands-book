/* Short stand-ins for tools the simulated shell does not have: package managers, network, git, system status. Part of app.js (see build.py). */
function stubs(s) {
  // what the shell itself can do always wins over a stand-in
  const C = new Proxy(s.C, { set: (o, k, v) => { if (!o[k] || o[k].stub) { v.stub = true; o[k] = v; } return true; } });
  const ed = n => () => ({ out: '', err: `${n}: interactive editors aren't simulated here. In a lab, type  nano file  to open the built-in editor.\n`, code: 1 });
  ['vi', 'vim', 'nano', 'emacs', 'ed'].forEach(n => C[n] = ed(n));
  C.sudo = (a, stdin) => { if (!a.length) return { err: 'usage: sudo command\n', code: 1 }; const r = s.exec(a.map(x => /[\s'"$]/.test(x) ? "'" + x.replace(/'/g, "'\\''") + "'" : x).join(' '), true); return { out: r.out, err: r.err, code: s.last }; };
  C.apt = C['apt-get'] = a => { const sub = a[0]; if (sub === 'update') return { out: 'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done\n(simulated)\n' }; if (sub === 'install') return { out: `Reading package lists... Done\nThe following NEW packages will be installed:\n  ${a.slice(1).filter(x => !x.startsWith('-')).join(' ')}\nSetting up ${a[1] || 'pkg'} ...\n(simulated, nothing was installed)\n` }; if (sub === 'upgrade') return { out: '0 upgraded, 0 newly installed, 0 to remove.\n' }; return { out: '(simulated apt)\n' }; };
  C['apt-cache'] = a => a[0] === 'search' ? { out: `${a[1]} - an example package matching "${a[1]}"\nlib${a[1]}-dev - development files for ${a[1]}\n` } : a[0] === 'pkgnames' ? { out: 'nmap\nnmap-common\nnm-applet\nnetwork-manager\n'.split('\n').filter(x => !a[1] || x.startsWith(a[1])).join('\n') + '\n' } : { out: 'Package: ' + (a[1] || 'pkg') + '\nVersion: 1.0\nDescription: simulated package\n' };
  C.dpkg = a => ({ out: a[0] === '-l' ? 'Desired=Unknown/Install/Remove/Purge/Hold\nii  bash  5.2.21-2ubuntu4  amd64  GNU Bourne Again SHell\nii  coreutils  9.4-3ubuntu6  amd64  GNU core utilities\nii  grep  3.11-4build1  amd64  GNU grep\n' : a[0] === '-S' ? 'coreutils: ' + (a[1] || '') + '\n' : a[0] === '-L' ? '/usr/bin/' + (a[1] || 'x') + '\n/usr/share/doc/' + (a[1] || 'x') + '\n' : '(simulated dpkg)\n' });
  C.git = a => { const m = { init: 'Initialized empty Git repository in /home/student/.git/\n', status: 'On branch main\nnothing to commit, working tree clean\n', log: 'commit 3f2a1bc (HEAD -> main)\nAuthor: student\n\n    initial commit\n', '--version': 'git version 2.43.0\n' }; return { out: m[a[0]] || `(simulated git ${a.join(' ')})\n` }; };
  C.ssh = () => ({ out: '', err: 'ssh: this practice terminal has no network. Week 2 shows how it looks on a real machine\n', code: 255 });
  C.ping = a => ({ out: `PING ${a[a.length - 1]} (93.184.216.34) 56(84) bytes of data.\n64 bytes from 93.184.216.34: icmp_seq=1 ttl=56 time=12.4 ms\n64 bytes from 93.184.216.34: icmp_seq=2 ttl=56 time=11.9 ms\n(simulated)\n` });
  C.ip = a => ({ out: '1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet 192.168.1.42/24 brd 192.168.1.255 scope global eth0\n' });
  C.ss = () => ({ out: 'Netid State  Local Address:Port\ntcp   LISTEN 0.0.0.0:22\ntcp   LISTEN 127.0.0.1:631\nudp   UNCONN 127.0.0.53:53\n' });
  C.lscpu = () => ({ out: 'Architecture:  x86_64\nCPU(s):        2\nModel name:    Virtual CPU @ 2.40GHz\n' });
  C.lsblk = () => ({ out: 'NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS\nsda      8:0    0   40G  0 disk\n└─sda1   8:1    0   40G  0 part /\n' });
  C.getenforce = () => ({ out: 'Enforcing\n' });
  C.top = () => ({ out: 'top - 10:30:00 up 3 days,  2 users,  load average: 0.12, 0.10, 0.08\nTasks:  90 total,   1 running\n  PID USER      %CPU %MEM COMMAND\n 4242 student    0.3  0.4 bash\n    1 root       0.0  0.1 systemd\n(snapshot, real top is interactive)\n' });
  C.jobs = () => ({ out: '' }); C.crontab = a => ({ out: a[0] === '-l' ? 'no crontab for student\n' : '(simulated)\n' });
  C.whatis = a => ({ out: a.map(x => ({ ls: 'list directory contents', cp: 'copy files and directories', grep: 'print lines that match patterns', sed: 'stream editor for filtering and transforming text', awk: 'pattern scanning and processing language', cat: 'concatenate files and print on the standard output' })[x] ? `${x} (1) - ${({ ls: 'list directory contents', cp: 'copy files and directories', grep: 'print lines that match patterns', sed: 'stream editor for filtering and transforming text', awk: 'pattern scanning and processing language', cat: 'concatenate files and print on the standard output' })[x]}\n` : `${x}: nothing appropriate.\n`).join('') });
  C.apropos = a => ({ out: `${a[0]} (1) - commands related to "${a[0]}" (simulated)\n` });
  C.readlink = a => { const n = s.get(a[a.length - 1]); return { out: n && n.link ? s.norm(n.link) + '\n' : '' }; };
  C.compgen = () => ({ out: '' });
}

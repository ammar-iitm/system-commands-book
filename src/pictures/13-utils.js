/* Pictures for chapter 13. */
Object.assign(window.VIS = window.VIS || {}, {
'utils/find': { type: 'flow', cap: "find . -type f -name '*.txt' -exec wc -l {} \\;", nodes: [['Each entry', 'one by one'], ['-type f', 'a file?'], ['-name', '*.txt?'], ['-exec', 'run wc']], steps: [
  { at: [0], say: 'find goes through everything below <code>.</code> and sends each entry through the conditions, from left to right.' },
  { go: [0, 1], msg: './docs', bad: true, say: '<code>./docs</code> is a folder. The first condition fails, and the rest is not even asked.' },
  { go: [0, 1], msg: './hello.sh', say: '<code>./hello.sh</code> is a file, so it goes on...' },
  { go: [1, 2], msg: './hello.sh', bad: true, say: '...but its name does not fit.' },
  { go: [1, 2], msg: './notes.txt', say: '<code>./notes.txt</code> passes both.' },
  { go: [2, 3], msg: './notes.txt', say: 'Only now does the action run: <code>wc -l ./notes.txt</code>. This is why the order matters so much with <code>-delete</code>.' }] },
'utils/tar': { type: 'flow', cap: 'tar -czf docs.tar.gz docs', nodes: [['docs/', '3 files'], ['tar', 'puts them in one box'], ['gzip', 'makes it small'], ['docs.tar.gz', 'one small file']], steps: [
  { go: [0, 1], msg: 'files', say: '<code>c</code>: tar reads the files with their names, rights and dates.' },
  { go: [1, 2], msg: 'docs.tar', say: 'The result is one long file. It is as big as everything together.' },
  { go: [2, 3], msg: 'smaller', say: '<code>z</code>: gzip looks for repetition and shortens it. Text gets much smaller, photos hardly at all.' },
  { go: [3, 2], msg: 'unzip', say: 'With <code>x</code> everything goes backwards: first unpack the bag...' },
  { go: [1, 0], msg: 'files', say: '...then empty the box. The folder is back, with all rights and dates.' }] },
'utils/make': { type: 'flow', cap: 'Who is newer?', nodes: [['fruits.txt', 'prerequisite'], ['make', 'compares'], ['report.txt', 'target']], steps: [
  { at: [0], say: 'At first there is only <code>fruits.txt</code>.' },
  { go: [1, 2], msg: 'recipe runs', say: 'The target does not exist, so make runs the recipe.' },
  { at: [1], say: 'Again <code>make</code>: the report (10:05) is newer than the data (10:00). Nothing to do.' },
  { at: [0], say: 'You change the data at 10:20.' },
  { go: [1, 2], msg: 'recipe runs', say: 'Now the data is newer, so the report is made again. With a hundred files, only the affected ones are done.' }] },
'utils/cron': { type: 'cmd', cap: '5 2 * * 1-5 /home/student/backup.sh', parts: [
  ['5', 'minute 5.', 'minute'], ['2', 'hour 2, so together 02:05 at night.', 'hour'], ['*', 'every day of the month.', 'day'], ['*', 'every month.', 'month'],
  ['1-5', 'Monday to Friday. A job runs only if all fields fit.', 'weekday'],
  ['/home/student/backup.sh', 'the command, with its full path. In <code>/etc/crontab</code> there would be a user name in front of it.', 'command']] }
});

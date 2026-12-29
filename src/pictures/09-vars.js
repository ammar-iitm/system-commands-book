/* Pictures for chapter 9. */
Object.assign(window.VIS = window.VIS || {}, {
'vars/basic': { type: 'stack', cap: 'What does a child process inherit?', cols: [
  { t: 'Your shell', items: ['HOME', ['city', 'not exported'], ['course', 'exported']] },
  { t: 'Its environment', items: ['HOME ', 'course '] },
  { t: 'The child', items: ['HOME  ', 'course  '] }], steps: [
  { hi: ['city'], off: ['course', 'course ', 'HOME  ', 'course  '], say: '<code>city=Chennai</code>: a new box in your shell, and nowhere else.' },
  { hi: ['course', 'course '], off: ['HOME  ', 'course  '], say: '<code>export course=SE2001</code>: this one is also placed in the environment.' },
  { hi: ['HOME  ', 'course  '], say: 'You start a program. It gets a <b>copy</b> of the environment. <code>city</code> is not part of it.' },
  { hi: ['course  '], off: ['city'], say: 'The child may change its copy. Your own <code>course</code> stays as it was.' }] },
'vars/special': { type: 'flow', cap: 'You type "hi". Where is it?', nodes: [['The shell', 'has $PATH'], ['/usr/local/bin', 'first'], ['/usr/bin', 'second'], ['~/bin', 'third']], steps: [
  { at: [0], say: '<code>hi</code> has no slash in it, so the shell goes through the folders in <code>$PATH</code>.' },
  { go: [0, 1], msg: 'hi?', bad: true, say: 'Not in the first folder.' },
  { go: [0, 2], msg: 'hi?', bad: true, say: 'Not in the second.' },
  { go: [0, 3], msg: 'hi?', say: 'Found in <code>~/bin</code>, because you added it to PATH. The search stops here.' },
  { at: [0], bad: true, say: 'If no folder has it: <b>command not found</b>, status 127. The current folder is not on the list, which is why you type <code>./hi</code>.' }] },
'vars/manip': { type: 'trace', cap: 'Which end, and how much?', vars: 'Result', code: 'f=notes.tar.gz\n${f#*.}\n${f##*.}\n${f%.*}\n${f%%.*}', steps: [
  { at: 1, v: { f: 'notes.tar.gz' }, say: 'The value has two dots, so "up to the dot" can mean two things.' },
  { at: 2, v: { f: 'notes.tar.gz', result: 'tar.gz' }, say: '<code>#</code> cuts the front, up to the <b>first</b> dot.' },
  { at: 3, v: { f: 'notes.tar.gz', result: 'gz' }, say: '<code>##</code> cuts the front as far as it can: up to the <b>last</b> dot.' },
  { at: 4, v: { f: 'notes.tar.gz', result: 'notes.tar' }, say: '<code>%</code> cuts the end, from the last dot on.' },
  { at: 5, v: { f: 'notes.tar.gz', result: 'notes' }, say: '<code>%%</code> cuts as much of the end as it can. And <code>f</code> itself never changed.' }] },
'vars/declare': { type: 'trace', cap: 'The same line with and without a type', vars: 'Boxes', code: 'a=5\na=$a+3\ndeclare -i b=5\nb=$b+3\ndeclare -r c=1\nc=2', steps: [
  { at: 1, v: { a: '5' }, say: 'A plain variable holds text. This text happens to be a digit.' },
  { at: 2, v: { a: '5+3' }, say: 'More text is added. Nothing is calculated.' },
  { at: 3, v: { a: '5+3', b: '5' }, say: '<code>b</code> is announced as an integer.' },
  { at: 4, v: { a: '5+3', b: '8' }, say: 'The same kind of line, but this box calculates what you put in.' },
  { at: 6, v: { a: '5+3', b: '8', c: '1' }, out: 'bash: c: readonly variable', say: 'A read-only box keeps its first value.' }] },
'vars/arrays': { type: 'trace', cap: 'An array is a row of numbered boxes', vars: 'arr', code: 'arr=(red green blue)\narr+=(pink)\nunset \'arr[1]\'\necho ${#arr[@]} ${!arr[@]}', steps: [
  { at: 1, v: { '[0]': 'red', '[1]': 'green', '[2]': 'blue' }, say: 'Three values, numbered from 0.' },
  { at: 2, v: { '[0]': 'red', '[1]': 'green', '[2]': 'blue', '[3]': 'pink' }, say: '<code>+=</code> adds a box at the end.' },
  { at: 3, v: { '[0]': 'red', '[2]': 'blue', '[3]': 'pink' }, say: 'Box 1 is gone. The others keep their numbers, so there is a gap.' },
  { at: 4, v: { '[0]': 'red', '[2]': 'blue', '[3]': 'pink' }, out: '3 0 2 3', say: 'Three items, with the numbers 0, 2 and 3. That is why you loop over <code>"${arr[@]}"</code> and do not count.' }] }
});

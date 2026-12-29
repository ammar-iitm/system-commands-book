/* Pictures for chapter 8. */
Object.assign(window.VIS = window.VIS || {}, {
'grep/opts': { type: 'match', label: 'Lines', cap: 'One word, different options', lines: ['The cat sat.', 'A category of its own', 'Dogs chase cats, cats run', 'CAT scan'], steps: [
  { p: 'cat', show: "grep 'cat'", say: 'Without options: every line that has these three letters somewhere.' },
  { p: 'cat', flags: 'i', show: "grep -i 'cat'", say: '<code>-i</code> also accepts CAT.' },
  { p: '\\bcat\\b', show: "grep -w 'cat'", say: '<code>-w</code> wants the whole word. "category" and "cats" are out.' },
  { p: 'cat', inv: true, show: "grep -v 'cat'", say: '<code>-v</code> turns it around: the lines without it.' },
  { p: 'cats', show: "grep -o 'cats'", say: '<code>-o</code> prints only the marked parts. The third line gives two results; with <code>-c</code> it counts as one line.' }] },
'grep/context': { type: 'flow', cap: 'if grep -q error log.txt; then ...', nodes: [['grep -q', 'reads the file'], ['Exit status', 'a number'], ['then', 'found'], ['else', 'not found']], steps: [
  { at: [0], say: 'With <code>-q</code> grep stops at the first match and prints nothing.' },
  { go: [0, 1], msg: '0', say: 'A line fits, so it leaves <b>0</b>: success.' },
  { go: [1, 2], say: '<code>if</code> looks only at that number and runs the "then" part.' },
  { go: [0, 1], msg: '1', bad: true, say: 'In another file no line fits: <b>1</b>.' },
  { go: [1, 3], say: 'Now the "else" part runs. No text had to be compared.' }] }
});

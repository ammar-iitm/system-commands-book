/* Pictures for chapter 10. */
Object.assign(window.VIS = window.VIS || {}, {
'scripting/run': { type: 'lanes', cap: './go.sh and source go.sh', lanes: ['Your shell', 'New shell'], span: 12, steps: [
  { at: 2, bars: [[0, 0, 2, 'in ~', 'run']], say: 'You are at home, in your shell.' },
  { at: 6, bars: [[0, 0, 2, 'in ~', 'run'], [0, 2, 6, 'waits', 'wait'], [1, 2, 6, 'cd docs', 'alt']], say: '<code>./go.sh</code> starts a second shell. That one goes to <code>docs</code>, while yours waits.' },
  { at: 8, bars: [[0, 0, 2, 'in ~', 'run'], [0, 2, 6, 'waits', 'wait'], [1, 2, 6, 'cd docs', 'alt'], [0, 6, 8, 'in ~', 'run']], say: 'The second shell ends and takes its folder and its variables with it. You are still at home.' },
  { at: 12, bars: [[0, 0, 2, 'in ~', 'run'], [0, 2, 6, 'waits', 'wait'], [1, 2, 6, 'cd docs', 'alt'], [0, 6, 8, 'in ~', 'run'], [0, 8, 12, 'in ~/docs', 'alt']], say: '<code>source go.sh</code> starts nothing. Your own shell reads the lines, so your own shell moves.' }] },
'scripting/args': { type: 'trace', cap: './s.sh tea "two samosas" water', vars: 'Arguments', code: 'echo $#\necho "$2"\nshift\necho "$1"', steps: [
  { at: 1, v: { '$0': './s.sh', '$1': 'tea', '$2': 'two samosas', '$3': 'water' }, out: '3', say: 'The shell has cut the line at the spaces, but not inside quotes. Three arguments.' },
  { at: 2, v: { '$0': './s.sh', '$1': 'tea', '$2': 'two samosas', '$3': 'water' }, out: 'two samosas', say: 'The second one, complete.' },
  { at: 3, v: { '$0': './s.sh', '$1': 'two samosas', '$2': 'water' }, say: '<code>shift</code>: "tea" is dropped, the others move up. <code>$0</code> stays.' },
  { at: 4, v: { '$0': './s.sh', '$1': 'two samosas', '$2': 'water' }, out: 'two samosas', say: 'What was second is now first.' }] },
'scripting/tests': { type: 'trace', cap: 'grade.sh with 65', vars: 'Values', code: 'm=65\nif (( m >= 90 )); then\n  echo "S"\nelif (( m >= 40 )); then\n  echo "pass"\nelse\n  echo "fail"\nfi', steps: [
  { at: 1, v: { m: '65' }, say: 'The mark is 65.' },
  { at: 2, v: { m: '65', status: '1' }, say: '65 is not 90 or more. The test leaves 1, which means no.' },
  { at: 4, v: { m: '65', status: '0' }, say: 'So the next question is asked. This time the answer is 0: yes.' },
  { at: 5, v: { m: '65' }, out: 'pass', say: 'This branch runs...' },
  { at: 8, v: { m: '65' }, say: '...and then the shell jumps to <code>fi</code>. The <code>else</code> is not even looked at.' }] },
'scripting/case': { type: 'match', glob: true, label: 'Values to test', cap: 'Which branch takes it? The first that fits.', lines: ['notes.txt', 'readme.md', 'scores.csv', 'hello.sh'], steps: [
  { p: '*.txt', show: '*.txt|*.md)', say: 'The first branch has two patterns. Here is the first of them...' },
  { p: '*.md', show: '*.txt|*.md)', say: '...and after the <code>|</code> the second. Both files go into this branch.' },
  { p: '*.csv', show: '*.csv)', say: 'Only what is left is compared with the next pattern.' },
  { p: '*', show: '*)', say: 'The star fits everything. Since it stands last, it only gets what nobody else took: <code>hello.sh</code>.' }] },
'scripting/loops': { type: 'trace', cap: 'Adding up in a while loop', vars: 'Values', code: 'i=1; sum=0\nwhile (( i <= 3 )); do\n  (( sum += i ))\n  (( i++ ))\ndone\necho $sum', steps: [
  { at: 1, v: { i: '1', sum: '0' }, say: 'Before the loop, both variables get a start value.' },
  { at: 2, v: { i: '1', sum: '0' }, say: 'Is 1 at most 3? Yes, so go in.' },
  { at: 3, v: { i: '1', sum: '1' }, say: 'Add <code>i</code> to the sum.' },
  { at: 4, v: { i: '2', sum: '1' }, say: 'Count up. Without this line the loop would never end.' },
  { at: 4, v: { i: '3', sum: '3' }, say: 'Second round: the sum is 3 and i becomes 3.' },
  { at: 4, v: { i: '4', sum: '6' }, say: 'Third round: 6, and i becomes 4.' },
  { at: 2, v: { i: '4', sum: '6' }, say: 'Is 4 at most 3? No. The loop is over.' },
  { at: 6, v: { i: '4', sum: '6' }, out: '6', say: '1 + 2 + 3 = 6.' }] },
'scripting/func': { type: 'trace', cap: 'x=$(square 7)', vars: 'Values', code: 'square() {\n  local n=$1\n  echo $(( n * n ))\n}\nx=$(square 7)\necho "x is $x"', steps: [
  { at: 1, v: {}, say: 'The shell reads the definition and remembers it. Nothing runs yet.' },
  { at: 5, v: {}, say: 'Here it is called with the argument 7.' },
  { at: 2, v: { '$1': '7', n: '7' }, say: 'Inside, <code>$1</code> is the argument of the <b>function</b>, not of the script.' },
  { at: 3, v: { '$1': '7', n: '7', printed: '49' }, say: 'It prints 49. That does not reach the screen, because <code>$( )</code> catches it.' },
  { at: 6, v: { x: '49' }, out: 'x is 49', say: 'Now <code>x</code> has it. <code>n</code> was local and is gone.' }] },
'scripting/math': { type: 'cmd', cap: 'avg=$(echo "scale=2; $sum / $n" | bc)', parts: [
  ['avg=$( ', 'catches what the commands inside print, and stores it.', 'catch'],
  ['echo', 'prints the calculation as text. It does not calculate.', 'send'],
  ['"scale=2;', 'tells bc how many decimals you want. Without it, bc cuts them off like the shell does.', 'decimals'],
  ['$sum / $n"', 'is filled in by the shell first, so that bc receives 244 / 3.', 'values'],
  ['|', 'carries the text to bc.', 'pipe'],
  ['bc', 'reads the calculation, works it out, and prints 81.33.', 'calculate'],
  [')', 'is the end of the part that is caught.', 'end']] },
'scripting/getopts': { type: 'trace', cap: 'opt.sh -v -o res.txt data.csv', vars: 'Values', code: 'while getopts "vo:" opt; do\n  case $opt in\n    v) v=1 ;;\n    o) out=$OPTARG ;;\n  esac\ndone\nshift $((OPTIND - 1))\necho "$1"', steps: [
  { at: 1, v: { opt: 'v', OPTIND: '2' }, say: 'First round: getopts finds <code>-v</code>. OPTIND is the number of the argument it will look at next.' },
  { at: 3, v: { opt: 'v', v: '1', OPTIND: '2' }, say: 'A plain switch: we just remember it.' },
  { at: 1, v: { opt: 'o', OPTARG: 'res.txt', v: '1', OPTIND: '4' }, say: 'Second round: <code>-o</code>. Because of the colon, the next word is taken as its value.' },
  { at: 4, v: { opt: 'o', out: 'res.txt', v: '1', OPTIND: '4' }, say: 'We keep the value.' },
  { at: 6, v: { out: 'res.txt', v: '1', OPTIND: '4' }, say: '<code>data.csv</code> is not an option. getopts fails, and the loop ends.' },
  { at: 7, v: { '$1': 'data.csv', out: 'res.txt', v: '1' }, say: 'Drop the three words that have been read.' },
  { at: 8, v: { '$1': 'data.csv', out: 'res.txt', v: '1' }, out: 'data.csv', say: 'Now <code>$1</code> is the first real argument.' }] }
});

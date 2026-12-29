/* Pictures for chapter 6. */
Object.assign(window.VIS = window.VIS || {}, {
'streams/fd': [{ type: 'flow', cap: 'ls notes.txt nope.txt', nodes: [['ls', 'the command'], ['1', 'results'], ['2', 'errors'], ['Screen', ''], ['A file', '']], steps: [
  { go: [1, 3], msg: 'notes.txt', say: 'No redirection. The result leaves through <b>1</b> and lands on the screen.' },
  { go: [2, 3], msg: 'cannot access', bad: true, say: 'The error leaves through <b>2</b>. It lands on the same screen, so the two look like one.' },
  { go: [1, 4], msg: 'notes.txt', say: 'With <code>&gt; good.txt</code> only stream 1 is moved to the file...' },
  { go: [2, 3], msg: 'cannot access', bad: true, say: '...and the error still shows up on the screen. That is useful: a problem is not hidden in the file.' },
  { go: [2, 4], msg: '2>', say: 'With <code>2&gt; bad.txt</code> you move stream 2 as well.' }] },
  { type: 'trace', cap: 'Why the order matters', vars: 'Where each stream goes', code: 'cmd > f 2>&1\ncmd 2>&1 > f', steps: [
  { at: 1, v: { '1': 'f', '2': 'screen' }, say: 'First line, first part: <code>&gt; f</code> sends 1 into the file.' },
  { at: 1, v: { '1': 'f', '2': 'f' }, say: 'Then <code>2&gt;&amp;1</code>: 2 goes where 1 goes <b>now</b>, and that is the file. Both are saved.' },
  { at: 2, v: { '1': 'screen', '2': 'screen' }, say: 'Second line, first part: 2 goes where 1 goes now, and that is still the screen. Nothing changed.' },
  { at: 2, v: { '1': 'f', '2': 'screen' }, say: 'Then 1 moves into the file, and 2 does not follow. The errors stay on the screen.' }] }],
'streams/pipe': { type: 'pipe', cap: 'Watch the text shrink from stage to stage', run: "cut -d ' ' -f 1 access.log | sort | uniq -c | sort -rn | head -n 1", say: ['Seven requests become seven addresses.', 'Equal addresses move next to each other. Nothing is removed yet.', 'Each group becomes one line with its count in front.', 'Biggest count first: <code>-n</code> compares numbers, <code>-r</code> turns the order around.', 'Keep the first line. That is the answer.'] },
'streams/tee': { type: 'flow', cap: 'sort fruits.txt | tee sorted.txt | wc -l', nodes: ['sort', 'tee', ['wc -l', 'next in the pipe'], ['sorted.txt', 'a copy']], steps: [
  { go: [0, 1], msg: '9 lines', say: 'The sorted lines arrive at <code>tee</code>.' },
  { go: [1, 3], msg: '9 lines', say: 'It writes them into the file...' },
  { go: [1, 2], msg: '9 lines', say: '...and passes the same lines on, as if it was not there.' },
  { at: [2], say: '<code>wc</code> counts 9. With <code>&gt; sorted.txt</code> in place of tee, the pipe would have ended at the file.' }] },
'streams/subst': { type: 'trace', cap: 'echo "Today is $(date +%A)"', vars: 'What the shell has in hand', code: 'echo "Today is $(date +%A)"', steps: [
  { at: 1, v: { line: 'Today is $(date +%A)' }, say: 'You press Enter. The shell finds <code>$( )</code> in the line and stops there.' },
  { at: 1, v: { line: 'Today is $(date +%A)', 'inner output': 'Wednesday' }, say: 'It runs <code>date +%A</code> in a child shell and catches what it prints.' },
  { at: 1, v: { line: 'Today is Wednesday' }, say: 'The answer takes the place of the brackets. <code>echo</code> will never know that there was a command.' },
  { at: 1, v: { line: 'Today is Wednesday' }, out: 'Today is Wednesday', say: 'Now <code>echo</code> runs, with a finished sentence.' }] }
});

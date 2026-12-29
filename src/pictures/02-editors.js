/* Pictures for chapter 2. */
Object.assign(window.VIS = window.VIS || {}, {
'editors/why': { type: 'flow', cap: 'You edit a copy, not the file', nodes: [['File on disk', 'port=8000'], ['Editor', 'a copy in memory'], 'You'], steps: [
  { go: [0, 1], msg: 'open', say: 'Opening a file reads it from the disk into the editor\'s memory.' },
  { go: [2, 1], msg: 'typing', say: 'You change <code>8000</code> to <code>9000</code>. Only the copy changes. Anyone who reads the file now still sees 8000.' },
  { go: [1, 0], msg: 'save', say: 'Saving writes the copy over the file. Now the change is real.' },
  { at: [1], bad: true, say: 'If the connection breaks before you save, the copy is lost and the file is as it was.' }] },
'editors/ed': { type: 'match', cap: 'An address picks lines', glob: true, label: 'Address', lines: ['1 milk', '2 bread', '3 rice', '4 tomatoes', '5 sugar'], steps: [
  { p: '3 *', show: '3', say: 'A number picks one line.' },
  { p: '[2-4] *', show: '2,4', say: 'Two numbers with a comma pick a range: from line 2 to line 4.' },
  { p: '5 *', show: '$', say: '<code>$</code> is the last line, however long the file is.' },
  { p: '*r*', show: 'g/r/', say: '<code>g/r/</code> picks every line that contains an r. Add <code>p</code> to print them and you have g/re/p, which became <code>grep</code>.' },
  { p: '*', show: ',', say: 'A comma alone means all lines. So <code>,p</code> prints the file and <code>,d</code> empties it.' }] },
'editors/vim': { type: 'flow', cap: 'Moving between the modes', nodes: [['Insert', 'keys write text'], ['Normal', 'keys are commands'], ['Command line', 'after a colon']], steps: [
  { at: [1], say: 'vim starts in <b>Normal</b> mode. Pressing <kbd>d</kbd> here does not write a d.' },
  { go: [1, 0], msg: 'i  a  o', say: 'Press <kbd>i</kbd> to get into <b>Insert</b> mode. Now the keyboard writes.' },
  { go: [0, 1], msg: 'Esc', say: '<kbd>Esc</kbd> brings you back. When you are not sure where you are, press it.' },
  { go: [1, 2], msg: ':', say: 'A colon opens the <b>command line</b> at the bottom, for saving, quitting and replacing.' },
  { at: [2], say: '<code>wq</code> and Enter: write, quit.' },
  { at: [0], bad: true, say: 'The usual accident: typing <code>:wq</code> while in Insert mode. The letters land in your text. Press Esc first.' }] },
'editors/vimedit': { type: 'trace', cap: 'Moving a line, step by step', vars: 'Kept by vim', steps: [
  { code: 'buy milk\ncall home\npay fees', at: 1, say: 'The cursor is on the first line. We want "buy milk" to become the last item.' },
  { code: 'call home\npay fees', at: 1, v: { register: 'buy milk' }, say: '<code>dd</code> cuts the line. vim keeps it in its <b>register</b>, a kind of clipboard.' },
  { code: 'call home\npay fees', at: 2, v: { register: 'buy milk' }, say: '<code>G</code> jumps to the last line.' },
  { code: 'call home\npay fees\nbuy milk', at: 3, v: { register: 'buy milk' }, say: '<code>p</code> puts the kept line below the cursor.' },
  { code: 'call home\npay fees', at: 2, v: { register: 'buy milk' }, say: '<code>u</code> undoes the last change, as often as you like.' }] },
'editors/nano': { type: 'cmd', cap: 'How to read a shortcut', parts: [
  ['^', 'stands for the <b>Ctrl</b> key. Hold it down.', 'in nano'],
  ['O', 'is the letter to press while Ctrl is down. Together: write <b>o</b>ut, which means save.', 'in nano'],
  ['   ', ''],
  ['C-x', 'is the first half of an emacs shortcut: Ctrl and x together, then let go.', 'in emacs'],
  ['C-s', 'is the second half: Ctrl and s. The pair saves the file.', 'in emacs']] }
});

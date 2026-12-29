/* Pictures for chapter 11. */
Object.assign(window.VIS = window.VIS || {}, {
'sed/basic': { type: 'trace', cap: "sed -n '/date/p'  with three lines", vars: 'Boxes', code: 'read a line\n/date/p\nprint it (not with -n)', steps: [
  { at: 1, v: { input: 'apple, date, fig', 'pattern space': 'apple' }, say: 'sed takes the first line into the pattern space.' },
  { at: 2, v: { input: 'date, fig', 'pattern space': 'apple' }, say: 'Does it match <code>/date/</code>? No, so <code>p</code> is skipped.' },
  { at: 3, v: { input: 'date, fig', 'pattern space': 'apple' }, say: 'Now sed would print the line on its own. <code>-n</code> says no.' },
  { at: 1, v: { input: 'fig', 'pattern space': 'date' }, say: 'The next line takes its place. Nothing of "apple" is left.' },
  { at: 2, v: { input: 'fig', 'pattern space': 'date' }, out: 'date', say: 'It matches, and <code>p</code> prints it.' },
  { at: 2, v: { input: '', 'pattern space': 'fig' }, say: 'The last line does not match. Done: one line printed.' }] },
'sed/s': { type: 'cmd', cap: "s/^([^,]*),(.*)$/\\2 (\\1)/", parts: [
  ['s/', 'substitute. The character after the s is the separator for the whole command.', 'command'],
  ['^([^,]*)', 'group 1: from the start, everything that is not a comma. In "Asha,82" this is "Asha".', 'group 1'],
  [',', 'the comma itself. It is matched, but it is in no group, so it gets lost.', 'text'],
  ['(.*)$', 'group 2: the rest up to the end. Here "82".', 'group 2'],
  ['/', 'the end of the search, and the start of the replacement.', 'separator'],
  ['\\2 (\\1)', 'the second group, then the first one in brackets. The result is "82 (Asha)".', 'replacement'],
  ['/', 'the end. Flags such as <code>g</code> would come here.', 'end']] },
'sed/aic': { type: 'trace', cap: "sed -n '1!G;h;$p'  turns lines around", vars: 'Boxes', code: '1!G   add the hold space\nh     copy into the hold space\n$p    print at the last line', steps: [
  { at: 2, v: { 'pattern space': 'one', 'hold space': 'one' }, say: 'Line 1: <code>G</code> is not used here. <code>h</code> remembers the line.' },
  { at: 1, v: { 'pattern space': 'two / one', 'hold space': 'one' }, say: 'Line 2 arrives. <code>G</code> puts what was remembered <b>behind</b> it.' },
  { at: 2, v: { 'pattern space': 'two / one', 'hold space': 'two / one' }, say: 'Remember both.' },
  { at: 1, v: { 'pattern space': 'three / two / one', 'hold space': 'two / one' }, say: 'Line 3 the same way: the new line is in front.' },
  { at: 3, v: { 'pattern space': 'three / two / one', 'hold space': 'two / one' }, out: 'three\ntwo\none', say: 'The last line: print everything. (The slash stands for a line break.)' }] },
'sed/script': { type: 'trace', cap: 'One line goes through clean.sed', vars: 'Pattern space', code: '/^#/d\n/^$/d\ns/ *= */=/\ns/ *$//', steps: [
  { at: 1, v: { line: '"name = Asha  "' }, say: 'Does it begin with #? No, go on.' },
  { at: 2, v: { line: '"name = Asha  "' }, say: 'Is it empty? No.' },
  { at: 3, v: { line: '"name=Asha  "' }, say: 'The spaces around = are gone. This is what the next command sees.' },
  { at: 4, v: { line: '"name=Asha"' }, say: 'The spaces at the end are gone, too.' },
  { at: 4, v: { line: '"name=Asha"' }, out: 'name=Asha', say: 'End of the script: the line is printed, and the next one starts at the top.' }] }
});

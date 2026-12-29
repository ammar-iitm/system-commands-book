/* Pictures for chapter 7. */
Object.assign(window.VIS = window.VIS || {}, {
'pattern/glob': { type: 'match', glob: true, label: 'Files in the folder', cap: 'Which names fit?', lines: ['data.csv', 'data1.csv', 'data2.csv', 'data10.csv', 'notes.txt', 'apple.txt'], steps: [
  { p: '*.csv', say: 'Anything, then <code>.csv</code>. The star may also stand for nothing at all.' },
  { p: 'data?.csv', say: 'Exactly one character. <code>data.csv</code> has none there, <code>data10.csv</code> has two.' },
  { p: 'data[2-9].csv', say: 'One character from 2 to 9.' },
  { p: '[!d]*', say: 'Names whose first character is not a d.' },
  { p: 'data', say: 'No wildcard, so only a file with exactly this name would fit. A pattern must cover the <b>whole</b> name.' }] },
'pattern/bre': { type: 'match', label: 'Lines', cap: 'The marked part is what the pattern caught', lines: ['apple', 'banana', 'date', 'pineapple', 'fig 3.5', 'fig 345'], steps: [
  { p: 'apple', say: 'Plain letters stand for themselves, anywhere in the line.' },
  { p: '^apple', say: '<code>^</code> ties the pattern to the start. "pineapple" drops out.' },
  { p: 'a.a', say: 'An a, any one character, an a. In "banana" this is "ana".' },
  { p: 'an*a', say: 'The star belongs to the n: an a, any number of n, an a.' },
  { p: '3.5', say: 'Here the dot is a trap: it stands for any character, so it does not only find 3.5.' },
  { p: '3\\.5', say: 'With a backslash it is a real dot.' },
  { p: '[0-9]$', say: 'A digit at the end of the line.' }] },
'pattern/ere': { type: 'match', label: 'Lines', cap: 'Extended patterns (grep -E)', flags: '', lines: ['24f2001234', '24f200', 'hello hello', 'hello world', 'color', 'colour'], steps: [
  { p: 'colou?r', say: '<code>?</code> makes the u optional: both spellings are found.' },
  { p: '[0-9]+', say: 'One or more digits.' },
  { p: '^[0-9]{2}f[0-9]{7}$', say: 'Exact numbers in braces, and tied at both ends: only a complete roll number fits.' },
  { p: 'world|colour', say: 'This or that.' },
  { p: '(hello) \\1', say: '<code>\\1</code> asks for the same text again. "hello world" does not fit.' }] },
'pattern/cut': { type: 'fields', cap: 'cut -d , -f ... scores.csv', lines: ['Asha,Maths,82', 'Bilal,Maths,67', 'Chitra,Physics,91'], sep: ',', pre: '-f', steps: [
  { say: 'cut splits every line at the comma and numbers the pieces from 1.' },
  { hi: [1], out: 'Asha\nBilal\nChitra', say: '<code>-f 1</code>: the first column.' },
  { hi: [1, 3], out: 'Asha,82\nBilal,67\nChitra,91', say: '<code>-f 1,3</code>: two columns. The comma is put back between them.' },
  { hi: [2, 3], out: 'Maths,82\nMaths,67\nPhysics,91', say: '<code>-f 2-</code>: from the second to the last.' }] },
'pattern/tr': { type: 'pipe', cap: 'From a sentence to a word count', run: 'cat docs/todo.txt | tr a-z A-Z | tr " " "\\n" | sort | head -n 4', max: 8, say: ['Four lines of plain text.', '<code>tr a-z A-Z</code> replaces each small letter by the capital in the same position.', 'Every space becomes a line break: one word per line.', 'Now each word is a line, and all line tools work on words.', 'The first four.'] },
'pattern/sort': { type: 'pipe', cap: 'The three best marks', run: 'cat scores.csv | tail -n +2 | sort -t , -k 3,3nr | head -n 3', max: 8, say: ['The first line is a heading and must not be sorted.', '<code>tail -n +2</code> starts printing at line 2.', 'By the third field, as numbers, highest first.', 'Three lines are the answer.'] }
});

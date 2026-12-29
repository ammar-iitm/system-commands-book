/* Pictures for chapter 12. */
Object.assign(window.VIS = window.VIS || {}, {
'awk/model': { type: 'fields', cap: 'awk cuts every line into numbered fields', lines: ['1 Ravi Engineering 55000', '2 Meena Sales 42000', '3 Karan Engineering 61000'], nr: true, pre: '$', steps: [
  { say: 'Any amount of space separates two fields. <code>NR</code> is the number of the line, and here <code>NF</code> is 4.' },
  { hi: [2], out: 'Ravi\nMeena\nKaran', say: '<code>{print $2}</code>: no pattern, so it is done for every line.' },
  { row: 2, hi: [1, 2, 3, 4], out: '2 Meena Sales 42000', say: '<code>/Sales/</code>: only a pattern. The line that fits is printed whole.' },
  { row: 3, hi: [2, 4], out: 'Karan 61000', say: '<code>$4 &gt; 60000 {print $2, $4}</code>: a condition on column 4, and two columns are printed.' },
  { hi: [4], out: '158000', say: '<code>{s += $4} END {print s}</code>: add up column 4, and print once at the end.' }] },
'awk/builtin': { type: 'trace', cap: 'Where does the new separator come from?', vars: 'Inside awk', code: 'BEGIN { FS=","; OFS=" | " }\n{ print }\n{ $1 = $1 }\n{ print }', steps: [
  { at: 1, v: { FS: ',', OFS: ' | ' }, say: 'Before the first line: cut at commas, join with a bar.' },
  { at: 2, v: { '$0': 'Asha,Maths,82', '$1': 'Asha', '$2': 'Maths', '$3': '82' }, out: 'Asha,Maths,82', say: 'The line was cut into fields, but <code>$0</code> is still the original text. OFS plays no part.' },
  { at: 3, v: { '$0': 'Asha | Maths | 82', '$1': 'Asha', '$2': 'Maths', '$3': '82' }, say: 'A field is assigned. Now awk puts <code>$0</code> together again, with OFS between the fields.' },
  { at: 4, v: { '$0': 'Asha | Maths | 82' }, out: 'Asha | Maths | 82', say: 'The same command prints something else.' }] },
'awk/vars': { type: 'trace', cap: 'Counting with an array', vars: 'count', code: '{ count[$1]++ }\nEND {\n  for (k in count)\n    print k, count[k]\n}', steps: [
  { at: 1, v: { apple: '1' }, say: 'Line 1 is "apple". The box "apple" does not exist yet, so it starts at 0 and becomes 1.' },
  { at: 1, v: { apple: '1', banana: '1' }, say: 'Line 2 is "banana": a new box.' },
  { at: 1, v: { apple: '2', banana: '1' }, say: 'Line 3 is "apple" again. Its box goes up to 2.' },
  { at: 3, v: { apple: '2', banana: '1' }, say: 'No more lines. Now END runs, once. <code>k</code> takes each name in turn.' },
  { at: 4, v: { apple: '2', banana: '1' }, out: 'apple 2\nbanana 1', say: 'No sorting was needed to count.' }] },
'awk/funcs': { type: 'cmd', cap: 'printf "%-8s|%6.1f|%03d\\n", name, mark, id', parts: [
  ['printf "', 'prints exactly what the format says, and nothing more.', 'start'],
  ['%-8s', 'text, 8 characters wide. The minus puts it on the left: "Asha    ".', 'name'],
  ['|', 'ordinary characters are printed as they are.', 'text'],
  ['%6.1f', 'a decimal number: 6 characters wide in all, one of them after the point: "  82.0".', 'mark'],
  ['|', 'ordinary text again.', 'text'],
  ['%03d', 'a whole number, 3 wide, filled with zeros: "007".', 'id'],
  ['\\n"', 'the line break. Without it, everything ends up in one long line.', 'end'],
  [', name, mark, id', 'the values, in the same order as the percent signs.', 'values']] },
'awk/real': { type: 'fields', cap: 'Number the fields before you write anything', lines: ['10.0.0.5 - - [07/Oct/2026:10:02:01] "GET /missing HTTP/1.1" 404 210', '10.0.0.5 - - [07/Oct/2026:10:04:40] "GET /index.html HTTP/1.1" 200 1043'], pre: '$', steps: [
  { say: 'awk only looks at spaces. The quotation mark belongs to field 5, the bracket to field 4.' },
  { hi: [1], say: '<code>$1</code>: who asked.' },
  { hi: [6, 8], say: '<code>$6</code> is the page, <code>$8</code> the status.' },
  { row: 1, hi: [8], out: '10.0.0.5 /missing 404', say: '<code>$8 &gt;= 400 {print $1, $6, $8}</code> finds the failures.' },
  { hi: [9], out: '1253', say: '<code>{b += $9} END {print b}</code> adds up the bytes.' }] }
});

/* The course, week by week, in the order of the lecture slides. A part is [chapter, lessons or null for all, name].
   Everything the reader sees (side column, home page, previous and next) follows this list. */
window.WEEKS = [
  { n: '1', t: 'Essentials of Linux', parts: [['essentials', null, 'Essentials of Linux']] },
  { n: '2', t: 'Editors, networking and SSH', parts: [['editors', null, 'Command line editors'], ['network', null, 'Networking and SSH']] },
  { n: '3', t: 'Combining commands, software and processes', parts: [['process', ['chain', 'exit'], 'Joining commands'], ['streams', null, 'Redirection and pipes'], ['software', null, 'Software management'], ['process', ['proc', 'jobs', 'kill', 'hist'], 'Processes']] },
  { n: '4', t: 'Pattern matching and grep', parts: [['pattern', null, 'Pattern matching and text tools'], ['grep', null, 'grep in depth']] },
  { n: '5', t: 'Shell variables', parts: [['vars', null, 'Shell variables']] },
  { n: '6', t: 'Shell scripts and utilities', parts: [['scripting', ['run', 'args', 'tests', 'case', 'loops', 'func'], 'Shell scripts'], ['utils', ['find', 'tar', 'make'], 'Utilities']] },
  { n: '7', t: 'Shell programming', parts: [['scripting', ['math', 'getopts'], 'Shell programming']] },
  { n: '8', t: 'Automation and sed', parts: [['utils', ['cron'], 'Automating scripts'], ['sed', null, 'sed, the stream editor']] },
  { n: '9', t: 'AWK', parts: [['awk', null, 'AWK programming']] },
  { n: '10', t: 'Git, hardware, prompts and storage', parts: [['extras', null, 'Git, hardware, prompts and storage']] },
  { n: '+', t: 'Electronics, AI and remote work', only: 'linux', parts: [['aiml', ['board'], 'Linux for electronics'], ['aiml', ['why', 'env', 'ssh', 'tmux', 'gpu', 'logs', 'docker'], 'Linux for AI and remote work']] }
];

/* Two courses use this book. Their official pages list the same ten weeks, so both show them.
   Whatever goes further carries only: 'linux' (a week here, a page in src/app/4-home.js). */
window.COURSES = [
  { id: 'sc', code: 'SE2001', t: 'System Commands', short: 'SC', icon: 'terminal', d: 'Ten weeks, in the order of the lectures.' },
  { id: 'linux', code: 'CS1102', t: 'Linux and Programming', short: 'Linux', icon: 'cpu', d: 'The same ten weeks, and then electronics, AI, remote work and projects.' }
];

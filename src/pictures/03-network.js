/* Pictures for chapter 3. */
Object.assign(window.VIS = window.VIS || {}, {
'network/ip': { type: 'flow', cap: 'You open iitm.ac.in', nodes: [['Your laptop', '192.168.1.25'], ['Router', '192.168.1.1'], ['DNS server', 'names to numbers'], ['Web server', '103.158.42.5']], steps: [
  { at: [0], say: 'Your laptop knows only the name. It cannot send anything to a name, so it needs the number first.' },
  { go: [0, 2], msg: 'iitm.ac.in ?', say: 'It asks a DNS server. This is what <code>dig</code> does.' },
  { go: [2, 0], msg: '103.158.42.5', say: 'The answer is an IP address. Your laptop remembers it for a while.' },
  { go: [0, 1], msg: 'to 103.158.42.5', say: 'That address is not in your own network, so the packet goes to the router.' },
  { go: [1, 3], msg: 'hop, hop, hop', say: 'The router passes it on. Every router on the way moves it one step closer. <code>traceroute</code> lists them.' },
  { go: [3, 0], msg: 'the page', say: 'The answer comes back to your router\'s public address, and the router hands it to your laptop.' }] },
'network/ports': { type: 'flow', cap: 'Three requests reach one server', nodes: ['Outside', ['Firewall', 'allows 22, 443'], ['Port', 'which door?'], ['Program', 'listening']], steps: [
  { go: [0, 1], msg: ':443', say: 'A browser asks for port 443. The firewall allows it.' },
  { go: [1, 3], msg: 'nginx', say: 'The web server listens on 443, so it gets the request.' },
  { go: [0, 1], msg: ':3306', bad: true, say: 'Somebody tries the database port. It is not on the list, so the packet is dropped. The visitor waits and then sees "timed out".' },
  { go: [0, 2], msg: ':22', say: 'Port 22 is allowed and the packet gets through...' },
  { at: [3], bad: true, say: '...but if no program listens there, the answer is "connection refused". So <b>timed out</b> hints at a firewall, and <b>refused</b> at a program that is not running.' }] },
'network/ssh': { type: 'flow', cap: 'Logging in with a key, without sending any secret', nodes: [['Private key', 'on your laptop'], ['ssh', 'your side'], ['sshd', 'the server'], ['authorized_keys', 'your public key']], steps: [
  { go: [1, 2], msg: 'I am asha', say: 'You run <code>ssh asha@lab</code>. The two sides first agree on encryption, then you say who you are.' },
  { go: [2, 3], say: 'The server looks in asha\'s <code>authorized_keys</code> and finds the public key you put there earlier.' },
  { go: [2, 1], msg: 'sign this', say: 'It sends a fresh random challenge: "If you are really asha, sign this."' },
  { go: [1, 0], say: 'Your laptop signs it with the private key. The key itself stays where it is.' },
  { go: [1, 2], msg: 'signature', say: 'Only the signature travels. The public key can check it but could never have produced it.' },
  { at: [1, 2], say: 'It fits, and you are in. No password was typed, so none could be guessed or stolen.' }] }
});

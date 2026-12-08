/* Ma Sói A1 — where the client finds its back end.
   server: WebSocket game server. '' = same host as this page (local play, or Node server serving the page).
           On Vercel, set it to the always-on game server, e.g. 'wss://masoi-a1.onrender.com/ws'.
   api:    base URL for /api/turn (TURN credentials). '' = same host as this page (Vercel Function api/turn.js,
           or the Node server's /api/turn). */
window.MS_CONFIG = {
  server: '',
  api: ''
};

// Vercel Function: GET /api/turn → short-lived ICE servers for voice chat.
// Set CF_TURN_KEY_ID + CF_TURN_KEY_TOKEN (or TURN_URLS + TURN_SECRET) in the Vercel project's Environment Variables.
const {handle} = require('../server/turn');
module.exports = (req, res) => handle(req, res, process.env);

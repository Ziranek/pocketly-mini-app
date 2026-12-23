import withdrawHandler from "./withdraw.js";

// Dedicated OfferwallAPI callback endpoint.
// The shared withdrawal handler already validates the provider signature,
// prevents duplicate credits through the database RPC, and processes reversals.
export default async function handler(req, res) {
  req.query = {
    ...(req.query || {}),
    action: "offerwallapi-postback"
  };
  return withdrawHandler(req, res);
}

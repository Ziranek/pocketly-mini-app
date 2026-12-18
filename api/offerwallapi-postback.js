import withdrawHandler from "./withdraw.js";

export default async function handler(req, res) {
  req.query = { ...(req.query || {}), action: "offerwallapi-postback" };
  return withdrawHandler(req, res);
}

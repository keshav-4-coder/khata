import "dotenv/config";

// Tests delete everything, so they refuse to run against a normal database.
const url = process.env.TEST_DATABASE_URL;
if (!url || !/_test(\?|$)/.test(url)) {
  throw new Error("Set TEST_DATABASE_URL to a database whose name ends in _test.");
}
process.env.DATABASE_URL = url;

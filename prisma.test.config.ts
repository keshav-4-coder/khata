import base from "./prisma.config";

// Same schema and migrations, pointed at the test database.
const config = { ...base, datasource: { url: process.env.TEST_DATABASE_URL ?? "" } };

export default config;

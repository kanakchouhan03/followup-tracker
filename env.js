// Loads variables from .env (if present) before anything else reads process.env.
try {
  process.loadEnvFile();
} catch {
  // no .env file — fine, use real environment variables
}

// Next.js instrumentation hook - runs once when server starts
// See: https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Import startup script to initialize background services
    await import("./lib/startup")
  }
}

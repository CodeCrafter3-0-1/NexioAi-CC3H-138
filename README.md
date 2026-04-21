This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Market Data Setup (Verified Insights)

Dashboard market metrics can be pulled from a verified external jobs source (Adzuna API).

Add these environment variables:

```bash
ADZUNA_APP_ID=your_app_id
ADZUNA_APP_KEY=your_app_key
```

If these are missing, salary/demand/momentum cards are automatically hidden or marked unavailable to prevent misleading data.

Production notes:
- Insights are cached per user + industry + region in `user_market_insights`.
- Cached records refresh when stale (default: 24h) or when no cached record exists.
- If refresh fails, the app falls back to the most recent cached insights.
- Region can be passed via dashboard query params: `/dashboard?industry=Backend&region=US`

## Interview API Setup (Question Generation)

Interview prep now fetches random technical questions from an external API.

Add these environment variables:

```bash
INTERVIEW_QUIZ_API_KEY=your_quizapi_key
# Optional override (defaults to quizapi endpoint)
INTERVIEW_QUIZ_API_URL=https://quizapi.io/api/v1/questions
```

If `INTERVIEW_QUIZ_API_KEY` is missing, quiz generation will fail with a configuration error.

Notes:
- Question generation uses retry + timeout with structured error handling.
- A short in-memory cache is used as a degraded fallback if upstream API partially fails.
- Saved attempts include metadata such as attempt number, duration, source provider, and generation context.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

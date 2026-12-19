# AI try-on setup (parent/guardian)

The AI try-on feature uses FASHN Try-On Max through the Vercel serverless function at `/api/tryon`.

## Before enabling it
1. A parent or guardian should review FASHN's terms and data-retention and privacy details: https://docs.fashn.ai/api-overview/data-retention-privacy
2. FASHN's API requires an account, an API key, and prepaid credits. Review current costs before enabling generations: https://docs.fashn.ai/api-reference/tryon-max
3. In the Vercel project, open **Settings → Environment Variables**.
4. Add `FASHN_API_KEY` with the API key. Apply it to the Production environment (and Preview only if wanted), then redeploy.
5. Never put the key in `index.html`, a public GitHub file, or browser-side JavaScript.

## Privacy behavior
- The app uses a generic, illustrated mannequin image by default; it does not need a personal photo.
- The browser sends the garment image and generic mannequin image to this app's server function. The server forwards them to FASHN as base64 data URIs.
- The app asks the user to confirm that a parent/guardian reviewed and approved this processing before sending a request.
- FASHN says base64 input copies are used for processing and deleted when processing finishes (with a one-day cleanup backstop). Request records are not automatically deleted. With base64 output enabled, generated results are available for up to 60 minutes.
- The generated preview is shown in the browser and is not added to the saved wardrobe automatically.

## Technical notes
- One selected garment is sent per generation for the first version.
- Uses Try-On Max at 1k resolution, fast mode, one output image.
- The API key is only read by the server from the environment variable `FASHN_API_KEY`.
- Vercel serverless functions support the `api/tryon.js` route without a frontend package dependency.

If no environment variable is configured, the website displays a setup message and does not send images to an AI provider.

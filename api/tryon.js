// Vercel serverless function: FASHN virtual try-on proxy.
// Keep FASHN_API_KEY in Vercel Environment Variables; never expose it in browser code.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.FASHN_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "AI try-on is not connected yet. A parent or guardian needs to add the FASHN_API_KEY environment variable in Vercel."
    });
  }

  const body = req.body || {};
  const action = body.action;

  try {
    if (action === "start") {
      const { modelImage, garmentImage } = body;
      const validImage = (value) =>
        typeof value === "string" &&
        /^data:image\/(png|jpeg|webp);base64,/.test(value) &&
        value.length <= 2100000;

      if (!validImage(modelImage) || !validImage(garmentImage)) {
        return res.status(400).json({
          error: "Please use JPG, PNG, or WebP images smaller than about 1.5 MB each."
        });
      }

      const response = await fetch("https://api.fashn.ai/v1/run", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model_name: "tryon-max",
          inputs: {
            model_image: modelImage,
            product_image: garmentImage,
            resolution: "1k",
            generation_mode: "fast",
            num_images: 1,
            output_format: "jpeg",
            return_base64: true
          }
        })
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.id) {
        return res.status(response.status || 502).json({
          error: result.message || result.error || "The AI provider could not start the try-on."
        });
      }
      return res.status(200).json({ id: result.id });
    }

    if (action === "status") {
      const id = body.id;
      if (typeof id !== "string" || !/^[a-zA-Z0-9-]{8,100}$/.test(id)) {
        return res.status(400).json({ error: "Invalid generation ID." });
      }

      const response = await fetch("https://api.fashn.ai/v1/status/" + encodeURIComponent(id), {
        headers: { "Authorization": "Bearer " + apiKey }
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(response.status || 502).json({
          error: result.message || result.error || "Could not check AI generation status."
        });
      }

      if (result.status === "failed") {
        return res.status(200).json({
          status: "failed",
          error: result.error?.message || "The AI could not generate this try-on. Try a clearer clothing photo."
        });
      }
      if (result.status === "completed") {
        const output = Array.isArray(result.output) ? result.output[0] : null;
        if (typeof output !== "string") {
          return res.status(502).json({ error: "The AI finished without returning an image." });
        }
        return res.status(200).json({ status: "completed", image: output });
      }
      return res.status(200).json({ status: result.status || "processing" });
    }

    return res.status(400).json({ error: "Unknown action." });
  } catch (error) {
    return res.status(500).json({ error: "AI try-on is temporarily unavailable. Please try again later." });
  }
};

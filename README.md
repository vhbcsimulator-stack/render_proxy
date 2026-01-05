# Gemini Proxy (Render)

This service hides your Gemini API key behind a simple proxy endpoint.

## Deploy on Render

1. Create a new Web Service in Render.
2. Point it at the `render_proxy` folder.
3. Set the environment variable `GEMINI_API_KEY`.
4. (Optional) Set `APP_PROXY_SECRET` and pass it as `x-app-secret` from your app.

The service exposes:

- `GET /health`
- `POST /gemini`

## POST /gemini body

```json
{
  "prompt": "your prompt",
  "model": "gemini-2.5-pro",
  "images": ["base64jpeg", "base64jpeg"]
}
```

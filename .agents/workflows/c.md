---
description: deploy to cloudflare
---
# Workflow for deploying to Cloudflare

This workflow ensures all necessary credentials are fetch and applied during deployment.

1. Fetch Credentials and Deploy
// turbo
env -u CLOUDFLARE_API_TOKEN \
    CLOUDFLARE_EMAIL="iamkingori@gmail.com" \
    CLOUDFLARE_API_KEY="013dac06d0e4f28ee42433f39a048fb95fe75" \
    CLOUDFLARE_ACCOUNT_ID="c61fd30bce61d2d26de34db53b001e3d" \
    GEMINI_API_KEY=$(op read "op://Personal/Gemini/api key") \
    R2_ACCESS_KEY_ID=$(op read "op://Personal/Cloudflare_R2/access key id") \
    R2_SECRET_ACCESS_KEY=$(op read "op://Personal/Cloudflare_R2/secret access key") \
    R2_ENDPOINT=$(op read "op://Personal/Cloudflare_R2/endpoint") \
    bun run typecheck && \
    env -u CLOUDFLARE_API_TOKEN \
    CLOUDFLARE_EMAIL="iamkingori@gmail.com" \
    CLOUDFLARE_API_KEY="013dac06d0e4f28ee42433f39a048fb95fe75" \
    CLOUDFLARE_ACCOUNT_ID="c61fd30bce61d2d26de34db53b001e3d" \
    GEMINI_API_KEY=$(op read "op://Personal/Gemini/api key") \
    R2_ACCESS_KEY_ID=$(op read "op://Personal/Cloudflare_R2/access key id") \
    R2_SECRET_ACCESS_KEY=$(op read "op://Personal/Cloudflare_R2/secret access key") \
    R2_ENDPOINT=$(op read "op://Personal/Cloudflare_R2/endpoint") \
    npx wrangler deploy

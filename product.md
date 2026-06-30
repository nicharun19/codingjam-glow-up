# GlowUp — Product Design Doc

**Author:** PM
**Status:** Draft v0.1
**Last updated:** 2026-06-30
**One-liner:** Instantly see yourself with a new hairstyle preset and get a sassy stylist vibe check.

---

## 1. The user & the moment

- **Who:** Someone thinking about changing their hair but terrified of committing to a bad haircut. Probably scrolling on their phone, wondering if they could pull off bangs.
- **When:** Late evening, looking in the mirror, debating whether to message their hair stylist or take the plunge themselves.
- **Why now:** Existing try-on tools are buried behind high-subscription paywalls, require complex custom prompting, or look incredibly fake and cartoonish.

## 2. The contract (I/O)

- **Input:** The user uploads one selfie (front-facing) and selects 1 of 4 hairstyle presets.
- **Output:** A side-by-side "before and after" image comparison alongside a fun "vibe rating" or sassy stylist note.
- **The loop:** One-shot try-on. Open app → upload selfie → select preset → tap "Glow Up" → view before/after with stylist review.

## 3. The magical moment

> "OMG, that's literally me with bangs — and the stylist note is so spot on!"

## 4. Scope: what we ARE building (v1)

- A clean, modern mobile-responsive single-page web app.
- File upload interface for a single front-facing portrait/selfie.
- Preset selector showing 4 distinct hairstyle options (e.g., Bangs, Pixie Cut, Long Waves, Buzz Cut).
- Before-and-after side-by-side comparison screen once the transformation completes.
- Sassy AI stylist commentary and a "vibe rating" (1-10 stars or custom terms) displayed next to the output.

## 5. Scope: what we are NOT building

- **No outfits or clothing try-on** — strictly hairstyles only to keep AI generation fast and accurate.
- **No custom text prompting** — preset buttons only to ensure high-quality, predictable outputs.
- **No user accounts or logins** — everything runs session-based with local/temporary state.
- **No save to cloud or history feed** — keeps hosting simple and private.
- **No direct social share buttons** — users can screenshot if they want to share.
- **No interactive lookbooks or catalogues** — limited strictly to the 4 curated presets.

## 6. The signature detail

The **Sassy Stylist Review Card**. Instead of just returning a modified photo, the app generates a text box styled like a chic boutique receipt, containing a custom vibe check from "Vivian, your virtual stylist." The voice is playfully direct, e.g., *"Bangs? A bold move, but you have the cheekbones to pull it off. 8.5/10 on the drama scale."* or *"Buzz cut? You're either going through a major life shift or you're a trendsetter. Let's call it 9/10 main character energy."*

## 7. Success: how we know it worked

- **Primary:** ≥50% of users who upload a selfie and transform it try at least one other preset hairstyle during the same session.
- **What we're NOT measuring:** Total registered users (meaningless without sign-ups) or social media click-throughs.

## 8. Open questions

- [ ] Which AI image generation/editing model provides the fastest, most realistic hairstyle transfers under a 5-second latency threshold?
- [ ] How do we handle selfies with complex backgrounds or existing long hair overlapping the shoulders?

## 9. Handoff

- **For UX:** The before-and-after image comparison needs to feel satisfying and premium, perhaps using a slider or a clean side-by-side layout that works beautifully on small mobile screens.
- **For Eng:** Keeping the image transformation + stylist commentary generation latency under 5 seconds is crucial to maintaining the "instant transformation" magic.

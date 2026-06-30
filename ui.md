# GlowUp — UX Design Doc

**Designer:** UX
**Status:** Draft v0.1
**Last updated:** 2026-06-30

---

## 1. The design bet

We are betting that the **instant split-screen visual reveal** carries the entire excitement and emotional payoff of the app, so we are dedicating the majority of our design polish to the before/after comparison and keeping the input layout extremely minimal and unified.

## 2. The defining interaction

The **Split-Screen Reveal / Slider**. After the user selects a preset and clicks "Glow Up", the loading overlay dissolves into a side-by-side comparison screen. The user can slide a vertical divider handle left and right across the portrait. Dragging to the far left reveals the fully transformed, realistic AI hairstyle; dragging to the far right returns to the original selfie. Dragging has a smooth, physics-based slide that settles with a soft spring bounce when let go.

## 3. Screen inventory

We are building a single-page app (SPA) that transitions between states rather than loading new pages:
- **Home Screen (Input State)** — The camera/upload input and preset hairstyle selector.
- **Results Screen (Output State)** — The split-screen before/after comparison view and the Sassy Stylist Review Card.

## 4. Screen-by-screen specs

### Home Screen (Input State)

**Purpose:** Allow the user to upload their selfie and select their desired preset hairstyle.

**Layout (top to bottom):**
1. **Header** — Sleek typography displaying "GlowUp" in a clean sans-serif font.
2. **Selfie Upload Area** — A dashed-border card that prompts "Upload Selfie". Once uploaded, it displays a preview of the selfie.
3. **Hairstyle Preset Selector** — A grid of 4 buttons showing stylized preview icons for: Bangs, Pixie Cut, Long Waves, Buzz Cut.
4. **Action Button** — A prominent, glowing button labeled "Glow Up" that is disabled until both a selfie is uploaded and a preset is selected.

**Key interactions:**
- **Tap Upload** → Opens native file picker.
- **Select Preset** → Highlights the chosen preset option with a colorful accent ring.
- **Tap "Glow Up"** → Triggers full-screen transition to loading state.

**States:**
- **Default / Empty:** Empty upload container with placeholder illustration; presets unselected; Action Button disabled.
- **Selfie Uploaded:** Upload area shows cropped preview of the user's face; preset buttons enabled; Action Button remains disabled until preset selected.
- **Loading:** Entire screen fades to a soft blurred background showing a pulsing shimmer animation with microcopy reading *"Vivian is reviewing your angles..."*.
- **Error:** If upload fails or model generation fails, a toast notification slides from the top: *"Oops! Something went wrong. Try another photo."*
- **Edge / "Too Much":** User attempts to upload a non-image file. File input rejects it instantly with a red shake animation on the card.

---

### Results Screen (Output State)

**Purpose:** Display the transformed image side-by-side with the original and deliver the stylist feedback.

**Layout (top to bottom):**
1. **Comparison Card** — A large container hosting the before/after image slider. A vertical divider is positioned in the center, allowing the user to drag it left or right.
2. **Sassy Stylist Review Card** — Styled like a chic boutique receipt, featuring:
   - A bold header: *VIVIAN'S STYLE RECEIPT*
   - Stylist commentary text (custom generated or mapping to presets)
   - A "Vibe Rating" out of 10 star glyphs (e.g. ★★★★★★★★☆☆)
3. **Action Button** — Labeled "Try Another Style" to reset the state back to the Home Screen.

**Key interactions:**
- **Drag Slider Divider** → Smoothly masks/reveals before and after images.
- **Tap "Try Another Style"** → Fades back to the Home Screen with the uploaded selfie kept in memory but presets reset.

**States:**
- **Default:** Comparison slider is active at 50/50 split; stylist review card is fully rendered.
- **Loading:** N/A (Results screen is only shown once fully loaded).
- **Error:** N/A (Handled by Home Screen).

## 5. The user journey

User opens the app on their phone. They see a clean, premium interface with a camera upload button. They snap a selfie, which displays immediately as a circular profile crop in the frame. Underneath, they see the 4 preset buttons: "Bangs", "Pixie", "Long Waves", and "Buzz". They tap "Bangs". The "Glow Up" button glows vibrantly. 

They tap the button. The screen dims, showing a soft pastel pink shimmer, and a playful loading text says: *"Vivian is snipping... hang tight!"*. 

Within 4 seconds, the screen transitions. They see a split-screen slider. As they drag the handle back and forth, they see themselves with bangs. Underneath, the *Stylist Receipt* card reads: *"Bangs? A daring choice. 8.5/10 on the drama scale. It frames your eyes beautifully."* Delighted, they tap "Try Another Style" to see what they would look like with a buzz cut.

## 6. Component & visual notes

- **Typography:** Display titles in a premium font like *Outfit* or *Playfair Display* for a salon-boutique feel; body copy in *Inter*.
- **Color:** Soft, clean boutique vibe. Neutral background (`#FAF9F6`), warm beige/blush accents (`#E6C2B8`), dark charcoal text (`#1A1A1A`).
- **Motion:** Micro-interactions (like preset selection) have a slight bounce. The slider handle tracks finger/pointer position with zero delay, and has a gentle friction slide animation on release.
- **The signature visual:** The *Stylist Receipt* card. It should have a subtle jagged edge design at the bottom (like a real paper receipt) and a monospace typography layout for the rating details.
- **Microcopy voice:** Chic, playful, and slightly sassy. E.g. *"Vivian is reviewing your angles..."* during loading.

## 7. Accessibility & inclusion

- **Screen Readers:** ARIA labels on all buttons. The before/after slider will have `aria-label="Before and after hairstyle comparison slider"` with keyboard support (arrow keys move the slider 5% left/right).
- **Motor Difficulties:** In addition to dragging the slider, tapping anywhere on the left or right halves of the comparison card will jump the slider to that side.
- **Low-Bandwidth:** The initial page load is lightweight, with images compressed client-side before upload to reduce payload sizes.

## 8. What we are NOT designing

- **No Settings screen** — the experience is zero-configuration.
- **No gallery/lookbook screen** — only the current try-on session is visible.
- **No interactive canvas tools** — no manual hairstyle repositioning, scaling, or color tints.

## 9. Open design questions

- [ ] Should the slider handle be vertical or horizontal? (Vertical is standard for portrait orientation).
- [ ] How should the sassy receipt animate in? (A slide-up receipt printer tape effect could be fun).

## 10. Handoff to engineering

The slider drag mask needs to perform at a buttery-smooth 60fps on mobile Safari and Chrome. The slider boundary calculations must handle different screen aspect ratios gracefully without stretching the original or transformed face.
